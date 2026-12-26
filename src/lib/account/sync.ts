"use client";
/**
 * Account sync in the browser (account-sync). Signed in, this device's
 * progress and settings go to the reader's account and come back merged with
 * every other device's, by the rule in docs/plans/sync-design.md (a Start
 * over on any device stays done). Signed out, nothing leaves the device.
 *
 * A sync pulls the account's copy, merges it into this browser's
 * (syncProgress, as import does), then writes the merged copy back naming the
 * revision it pulled; if another device wrote first the server refuses it as
 * stale and the sync starts again, so neither device's work is lost. It runs
 * when a page opens, when the reader comes back to the tab, when the
 * connection returns, and a few seconds after progress changes (at once when
 * the tab is hidden). Offline, everything stays here and catches up next time.
 *
 * Only loaded while accounts are on and a session is stored (AccountSync).
 */
import {
  EMPTY_PROGRESS,
  getProgress,
  mergeProgress,
  parseStored,
  serialize,
  subscribeProgress,
  syncProgress,
  takeAccountCopy,
  type ProgressState,
} from "@/lib/progress";
import {
  applyToDocument,
  parseSettings,
  READING_STORAGE_KEY,
} from "@/lib/reading-settings";
import { applyPreference, THEME_STORAGE_KEY } from "@/lib/theme";
import { TRANSLATION_STORAGE_KEY } from "@/lib/translation";
import { supabase } from "./client";
import { inviteLetsIn } from "./invite";
import {
  canonical,
  joinJournal,
  KEPT_PREFIX,
  localSettings,
  noteEdits,
  ownerRecord,
  readSettingsMap,
  REFUSAL_MESSAGE,
  refusalOf,
  sameReader,
  sameSettings,
  SETTINGS_EDITED_KEY,
  SETTINGS_SYNCED_KEY,
  splitJournal,
  SYNC_OWNER_KEY,
  SYNCED_SETTINGS,
  syncedSettings,
  withLocalName,
  type Journal,
  type SettingsMap,
} from "./sync-core";

import { currentStatus, setStatus, type SyncStatus } from "./sync-status";

/**
 * Wait after a change before saving, so a burst of reading is one write: at
 * most 20 writes in the server's 5 minute window of 30.
 */
const DEBOUNCE_MS = 15_000;
/** After the server says too often: its window, in ms. */
const BACK_OFF_MS = 5 * 60_000;

let running: Promise<void> | null = null;
let again = false;
let applying = false;
let restUntil = 0;
let retry: ReturnType<typeof setTimeout> | undefined;
/** Bumped on every sign-in and sign-out: a sync from before is dropped. */
let epoch = 0;
/** Taking another account's copy failed on this page: sync no more here. */
let switchFailed = false;
/** A change came in since the last sync took its copy of this browser's. */
let dirty = false;

/** Whether a change here hasn't been taken into a sync yet (for Sign out). */
export const unsaved = () => dirty;

/** Each synced setting's own change event, in this tab. */
const SETTINGS_EVENTS = [
  "myrtle-prefs-change",
  "myrtle-translation-change",
  "myrtle-theme-change",
  "myrtle-reading-change",
  "myrtle-narrator-picks-change",
];

type Pulled = {
  rev: number;
  doc: Record<string, unknown> | null;
  journal: Journal;
  settings: unknown;
};

function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Puts this browser's progress aside for the reader it belongs to, with
 * anything still kept for them from before. False when it doesn't fit, or
 * when what was kept can't be read here and would be written over.
 */
function keepFor(owner: string): boolean {
  const key = KEPT_PREFIX + owner;
  const before = parseStored(readLocal(key));
  if (before.corrupt || before.dropped || before.newer) return false;
  return writeLocal(key, serialize(mergeProgress(before.state, getProgress())));
}

/** What this browser kept for `reader`, and the keys to clear once it is merged. */
function keptFor(reader: string): { keys: string[]; states: ProgressState[] } {
  const keys: string[] = [];
  const states: ProgressState[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        !key?.startsWith(KEPT_PREFIX) ||
        !sameReader(key.slice(KEPT_PREFIX.length), reader)
      )
        continue;
      const kept = parseStored(localStorage.getItem(key));
      // Not all of it reads here (a newer build's): left for a build that can.
      if (kept.corrupt || kept.dropped || kept.newer) continue;
      keys.push(key);
      states.push(kept.state);
    }
  } catch {}
  return { keys, states };
}

/**
 * Hands this browser from one reader to another: the last one's progress is
 * kept for them, then the new one's takes its place. All of it, or (false)
 * nothing changes hands.
 */
function handOver(from: string, to: string, theirs: ProgressState): boolean {
  if (!keepFor(from) || !writeLocal(SYNC_OWNER_KEY, to)) return false;
  if (takeAccountCopy(theirs)) return true;
  writeLocal(SYNC_OWNER_KEY, from);
  return false;
}

