/**
 * status.yaml at the repo root: one list of everything, read by /tfl/status
 * and /tfl, and checked on every commit (npm run check:status). Kept by
 * Claude, for Claude (Rob, 2026-12-13: "its for you, so use what makes it
 * easier for yourself"). The format is written up in docs/status-format.md.
 *
 * No "server-only" here: the check script imports this file too.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import YAML from "yaml";

export const ROOT = process.cwd();
export const STATUS_FILE = join(ROOT, "status.yaml");

export const STATES = ["todo", "doing", "review", "blocked", "done"] as const;
export type State = (typeof STATES)[number];
export const SIZES = { s: 1, m: 2, l: 3 } as const;
/** Rob's answers to a proposal (the request loop, 2026-12-14). */
export const DECISIONS = ["approved", "changes", "declined"] as const;
export type Decision = (typeof DECISIONS)[number];
/** Before and after pictures live here, served by /tfl/requests/img. */
export const REQUESTS_DIR = join(ROOT, "docs/requests");
/** The request loop's rules hold for asks logged from this day on. */
export const LOOP_FROM = "2026-12-14";
export type Size = keyof typeof SIZES;

export type Milestone = {
  id: string;
  name: string;
  /** YYYY-MM-DD, when work on it began. */
  start?: string;
  /** YYYY-MM-DD, when it is meant to land. */
  target?: string;
  /** YYYY-MM-DD, the first target, kept when the target slips. */
  planned?: string;
  /** YYYY-MM-DD, set once it has landed. */
  done?: string;
  goal: string;
};
export type Stream = { id: string; name: string };
export type Item = {
  id: string;
  title: string;
  state: State;
  stream: string;
  milestone?: string;
  size: Size;
  /** Who does it: claude or rob. */
  owner: string;
  /** Set to rob when the item waits on him; it then shows under Needs you. */
  waitingOn?: string;
  /** What exactly Rob is asked. Required when waitingOn is set. */
  ask?: string;
  /** Why it is blocked. Required when blocked. */
  why?: string;
  /** YYYY-MM-DD it was done. Required when done, and only then. */
  done?: string;
  /** A page (/tfl/mocks/x), a URL or a file path to look at. */
  ref?: string;
  detail?: string;
  /** YYYY-MM-DD Rob asked for it, for asks logged as they come in. */
  asked?: string;
  /** Rob's words, close to as he said them. */
  quote?: string;
  /** What Claude proposes (or has built) for Rob's OK; shown on /tfl/requests. */
  proposal?: string;
  /** A picture in docs/requests, or a page path: how it looked before. */
  before?: string;
  /** The same for after: the proposal, or what was built. */
  after?: string;
  /** Rob's answer to the proposal, given on /tfl/requests. */
  decision?: Decision;
  /** YYYY-MM-DD of the decision. */
  decided?: string;
  /** Rob's words with the decision. */
  reply?: string;
};
export type Status = {
  project: string;
  milestones: Milestone[];
  streams: Stream[];
  items: Item[];
};

export function loadStatus(file = STATUS_FILE): Status {
  return YAML.parse(readFileSync(file, "utf8")) as Status;
}

export const isOpen = (i: Item) => i.state !== "done";
/** An ask logged as it came in, not yet placed in a milestone. */
export const isInbox = (i: Item) => isOpen(i) && !i.milestone;
/**
 * The backlog for a milestone, in working order: file order is priority, work
 * in progress first, then what Claude can pick up without waiting on Rob.
 */
export function backlog(s: Status, milestone: string): Item[] {
  const open = s.items.filter((i) => isOpen(i) && i.milestone === milestone);
  const rank = (i: Item) =>
    i.state === "doing" ? 0 : i.waitingOn || i.state === "blocked" ? 2 : 1;
  return open
    .map((i, n) => ({ i, n }))
    .sort((a, b) => rank(a.i) - rank(b.i) || a.n - b.n)
    .map((x) => x.i);
}
export const points = (i: Item) => SIZES[i.size] ?? 1;

