/**
 * Account sync's pure parts (account-sync): what goes to the server and how
 * it comes back, with no browser or network, so the tests can run every case.
 *
 * Progress travels as its stored value (serialize in progress/model.ts) with
 * the journal split out: every reflection's text and every mark's and echo's
 * note go in a map keyed by list and index ("reflections/3"), which the
 * server encrypts on its own (supabase/migrations, push_progress). The rest,
 * `doc`, holds no journal text, and the server refuses one that does.
 *
 * Settings are a handful of localStorage keys, each carried whole with the
 * time this device last saw it change; the later change wins, key by key.
 * The reader's name stays on the device, as the privacy page says: it is
 * taken out of myrtle-prefs before it leaves and kept when one comes back.
 */
import { PREFS_KEY } from "@/lib/ai-art";
import { READING_STORAGE_KEY } from "@/lib/reading-settings";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { TRANSLATION_STORAGE_KEY } from "@/lib/translation";

/** The journal text in each list that has some. */
export const JOURNAL_FIELDS = {
  reflections: "text",
  marks: "note",
  echoes: "note",
} as const;
type JournalList = keyof typeof JOURNAL_FIELDS;
const JOURNAL_LISTS = Object.keys(JOURNAL_FIELDS) as JournalList[];

export type Journal = Record<string, string>;
type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The stored value, its journal text moved out into `journal`. */
export function splitJournal(raw: Raw): { doc: Raw; journal: Journal } {
  const doc: Raw = { ...raw };
  const journal: Journal = {};
  for (const list of JOURNAL_LISTS) {
    const records = raw[list];
    if (!Array.isArray(records)) continue;
    const field = JOURNAL_FIELDS[list];
    doc[list] = records.map((r, i) => {
      if (!isObject(r) || typeof r[field] !== "string") return r;
      const { [field]: text, ...rest } = r;
      journal[`${list}/${i}`] = text as string;
      return rest;
    });
  }
  return { doc, journal };
}

/** Puts the journal text back where `splitJournal` took it from. */
export function joinJournal(doc: Raw, journal: Journal): Raw {
  const raw: Raw = { ...doc };
  for (const list of JOURNAL_LISTS) {
    const records = doc[list];
    if (!Array.isArray(records)) continue;
    const field = JOURNAL_FIELDS[list];
    raw[list] = records.map((r, i) => {
      const text = journal[`${list}/${i}`];
      return isObject(r) && typeof text === "string"
        ? { ...r, [field]: text }
        : r;
    });
  }
  return raw;
}

/**
 * JSON with every object's keys sorted, so two copies compare equal whatever
 * order their keys came in (Postgres's jsonb keeps its own order).
 */
export function canonical(v: unknown): string {
  return JSON.stringify(v, (_k, val: unknown) =>
    isObject(val)
      ? Object.fromEntries(
          Object.entries(val).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        )
      : val,
  );
}

// ---------- settings ----------

/**
 * The settings that follow the reader: pictures, marks and the rest of
 * myrtle-prefs, the translation, the theme, the reading settings and the
 * narrators picked. What a page or a panel was last doing (the pill, a
 * bridge, the last chapter) stays with the device.
 */
export const SYNCED_SETTINGS = [
  PREFS_KEY,
  TRANSLATION_STORAGE_KEY,
  THEME_STORAGE_KEY,
  READING_STORAGE_KEY,
  "myrtle-narrator-picks",
] as const;

/** Where this device keeps the settings as it last synced them. */
export const SETTINGS_SYNCED_KEY = "myrtle-settings-synced";
/** When each setting last changed here, until it reaches the account. */
export const SETTINGS_EDITED_KEY = "myrtle-settings-edited";
/**
 * Whose account this browser's progress was last synced with: an owner
 * record (`ownerRecord`). It outlives Delete my account when it has an email.
 */
export const SYNC_OWNER_KEY = "myrtle-sync-owner";
/**
 * Before an owner record: the progress this browser held for that reader
 * when another account signed in. Kept, not merged into the new account;
 * merged back when its own reader signs in here again.
 */
export const KEPT_PREFIX = "myrtle-progress-other-account:";

/**
 * Who an account belongs to, as this browser keeps it: the account's id,
 * then a SHA-256 of its email when there is one. An account deleted and made
 * again has a new id; the hash still says it is the same reader, without
 * leaving their address behind on a shared browser. Never sent anywhere.
 */
export async function ownerRecord(id: string, email?: string) {
  // No crypto.subtle on a page that isn't https (the dev server by tailnet).
  if (!email || !globalThis.crypto?.subtle) return id;
  const bytes = new TextEncoder().encode(email.trim().toLowerCase());
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return `${id} ${hex}`;
}

/** Whether an owner record can still find its reader once the account is gone. */
export const hasEmail = (owner: string | null) => !!owner?.includes(" ");

/** Whether two owner records are one reader: the same account, or the same email. */
export function sameReader(a: string, b: string): boolean {
  const [idA, emailA] = a.split(" ");
  const [idB, emailB] = b.split(" ");
  return idA === idB || (!!emailA && emailA === emailB);
}

export type SettingsMap = Record<string, { v: string; at: number }>;

/** A settings map as stored or sent, its bad entries dropped. */
export function readSettingsMap(v: unknown): SettingsMap {
  const out: SettingsMap = {};
  if (!isObject(v)) return out;
  for (const [k, e] of Object.entries(v))
    if (
      (SYNCED_SETTINGS as readonly string[]).includes(k) &&
      isObject(e) &&
      typeof e.v === "string" &&
      typeof e.at === "number" &&
      Number.isFinite(e.at)
    )
      out[k] = { v: e.v, at: e.at };
  return out;
}