/** A stored settings map; null when there is none. */
function readMap(key: string): SettingsMap | null {
  const raw = readLocal(key);
  if (raw === null) return null;
  try {
    return readSettingsMap(JSON.parse(raw));
  } catch {
    return {};
  }
}

/** The settings as this device last synced them; null before its first sync. */
const lastSynced = () => readMap(SETTINGS_SYNCED_KEY);

/** Stamps a setting changed on this page with the time it changed. */
function noteSettingsEdit() {
  const edited = noteEdits(
    readLocal,
    lastSynced(),
    readMap(SETTINGS_EDITED_KEY) ?? {},
    Date.now(),
  );
  writeLocal(SETTINGS_EDITED_KEY, JSON.stringify(edited));
}

/** Puts a synced setting into force on this page, as its own control would. */
function putInForce(key: string, value: string | null) {
  const root = document.documentElement;
  if (key === THEME_STORAGE_KEY)
    applyPreference(
      value === "ink" || value === "parchment" ? value : "system",
    );
  else if (key === TRANSLATION_STORAGE_KEY) {
    if (value === "KJV") root.dataset.bible = "KJV";
    else delete root.dataset.bible;
  } else if (key === READING_STORAGE_KEY) applyToDocument(parseSettings(value));
  // myrtle-prefs' pictures and marks take hold on the next page.
}

/** Writes the settings that came from another device, and tells the page. */
function applySettings(merged: SettingsMap, mine: SettingsMap) {
  for (const [key, { v }] of Object.entries(merged)) {
    if (mine[key]?.v === v) continue;
    const local = readLocal(key);
    // "" is a setting put back to its default: its key goes.
    const value = v === "" ? null : withLocalName(key, v, local);
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      continue;
    }
    putInForce(key, value);
    // Each setting's own module listens for the storage event (other tabs).
    window.dispatchEvent(
      new StorageEvent("storage", { key, oldValue: local, newValue: value }),
    );
  }
  writeLocal(SETTINGS_SYNCED_KEY, JSON.stringify(merged));
}

/** One pull, merge and write back; again from the pull when it lost a race. */
async function syncOnce(): Promise<void> {
  if (Date.now() < restUntil || switchFailed) return;
  const sb = await supabase();
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return setStatus({ state: "off" });
  const began = epoch;
  const me = s.session.user.id;
  const reader = await ownerRecord(me, s.session.user.email);
  // Still the reader this sync began for (another tab may have switched).
  const same = async () =>
    epoch === began &&
    (await sb.auth.getSession()).data.session?.user.id === me;
  setStatus({ state: "syncing" });
  // While sign-in is invite-only, an account without an invite never syncs,
  // whichever way the sync was asked for; it is signed out here.
  const invited = await inviteLetsIn(me, s.session.access_token);
  if (!(await same())) return;
  if (invited === "unknown") return failed("invite not checked");
  if (invited === "out") {
    // Refused, the session stays, so say so; the next sync tries again.
    const { error } = await sb.auth.signOut({ scope: "local" });
    return error ? failed(error.message) : setStatus({ state: "off" });
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const pulled = await sb.rpc("pull_progress");
    if (!(await same())) return;
    if (pulled.error) return failed(pulled.error.message);
    const remote = pulled.data as Pulled;

    // This browser's progress last went to another reader's account (they
    // signed out, this one signed in): it isn't theirs to merge. Keep it for
    // that reader, take the account's as it is, and let the account's
    // settings win. A new account of the same reader's (they deleted the old
    // one on another device) is no switch: their progress goes up to it.
    const owner = readLocal(SYNC_OWNER_KEY);
    const switched = owner !== null && !sameReader(owner, reader);

    // Progress: merge the account's copy into this browser's.
    let remoteRaw: string | null = null;
    let remoteState = EMPTY_PROGRESS;
    if (remote.doc) {
      const parsed = parseStored(
        JSON.stringify(joinJournal(remote.doc, remote.journal ?? {})),
      );
      if (parsed.newer)
        return setStatus({ state: "refused", message: REFUSAL_MESSAGE.newer });
      if (!parsed.corrupt) {
        remoteState = parsed.state;
        remoteRaw = canonical(JSON.parse(serialize(parsed.state)));
      }
    }
    // And what this browser kept for this reader while others used it.
    const kept = keptFor(reader);
    const incoming = kept.states.reduce(mergeProgress, remoteState);
    applying = true;
    let taken = true;
    try {
      const stored = switched
        ? (taken = handOver(owner, reader, incoming))
        : (remote.doc || kept.keys.length > 0) && syncProgress(incoming);
      // Cleared only once it is safely part of this browser's progress.
      if (stored) for (const key of kept.keys) localStorage.removeItem(key);
    } finally {
      applying = false;
    }
    if (!taken) {
      switchFailed = true;
      return setStatus({ state: "refused", message: SWITCH_FAILED });
    }
    writeLocal(SYNC_OWNER_KEY, reader);

    // Settings: the later change, key by key; the account's on a first sync.
    const last = switched ? null : lastSynced();
    const mine = localSettings(
      readLocal,
      last,
      Date.now(),
      readMap(SETTINGS_EDITED_KEY) ?? {},
    );
    const theirs = readSettingsMap(remote.settings);
    const merged = syncedSettings(mine, theirs, last === null);
    applying = true;
    try {
      applySettings(merged, mine);
    } finally {
      applying = false;
    }
    writeLocal(SETTINGS_EDITED_KEY, "{}");

    dirty = false;
    const here = serialize(getProgress());
    if (
      canonical(JSON.parse(here)) === remoteRaw &&
      sameSettings(merged, theirs)
    )
      return setStatus({ state: "saved", at: Date.now() });

    const { doc, journal } = splitJournal(JSON.parse(here));
    if (!(await same())) return;
    const pushed = await sb.rpc("push_progress", {
      base_rev: remote.rev,
      doc,
      journal,
      settings: merged,
    });
    if (!(await same())) return;
    if (pushed.error) {
      if (refusalOf(pushed.error.message) === "stale") continue;
      return failed(pushed.error.message);
    }
    if (pushed.data === -1) {
      restUntil = Date.now() + BACK_OFF_MS;
      // Try again when the window has passed, whatever happens meanwhile.
      clearTimeout(retry);
      retry = setTimeout(() => void syncNow(), BACK_OFF_MS + 1_000);
      return setStatus({
        state: "refused",
        message: REFUSAL_MESSAGE["too-often"],
      });
    }
    return setStatus({ state: "saved", at: Date.now() });
  }
  setStatus({ state: "refused", message: REFUSAL_MESSAGE.stale });
}

