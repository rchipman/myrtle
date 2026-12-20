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
  getProgress,
  parseStored,
  serialize,
  subscribeProgress,
  syncProgress,
} from "@/lib/progress";
import {
  applyToDocument,
  parseSettings,
  READING_STORAGE_KEY,
} from "@/lib/reading-settings";
import { applyPreference, THEME_STORAGE_KEY } from "@/lib/theme";
import { TRANSLATION_STORAGE_KEY } from "@/lib/translation";
import { supabase } from "./client";
import {
  canonical,
  joinJournal,
  localSettings,
  mergeSettings,
  readSettingsMap,
  REFUSAL_MESSAGE,
  refusalOf,
  sameSettings,
  SETTINGS_SYNCED_KEY,
  splitJournal,
  withLocalName,
  type Journal,
  type SettingsMap,
} from "./sync-core";

import { setStatus } from "./sync-status";

/** Wait after a change before saving, so a burst of reading is one write. */
const DEBOUNCE_MS = 8_000;
/** After the server says too often: its window, in ms. */
const BACK_OFF_MS = 5 * 60_000;

let running: Promise<void> | null = null;
let again = false;
let applying = false;
let restUntil = 0;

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

/** The settings as this device last synced them; null before its first sync. */
function lastSynced(): SettingsMap | null {
  const raw = readLocal(SETTINGS_SYNCED_KEY);
  if (raw === null) return null;
  try {
    return readSettingsMap(JSON.parse(raw));
  } catch {
    return {};
  }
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
  try {
    localStorage.setItem(SETTINGS_SYNCED_KEY, JSON.stringify(merged));
  } catch {}
}

/** One pull, merge and write back; again from the pull when it lost a race. */
async function syncOnce(): Promise<void> {
  if (Date.now() < restUntil) return;
  const sb = await supabase();
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return setStatus({ state: "off" });
  setStatus({ state: "syncing" });
  for (let attempt = 0; attempt < 4; attempt++) {
    const pulled = await sb.rpc("pull_progress");
    if (pulled.error) return failed(pulled.error.message);
    const remote = pulled.data as Pulled;

    // Progress: merge the account's copy into this browser's.
    let remoteRaw: string | null = null;
    if (remote.doc) {
      remoteRaw = JSON.stringify(joinJournal(remote.doc, remote.journal ?? {}));
      const parsed = parseStored(remoteRaw);
      if (parsed.newer)
        return setStatus({ state: "refused", message: REFUSAL_MESSAGE.newer });
      if (!parsed.corrupt) {
        applying = true;
        try {
          syncProgress(parsed.state);
        } finally {
          applying = false;
        }
        remoteRaw = canonical(JSON.parse(serialize(parsed.state)));
      }
    }

    // Settings: the later change, key by key.
    const mine = localSettings(readLocal, lastSynced(), Date.now());
    const theirs = readSettingsMap(remote.settings);
    const merged = mergeSettings(mine, theirs);
    applySettings(merged, mine);

    const here = serialize(getProgress());
    if (
      canonical(JSON.parse(here)) === remoteRaw &&
      sameSettings(merged, theirs)
    )
      return setStatus({ state: "saved", at: Date.now() });

    const { doc, journal } = splitJournal(JSON.parse(here));
    const pushed = await sb.rpc("push_progress", {
      base_rev: remote.rev,
      doc,
      journal,
      settings: merged,
    });
    if (pushed.error) {
      if (refusalOf(pushed.error.message) === "stale") continue;
      return failed(pushed.error.message);
    }
    if (pushed.data === -1) {
      restUntil = Date.now() + BACK_OFF_MS;
      return setStatus({
        state: "refused",
        message: REFUSAL_MESSAGE["too-often"],
      });
    }
    return setStatus({ state: "saved", at: Date.now() });
  }
  setStatus({ state: "refused", message: REFUSAL_MESSAGE.stale });
}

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

/** Syncs now, or once more after the sync already running. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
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
  return running;
}

/**
 * Starts syncing this page: now, after changes, on return and reconnection,
 * and on sign-in; stops on sign-out. Returns the stop.
 */
export function startSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = () => {
    if (applying) return;
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), DEBOUNCE_MS);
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
  const unsubscribe = subscribeProgress(later);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("online", onOnline);
  let stopAuth = () => {};
  void supabase().then((sb) => {
    const { data } = sb.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") void syncNow();
      if (event === "SIGNED_OUT") setStatus({ state: "off" });
    });
    stopAuth = () => data.subscription.unsubscribe();
  });
  void syncNow();
  return () => {
    clearTimeout(timer);
    unsubscribe();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("online", onOnline);
    stopAuth();
  };
}