/** myrtle-prefs without the reader's name; any other value as it is. */
export function forSync(key: string, value: string): string {
  if (key !== PREFS_KEY) return value;
  try {
    const p = JSON.parse(value) as unknown;
    if (!isObject(p)) return value;
    delete p.name;
    return JSON.stringify(p);
  } catch {
    return value;
  }
}

/** A synced myrtle-prefs with this device's name put back (or none). */
export function withLocalName(
  key: string,
  incoming: string,
  local: string | null,
): string {
  if (key !== PREFS_KEY) return incoming;
  try {
    const p = JSON.parse(incoming) as unknown;
    if (!isObject(p)) return incoming;
    let name: unknown = null;
    try {
      const l = local ? (JSON.parse(local) as unknown) : null;
      if (isObject(l)) name = l.name ?? null;
    } catch {}
    return JSON.stringify({ ...p, name });
  } catch {
    return incoming;
  }
}

/**
 * This device's settings now, each stamped with when it last changed here:
 * the time it had at the last sync if it is the same value, else `now`. A
 * setting put back to its default removes its key (the theme, the
 * translation): that syncs as "" once the key had been synced, so the other
 * devices go back too. `last` is null on this device's first sync: then
 * everything here is stamped 0, so the account's settings win over a new
 * device's defaults and only what the account lacks comes from here.
 */
export function localSettings(
  read: (key: string) => string | null,
  last: SettingsMap | null,
  now: number,
  edited: SettingsMap = {},
): SettingsMap {
  const out: SettingsMap = {};
  const at = last ? now : 0;
  for (const key of SYNCED_SETTINGS) {
    const raw = read(key);
    const before = last?.[key];
    if (raw === null && !before) continue;
    const v = raw === null ? "" : forSync(key, raw);
    // When it changed here, if this page saw it change (noteEdits); a change
    // made offline keeps its own time, not the time it reached the account.
    out[key] =
      before?.v === v
        ? before
        : last && edited[key]?.v === v
          ? edited[key]
          : { v, at };
  }
  return out;
}

/**
 * The edit times this device has seen, with every setting that now differs
 * from both the last sync and the last noted edit stamped `now`. Kept until
 * the next sync, so an edit made offline keeps the time it was made.
 */
export function noteEdits(
  read: (key: string) => string | null,
  last: SettingsMap | null,
  edited: SettingsMap,
  now: number,
): SettingsMap {
  const out: SettingsMap = {};
  for (const key of SYNCED_SETTINGS) {
    const raw = read(key);
    const v = raw === null ? "" : forSync(key, raw);
    if (last?.[key]?.v === v || (raw === null && !last?.[key])) continue;
    out[key] = edited[key]?.v === v ? edited[key] : { v, at: now };
  }
  return out;
}

/**
 * The settings after a sync. On this device's first sync the account's win
 * outright and only what it lacks comes from here, so a new device's
 * defaults never replace the reader's choices; after that, `mergeSettings`.
 */
export function syncedSettings(
  mine: SettingsMap,
  theirs: SettingsMap,
  first: boolean,
): SettingsMap {
  return first ? { ...mine, ...theirs } : mergeSettings(mine, theirs);
}

/** Key by key, the later change; a tie goes to the larger value, so either order agrees. */
export function mergeSettings(a: SettingsMap, b: SettingsMap): SettingsMap {
  const out: SettingsMap = { ...a };
  for (const [k, e] of Object.entries(b)) {
    const mine = out[k];
    if (!mine || e.at > mine.at || (e.at === mine.at && e.v > mine.v))
      out[k] = e;
  }
  return out;
}

export const sameSettings = (a: SettingsMap, b: SettingsMap) =>
  JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));

const sortKeys = (m: SettingsMap) =>
  Object.fromEntries(Object.entries(m).sort(([x], [y]) => (x < y ? -1 : 1)));

// ---------- the server's answers ----------

/** What the server refuses with, as push_progress raises it. */
export type SyncRefusal =
  "stale" | "newer" | "too-often" | "too-long" | "too-many" | "too-big" | "bad";

/** The refusal in a Supabase error's message, if it is one of ours. */
export function refusalOf(message: string | undefined): SyncRefusal | null {
  const m = /myrtle:([a-z-]+)/.exec(message ?? "")?.[1];
  return m &&
    [
      "stale",
      "newer",
      "too-often",
      "too-long",
      "too-many",
      "too-big",
      "bad",
    ].includes(m)
    ? (m as SyncRefusal)
    : null;
}

/** Each refusal in plain words for the Account section. Nothing saved is lost. */
export const REFUSAL_MESSAGE: Record<SyncRefusal, string> = {
  stale: "Another device saved at the same moment. Myrtle will try again.",
  newer:
    "Your account was saved by a newer Myrtle. Reload this page to update, then it will save here too.",
  "too-often":
    "Myrtle is saving very often just now, so it will wait a few minutes. Everything stays in this browser meanwhile.",
  "too-long":
    "A note or reflection is longer than Myrtle keeps, so this browser's progress wasn't saved to your account. Shorten it and it will save.",
  "too-many":
    "Your account holds as much as Myrtle keeps, so this browser's newest progress wasn't saved to it. It stays here.",
  "too-big":
    "Your account holds as much as Myrtle keeps, so this browser's newest progress wasn't saved to it. It stays here.",
  bad: "Myrtle couldn't save this browser's progress to your account. It stays here.",
};