const SWITCH_FAILED =
  "This browser is too full to keep the last reader's progress apart from yours, so Myrtle won't save here. Your account is unchanged.";

function failed(message: string) {
  const refusal = refusalOf(message);
  if (refusal)
    return setStatus({ state: "refused", message: REFUSAL_MESSAGE[refusal] });
  if (!navigator.onLine || /fetch|network/i.test(message))
    return setStatus({ state: "offline" });
  setStatus({
    state: "refused",
    message: "Myrtle couldn't reach your account just now. It will try again.",
  });
}

/** Syncs now, or once more after the sync already running; then where it stands. */
export function syncNow(): Promise<SyncStatus> {
  if (running) {
    again = true;
    return running.then(currentStatus);
  }
  running = (async () => {
    try {
      do {
        again = false;
        await syncOnce().catch((e: unknown) =>
          failed(e instanceof Error ? e.message : String(e)),
        );
      } while (again);
    } finally {
      running = null;
    }
  })();
  return running.then(currentStatus);
}

/**
 * Starts syncing this page: now, after changes, on return and reconnection,
 * and on sign-in; stops on sign-out. Returns the stop.
 */
export function startSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  // A save already waiting isn't pushed back: a page that writes progress
  // every few seconds (listening time) would otherwise never save. It reads
  // what's here when it runs, so later changes go with it.
  const later = () => {
    if (applying) return;
    dirty = true;
    if (timer !== undefined) return;
    timer = setTimeout(() => {
      timer = undefined;
      void syncNow();
    }, DEBOUNCE_MS);
  };
  const onVisibility = () => {
    if (document.visibilityState === "hidden") {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
        void syncNow();
      }
    } else void syncNow();
  };
  const onOnline = () => void syncNow();
  // A setting changed here (or, by the storage event, in another tab):
  // stamp it now, so it carries the time it was made, then save.
  const onSetting = () => {
    if (applying) return;
    noteSettingsEdit();
    later();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key && (SYNCED_SETTINGS as readonly string[]).includes(e.key))
      onSetting();
  };
  const unsubscribe = subscribeProgress(later);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("online", onOnline);
  window.addEventListener("storage", onStorage);
  for (const e of SETTINGS_EVENTS) window.addEventListener(e, onSetting);
  let stopAuth = () => {};
  void supabase().then((sb) => {
    const { data } = sb.auth.onAuthStateChange((event) => {
      // Out of the callback: supabase-js holds its auth lock while it runs,
      // and the sync's getSession would wait on it for ever.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") epoch++;
      if (event === "SIGNED_IN") setTimeout(() => void syncNow(), 0);
      if (event === "SIGNED_OUT") setStatus({ state: "off" });
    });
    stopAuth = () => data.subscription.unsubscribe();
  });
  void syncNow();
  return () => {
    clearTimeout(timer);
    clearTimeout(retry);
    unsubscribe();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("online", onOnline);
    window.removeEventListener("storage", onStorage);
    for (const e of SETTINGS_EVENTS) window.removeEventListener(e, onSetting);
    stopAuth();
  };
}