/** The mock and idea folders: each must be tied to an open item until retired. */
export const TRIALS = ["mocks", "ideas"] as const;
export function trialPages(): {
  kind: (typeof TRIALS)[number];
  name: string;
  href: string;
}[] {
  return TRIALS.flatMap((kind) => {
    const dir = join(ROOT, "src/app/tfl", kind);
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
      .filter((n) => statSync(join(dir, n)).isDirectory())
      .map((name) => ({ kind, name, href: `/tfl/${kind}/${name}` }));
  });
}
const refersTo = (i: Item, href: string) =>
  i.ref === href || !!i.ref?.startsWith(href + "#");

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[a-z0-9][a-z0-9-]*$/;

/** Every rule the commit hook enforces; an empty list means the file is good. */
export function validate(s: Status): string[] {
  const p: string[] = [];
  if (!s || typeof s !== "object") return ["status.yaml is empty or not a map"];
  if (!s.project) p.push("project: missing");
  const ms = new Set<string>();
  for (const m of s.milestones ?? []) {
    if (!m.id || ms.has(m.id))
      p.push(`milestone ${m.id}: missing or repeated id`);
    ms.add(m.id);
    if (!m.name || !m.goal)
      p.push(`milestone ${m.id}: needs a name and a goal`);
    for (const k of ["start", "target", "planned", "done"] as const)
      if (m[k] !== undefined && !DATE.test(String(m[k])))
        p.push(`milestone ${m.id}: ${k} must be YYYY-MM-DD`);
  }
  const ss = new Set((s.streams ?? []).map((x) => x.id));
  if (!ss.size) p.push("streams: list at least one");
  const ids = new Set<string>();
  for (const i of s.items ?? []) {
    const at = `item ${i.id ?? "(no id)"}`;
    if (!i.id || !ID.test(i.id))
      p.push(`${at}: id must be lower-case-with-dashes`);
    if (ids.has(i.id)) p.push(`${at}: id is used twice`);
    ids.add(i.id);
    if (!i.title) p.push(`${at}: needs a title`);
    if (!STATES.includes(i.state))
      p.push(`${at}: state must be one of ${STATES.join(", ")}`);
    if (!ss.has(i.stream)) p.push(`${at}: unknown stream "${i.stream}"`);
    if (i.milestone !== undefined && !ms.has(i.milestone))
      p.push(`${at}: unknown milestone "${i.milestone}"`);
    if (!(i.size in SIZES)) p.push(`${at}: size must be s, m or l`);
    if (!i.owner) p.push(`${at}: needs an owner`);
    if (i.state === "done" && !DATE.test(String(i.done ?? "")))
      p.push(`${at}: done items need done: YYYY-MM-DD`);
    if (i.state !== "done" && i.done !== undefined)
      p.push(`${at}: has a done date but is ${i.state}`);
    if (i.state === "blocked" && !i.why)
      p.push(`${at}: blocked items need a why`);
    if (i.waitingOn && !i.ask)
      p.push(`${at}: waiting on ${i.waitingOn}, so it needs an ask`);
    if (i.asked !== undefined && !DATE.test(String(i.asked)))
      p.push(`${at}: asked must be YYYY-MM-DD`);
    if (i.state === "review" && !i.waitingOn)
      p.push(`${at}: in review, so say who it waits on (waitingOn)`);
    // The request loop (Rob, 2026-12-14): every ask carries his words,
    // every answered ask says what was done, and a proposal shows itself.
    if (i.decision !== undefined && !DECISIONS.includes(i.decision))
      p.push(`${at}: decision must be one of ${DECISIONS.join(", ")}`);
    if (!!i.decision !== (i.decided !== undefined))
      p.push(`${at}: a decision and its decided date go together`);
    if (i.decided !== undefined && !DATE.test(String(i.decided)))
      p.push(`${at}: decided must be YYYY-MM-DD`);
    if (i.decision === "changes" && !i.reply)
      p.push(`${at}: asked for changes, so keep Rob's reply`);
    if (i.proposal && i.state !== "done" && !i.waitingOn && !i.decision)
      p.push(`${at}: a proposal waits on rob (state: review, waitingOn: rob)`);
    if ((i.before || i.after) && !i.proposal && i.state !== "done")
      p.push(`${at}: before and after go with a proposal, or a done item`);
    for (const k of ["before", "after"] as const) {
      const v = i[k];
      if (v && !v.startsWith("/") && !v.startsWith("http"))
        if (!/^[\w.-]+$/.test(v) || !existsSync(join(REQUESTS_DIR, v)))
          p.push(`${at}: ${k} ${v} is not a file in docs/requests`);
    }
    if (
      String(i.asked ?? "") >= LOOP_FROM ||
      String(i.done ?? "") >= LOOP_FROM
    ) {
      // Rob's own words, or the written plan the item came from.
      if (i.asked && !i.quote && !i.ref)
        p.push(`${at}: an ask keeps Rob's words (quote) or its source (ref)`);
      if (i.quote && !i.asked)
        p.push(`${at}: a quote needs the day it was asked`);
      if (i.state === "done" && i.asked && !i.detail && !i.decision)
        p.push(`${at}: done, so say what was done (detail) to close the loop`);
    }
  }
  // Mocks and ideas never drift (Rob, 2026-12-13): each folder is tied to an
  // open item (waiting on Rob, or Claude moving it into the design system),
  // and once that work is done the folder goes.
  const items = s.items ?? [];
  for (const t of trialPages()) {
    const open = items.filter((i) => isOpen(i) && refersTo(i, t.href));
    if (!open.length) {
      const closed = items.some((i) => !isOpen(i) && refersTo(i, t.href));
      p.push(
        closed
          ? `${t.href} is settled in status.yaml: move what was approved into /tfl/design-system and delete src/app/tfl/${t.kind}/${t.name}`
          : `${t.href} has no open item in status.yaml: add one that waits on rob (state: review) with ref: ${t.href}`,
      );
    }
  }
  for (const i of items.filter(isOpen)) {
    const m = i.ref?.match(/^\/tfl\/(mocks|ideas)\/([a-z0-9-]+)/);
    if (m && !existsSync(join(ROOT, "src/app/tfl", m[1], m[2])))
      p.push(`item ${i.id}: ref ${i.ref} has no folder under src/app/tfl`);
  }
  return p;
}

/** When a path last changed: its last commit, or its file time if uncommitted. */
export function lastChanged(path: string): {
  at: string;
  uncommitted: boolean;
} {
  const rel = relative(ROOT, path);
  try {
    const dirty = execFileSync("git", ["status", "--porcelain", "--", rel], {
      cwd: ROOT,
      encoding: "utf8",
    }).trim();
    const at = execFileSync("git", ["log", "-1", "--format=%cI", "--", rel], {
      cwd: ROOT,
      encoding: "utf8",
    }).trim();
    if (at && !dirty) return { at, uncommitted: false };
  } catch {
    /* not a git checkout: fall back to the file time */
  }
  const newest = (p: string): number =>
    statSync(p).isDirectory()
      ? Math.max(0, ...readdirSync(p).map((n) => newest(join(p, n))))
      : statSync(p).mtimeMs;
  return { at: new Date(newest(path)).toISOString(), uncommitted: true };
}

/** Every /tfl page (page.dev.tsx), as a route, with when it last changed. */
export function tflPages(): {
  href: string;
  dir: string;
  at: string;
  uncommitted: boolean;
}[] {
  const out: { href: string; dir: string }[] = [];
  const walk = (dir: string, route: string) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n);
      if (statSync(p).isDirectory())
        walk(p, n.startsWith("(") ? route : `${route}/${n}`);
      else if (n === "page.dev.tsx") out.push({ href: route, dir });
    }
  };
  for (const base of ["src/app/tfl", "src/app/(site)/tfl"]) {
    const d = join(ROOT, base);
    if (existsSync(d)) walk(d, "/tfl");
  }
  return out
    .map((x) => ({ ...x, ...lastChanged(x.dir) }))
    .sort((a, b) => a.href.localeCompare(b.href));
}
