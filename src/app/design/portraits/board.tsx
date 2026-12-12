"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { Check, Copy, Download, Flag, Trash2 } from "lucide-react";
import { GodMark } from "@/components/myrtle/god-mark";
import { Portrait } from "@/components/myrtle/portrait";

/**
 * The portrait picker's board: one card per person, the AI sketch and the
 * AI-off slot side by side, my confidence and reason, a "Looks wrong" flag,
 * a pick (AI on, AI off, or another stand-in), a note and the verses where
 * they speak. Two tabs: people with a page, and the speakers without one.
 * Everything stays in localStorage until Rob copies or downloads the JSON.
 */

/** A verse where someone speaks, and its place in the reader. */
export type Ref = { label: string; href: string };

export type CastMember = {
  /** "cast": a person with a page; "speaker": a speaker without one. */
  section: "cast" | "speaker";
  /** Entity id, or label:<label>|<portrait> / name:<name-index id>. */
  id: string;
  name: string;
  summary: string;
  /** Their page, where they have one. */
  href: string | null;
  /** The portrait id this person wears today (retired paintings resolved). */
  portrait: string | null;
  /** What that portrait is, in words ("Stand-in: older king"). */
  wears: string;
  /** Their own sketch, not a shared stand-in. */
  own: boolean;
  /** How many people in the cast wear the same image. */
  sharedBy: number;
  /** 0 to 100, or null when not rated (or rated against another image). */
  confidence: number | null;
  why: string;
  /** The rating was made for an image this person no longer wears. */
  stale: boolean;
  /** My pick: the portrait I think fits best (may be what they wear now). */
  suggest: string | null;
  suggestName: string | null;
  /** 0 to 100: how well my pick fits; the board sorts by it. */
  suggestConfidence: number | null;
  suggestWhy: string | null;
  /** Nothing we have fits well: what a new faceless sketch should show. */
  needsNew: string | null;
  /** How many tagged lines they speak, and in which verses. */
  lines: number;
  /** Words in those lines: the "most words" sort ranks by it. */
  words: number;
  refs: Ref[];
  /** A speaker named only by a label, not by a name. */
  label?: boolean;
};

export type StandInOption = { id: string; name: string; group: string };

/** The order the dropdown's groups come in: eras, one person before groups. */
export const STAND_IN_GROUPS = [
  "Own sketches (one named person)",
  "Patriarchs (Genesis): one person",
  "Israel, Exodus to exile: one person",
  "Israel, Exodus to exile: groups",
  "Other nations: one person",
  "Other nations: groups",
  "First century: one person",
  "First century: groups",
  "Any era: one person",
  "Angels, spirits and other figures",
] as const;

type Choice = "ai-on" | "ai-off" | "other";
type Pick = {
  pick?: Choice;
  swapTo?: string;
  wrong?: boolean;
  note?: string;
};
type Picks = Record<string, Pick>;

const KEY = "myrtle:design:portrait-picks";
const LOW = 60;
const HIGH = 75;

let cachedRaw: string | null = null;
let cached: Picks = {};
const listeners = new Set<() => void>();

function read(): Picks {
  const raw =
    typeof window === "undefined" ? null : window.localStorage.getItem(KEY);
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    cached = raw ? (JSON.parse(raw) as Picks) : {};
  } catch {
    cached = {};
  }
  return cached;
}

function write(next: Picks) {
  const raw = JSON.stringify(next);
  window.localStorage.setItem(KEY, raw);
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

const EMPTY: Picks = {};
function usePicks(): Picks {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

function update(id: string, change: Partial<Pick>) {
  const all = read();
  const next: Pick = { ...all[id], ...change };
  const blank = !next.pick && !next.wrong && !next.note?.trim() && !next.swapTo;
  const copy = { ...all };
  if (blank) delete copy[id];
  else copy[id] = next;
  write(copy);
}

/** What I would pick for this person, as the pre-marked choice. */
function recommended(m: CastMember): Choice | null {
  if (m.suggest && m.suggest !== m.portrait) return "other";
  if (!m.portrait) return null;
  if (m.confidence !== null && m.confidence < LOW) return "ai-off";
  return "ai-on";
}

/** How sure I am of the best pick; no pick sorts first. */
function pickScore(m: CastMember): number {
  return m.suggestConfidence ?? m.confidence ?? -1;
}

type Band = "none" | "low" | "middling" | "high" | "unrated";
function band(m: CastMember): Band {
  if (!m.portrait) return "none";
  if (m.confidence === null) return "unrated";
  if (m.confidence < LOW) return "low";
  if (m.confidence < HIGH) return "middling";
  return "high";
}

const BAND_STYLE: Record<Band, string> = {
  none: "border-ink border-dashed text-ink",
  low: "border-ink bg-ink text-page",
  middling: "border-ink text-ink",
  high: "border-rule-strong text-ink-muted",
  unrated: "border-rule text-ink-faint",
};

const BUTTON =
  "inline-flex items-center gap-1.5 rounded-full border border-rule-strong px-3 py-1.5 font-ui text-sm text-ink hover:bg-surface-sunken";
const BOX =
  "block w-full resize-y rounded-md border border-rule bg-page px-3 py-2 font-ui text-sm text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none";

/* AI on and AI off forced side by side, whatever the reader setting says. */
const HATCH =
  "repeating-linear-gradient(135deg, color-mix(in srgb, var(--rule) 70%, transparent) 0 1px, transparent 1px 7px), var(--surface-sunken)";
const LOCAL_CSS = `
.pp-off img { visibility: hidden !important; }
.pp-off span:has(> img) { background: ${HATCH} !important; }
.pp-off [data-ai-art-icon] { display: flex !important; }
.pp-on img { visibility: visible !important; }
.pp-on [data-ai-art-icon] { display: none !important; }
.pp-on span:has(> img) { background: var(--medallion-canvas) !important; }
`;

type Filter =
  "all" | "none" | "low" | "middling" | "high" | "new" | "flagged" | "changed";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "none", label: "No portrait" },
  { id: "low", label: `Low (under ${LOW})` },
  { id: "middling", label: `Middling (${LOW} to ${HIGH - 1})` },
  { id: "high", label: `High (${HIGH} and up)` },
  { id: "new", label: "Needs a new sketch" },
  { id: "flagged", label: "Flagged by you" },
  { id: "changed", label: "Changed by you" },
];

const PAGE = 60;

export function PortraitBoard({
  cast,
  speakers,
  standIns,
}: {
  cast: CastMember[];
  speakers: CastMember[];
  standIns: StandInOption[];
}) {
  const picks = usePicks();
  const [section, setSection] = useState<CastMember["section"]>("cast");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<"shaky" | "words">("shaky");
  const [limit, setLimit] = useState(PAGE);
  const list = section === "cast" ? cast : speakers;

  // shakiest pick first (among equals, those heard most), or most words first
  const sorted = useMemo(
    () =>
      [...list].sort((a, b) =>
        order === "words"
          ? b.words - a.words || a.name.localeCompare(b.name)
          : pickScore(a) - pickScore(b) ||
            (a.confidence ?? -1) - (b.confidence ?? -1) ||
            b.lines - a.lines ||
            a.name.localeCompare(b.name),
      ),
    [list, order],
  );

  const counts = useMemo(() => {
    const c = { none: 0, low: 0, middling: 0, high: 0, unrated: 0 };
    for (const m of list) c[band(m)]++;
    return c;
  }, [list]);

  const q = query.trim().toLowerCase();
  const shown = sorted.filter((m) => {
    const p = picks[m.id];
    if (filter === "flagged" && !p?.wrong) return false;
    if (filter === "changed" && !p) return false;
    if (filter === "new" && !m.needsNew) return false;
    if (
      (filter === "none" ||
        filter === "low" ||
        filter === "middling" ||
        filter === "high") &&
      band(m) !== filter
    )
      return false;
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q) ||
      m.wears.toLowerCase().includes(q) ||
      m.refs.some((r) => r.label.toLowerCase().startsWith(q))
    );
  });

  const tabs: [CastMember["section"], string][] = [
    ["cast", `People with a page (${cast.length})`],
    ["speaker", `Speakers without a page (${speakers.length})`],
  ];
  const fresh = list.filter((m) => m.needsNew).length;
  const summary = [
    fresh ? `${fresh} need a new sketch` : "",
    counts.none ? `${counts.none} with no portrait` : "",
    `${counts.low} low`,
    `${counts.middling} middling`,
    `${counts.high} high`,
    counts.unrated ? `${counts.unrated} not rated` : "",
  ]
    .filter(Boolean)
    .join(", ")
    .concat(`. Showing ${Math.min(limit, shown.length)} of ${shown.length}.`);

  return (
    <>
      <style>{LOCAL_CSS}</style>
      <div
        className="mb-6 flex flex-wrap gap-2 font-ui text-sm"
        role="tablist"
        aria-label="Which speakers"
      >
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={section === id}
            onClick={() => {
              setSection(id);
              setLimit(PAGE);
            }}
            className={
              "rounded-lg border px-4 py-2 font-medium transition-colors " +
              (section === id
                ? "border-ink bg-ink text-page"
                : "border-rule-strong text-ink hover:bg-surface-sunken")
            }
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-2 font-ui text-sm">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setFilter(f.id);
              setLimit(PAGE);
            }}
            className={
              "rounded-full border px-3 py-1.5 transition-colors " +
              (filter === f.id
                ? "border-ink bg-surface-sunken text-ink"
                : "border-rule text-ink-muted hover:border-rule-strong hover:text-ink")
            }
          >
            {f.label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-ink-muted">
          Sort
          <select
            value={order}
            onChange={(e) => {
              setOrder(e.target.value as "shaky" | "words");
              setLimit(PAGE);
            }}
            className="rounded-full border border-rule bg-page px-3 py-1.5 text-ink focus:border-ink focus:outline-none"
          >
            <option value="shaky">Shakiest first</option>
            <option value="words">Most words spoken</option>
          </select>
        </label>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="Find a name, a stand-in or a book"
          className="w-64 rounded-full border border-rule bg-page px-3 py-1.5 text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
      </div>
      <p className="mb-6 font-ui text-sm text-ink-muted">{summary}</p>
      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {shown.slice(0, limit).map((m) => (
          <MemberCard key={m.id} m={m} pick={picks[m.id]} standIns={standIns} />
        ))}
      </div>
      {shown.length > limit ? (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setLimit((n) => n + PAGE * 2)}
            className={BUTTON}
          >
            Show more ({shown.length - limit} left)
          </button>
        </div>
      ) : null}
      <ExportBar cast={cast} speakers={speakers} picks={picks} />
    </>
  );
}

function MemberCard({
  m,
  pick,
  standIns,
}: {
  m: CastMember;
  pick: Pick | undefined;
  standIns: StandInOption[];
}) {
  const rec = recommended(m);
  const chosen = pick?.pick;
  const swapTo = pick?.swapTo ?? m.suggest ?? "";
  const b = band(m);
  const title = m.label ? `“${m.name}”` : m.name;
  const meta = [
    m.section === "cast"
      ? m.id
      : m.label
        ? "label"
        : m.id.replace(/^name:/, "name index: "),
    m.portrait ? `wears ${m.wears}` : "no portrait",
    m.sharedBy > 1 ? `worn by ${m.sharedBy}` : "",
    m.own ? "own sketch" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <article
      className={
        "rounded-xl border bg-surface-raised p-4 " +
        (pick?.wrong ? "border-ink" : "border-rule")
      }
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-reading text-xl font-medium">
            {m.href ? (
              <Link
                href={m.href}
                className="underline-offset-4 hover:underline"
                target="_blank"
                rel="noreferrer"
              >
                {m.name}
              </Link>
            ) : (
              title
            )}
          </h2>
          <p className="mt-0.5 font-ui text-xs text-ink-faint">{meta}</p>
        </div>
        <span
          className={
            "shrink-0 rounded-full border px-2 py-0.5 font-ui text-xs font-medium tabular-nums " +
            BAND_STYLE[b]
          }
          title="My confidence that the portrait fits this person"
        >
          {m.confidence ?? "?"}
        </span>
      </header>
      {m.needsNew ? (
        <p className="mt-2 rounded-md border border-dashed border-ink px-2.5 py-1.5 font-ui text-xs text-ink">
          <span className="font-medium">Needs a new sketch:</span> {m.needsNew}
        </p>
      ) : null}
      <p className="mt-2 font-ui text-sm text-ink">
        {m.stale ? "Rated against an older image. " : ""}
        {m.why}
      </p>
      <p className="mt-1 line-clamp-2 font-ui text-xs text-ink-muted">
        {m.summary}
      </p>
      <Verses m={m} />

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Tile
          label="AI on"
          on={chosen === "ai-on"}
          mine={rec === "ai-on"}
          onPick={() => update(m.id, { pick: "ai-on" })}
        >
          {m.portrait ? (
            <Faces id={m.portrait} name={m.name} mode="pp-on" />
          ) : (
            <Empty />
          )}
        </Tile>
        <Tile
          label="AI off"
          on={chosen === "ai-off"}
          mine={rec === "ai-off"}
          onPick={() => update(m.id, { pick: "ai-off" })}
        >
          {m.portrait ? (
            <Faces id={m.portrait} name={m.name} mode="pp-off" />
          ) : (
            <Empty />
          )}
        </Tile>
        <Tile
          label="Something else"
          on={chosen === "other"}
          mine={rec === "other"}
          onPick={() => update(m.id, { pick: "other", swapTo })}
        >
          {swapTo ? (
            <Faces id={swapTo} name={m.name} mode="pp-on" />
          ) : (
            <Empty />
          )}
          <select
            value={swapTo}
            onChange={(e) =>
              update(m.id, { pick: "other", swapTo: e.target.value })
            }
            className="mt-2 w-full rounded-md border border-rule bg-page px-1.5 py-1 font-ui text-xs text-ink focus:border-ink focus:outline-none"
            aria-label={`Another stand-in for ${m.name}`}
          >
            <option value="">Choose a stand-in</option>
            {STAND_IN_GROUPS.map((g) => (
              <optgroup key={g} label={g}>
                {standIns
                  .filter((s) => s.group === g)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          {m.suggestName ? (
            <p className="mt-1 font-ui text-[11px] text-ink-faint">
              My pick
              {m.suggestConfidence !== null
                ? ` (${m.suggestConfidence})`
                : ""}:{" "}
              {m.suggest === m.portrait ? "keep what they wear" : m.suggestName}
              {m.suggestWhy ? `. ${m.suggestWhy}` : ""}
            </p>
          ) : null}
        </Tile>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label
          className={
            "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 font-ui text-sm transition-colors " +
            (pick?.wrong
              ? "border-ink bg-surface-sunken text-ink"
              : "border-rule text-ink-muted hover:border-rule-strong hover:text-ink")
          }
        >
          <input
            type="checkbox"
            className="sr-only"
            checked={Boolean(pick?.wrong)}
            onChange={(e) => update(m.id, { wrong: e.target.checked })}
          />
          <Flag size={14} aria-hidden />
          Looks wrong
        </label>
        {pick ? (
          <button
            type="button"
            onClick={() =>
              update(m.id, {
                pick: undefined,
                swapTo: undefined,
                wrong: undefined,
                note: undefined,
              })
            }
            className="font-ui text-xs text-ink-faint underline-offset-4 hover:text-ink hover:underline"
          >
            Reset
          </button>
        ) : null}
      </div>
      <textarea
        rows={2}
        value={pick?.note ?? ""}
        onChange={(e) => update(m.id, { note: e.target.value })}
        placeholder="What’s wrong, or what it should show (optional)"
        className={BOX + " mt-3"}
      />
    </article>
  );
}

const FIRST = 8;

/** The verses where this speaker speaks, the first few open, the rest folded. */
function Verses({ m }: { m: CastMember }) {
  if (!m.refs.length)
    return (
      <p className="mt-2 font-ui text-xs text-ink-faint">
        No tagged lines of speech.
      </p>
    );
  const link = (r: Ref) => (
    <Link
      href={r.href}
      target="_blank"
      rel="noreferrer"
      className="underline-offset-2 hover:text-ink hover:underline"
    >
      {r.label}
    </Link>
  );
  const join = (refs: Ref[]) =>
    refs.map((r, i) => (
      <span key={r.href}>
        {i ? ", " : ""}
        {link(r)}
      </span>
    ));
  const rest = m.refs.slice(FIRST);
  const heading = `Speaks ${m.words.toLocaleString("en-US")} ${m.words === 1 ? "word" : "words"} in ${m.lines} ${m.lines === 1 ? "line" : "lines"}, in ${m.refs.length} ${m.refs.length === 1 ? "verse" : "verses"}: `;
  return (
    <div className="mt-2 font-ui text-xs text-ink-muted">
      <p>
        <span className="text-ink">{heading}</span>
        {join(m.refs.slice(0, FIRST))}
        {rest.length ? "" : "."}
      </p>
      {rest.length ? (
        <details className="mt-1">
          <summary className="cursor-pointer text-ink-faint hover:text-ink">
            and {rest.length} more
          </summary>
          <p className="mt-1">{join(rest)}.</p>
        </details>
      ) : null}
    </div>
  );
}

function Faces({
  id,
  name,
  mode,
}: {
  id: string;
  name: string;
  mode: "pp-on" | "pp-off";
}) {
  if (id === "god-mark")
    return (
      <div className={mode + " flex items-end justify-center gap-2"}>
        <GodMark size={88} />
        <GodMark size={40} />
      </div>
    );
  return (
    <div className={mode + " flex items-end justify-center gap-2"}>
      <Portrait id={id} size={88} variant="medallion" alt={name} />
      <Portrait id={id} size={40} variant="bust" alt="" />
    </div>
  );
}

function Empty() {
  return (
    <div className="flex h-[88px] items-center justify-center font-ui text-xs text-ink-faint">
      None
    </div>
  );
}

function Tile({
  label,
  on,
  mine,
  onPick,
  children,
}: {
  label: string;
  on: boolean;
  mine: boolean;
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className={
        "flex flex-col rounded-lg border p-2 " +
        (on ? "border-ink bg-surface-sunken" : "border-rule")
      }
    >
      <div className="mb-2 flex items-center justify-between gap-1 font-ui text-xs">
        <span className="font-medium text-ink">{label}</span>
        {mine ? (
          <span
            className="inline-flex items-center gap-0.5 rounded-full border border-rule-strong px-1.5 py-px text-[10px] text-ink-muted"
            title="What I would pick"
          >
            <Check size={10} aria-hidden />
            Mine
          </span>
        ) : null}
      </div>
      {children}
      <button
        type="button"
        onClick={onPick}
        aria-pressed={on}
        className={
          "mt-2 rounded-full border px-2 py-1 font-ui text-xs transition-colors " +
          (on
            ? "border-ink bg-ink text-page"
            : "border-rule text-ink-muted hover:border-rule-strong hover:text-ink")
        }
      >
        {on ? "Picked" : "Pick"}
      </button>
    </div>
  );
}

function ExportBar({
  cast,
  speakers,
  picks,
}: {
  cast: CastMember[];
  speakers: CastMember[];
  picks: Picks;
}) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const byId = useMemo(
    () => new Map([...cast, ...speakers].map((m) => [m.id, m])),
    [cast, speakers],
  );
  const touched = Object.keys(picks).filter((id) => byId.has(id));
  const flagged = touched.filter((id) => picks[id]?.wrong).length;
  const status = `${touched.length} of ${cast.length + speakers.length} changed, ${flagged} flagged`;

  const json = useMemo(() => {
    const out: Record<string, unknown> = {};
    for (const id of Object.keys(picks).sort()) {
      const m = byId.get(id);
      const p = picks[id];
      if (!m || !p) continue;
      out[id] = {
        section: m.section === "cast" ? "person" : "speaker",
        name: m.name,
        wears: m.portrait,
        confidence: m.confidence,
        recommended: recommended(m),
        suggest: m.suggest,
        suggestConfidence: m.suggestConfidence,
        needsNew: m.needsNew,
        pick: p.pick ?? null,
        swapTo: p.pick === "other" ? (p.swapTo ?? null) : null,
        wrong: Boolean(p.wrong),
        note: p.note?.trim() || null,
        verses: m.refs.length,
        firstVerse: m.refs[0]?.label ?? null,
      };
    }
    return JSON.stringify(
      {
        page: "/design/portraits",
        castSize: cast.length,
        speakersSize: speakers.length,
        touched: Object.keys(out).length,
        flagged,
        picks: out,
      },
      null,
      2,
    );
  }, [picks, byId, cast.length, speakers.length, flagged]);

  // the time goes on when it leaves the page, not while it renders
  const stamped = () =>
    JSON.stringify(
      { exported: new Date().toISOString(), ...JSON.parse(json) },
      null,
      2,
    );
  const copy = async () => {
    await navigator.clipboard.writeText(stamped());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([stamped()], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "portrait-picks.json";
    a.click();
    URL.revokeObjectURL(url);
  };
  const clear = () => {
    if (window.confirm("Clear every portrait pick, flag and note?")) write({});
  };

  return (
    <div className="fixed right-4 bottom-4 z-50 w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-rule bg-surface-raised p-4 shadow-lift">
      <p className="font-ui text-sm text-ink">{status}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={BUTTON}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy JSON"}
        </button>
        <button type="button" onClick={download} className={BUTTON}>
          <Download size={14} />
          Download
        </button>
        <button type="button" onClick={clear} className={BUTTON}>
          <Trash2 size={14} />
          Clear
        </button>
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="font-ui text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
        >
          {show ? "Hide JSON" : "Show JSON"}
        </button>
      </div>
      {show ? (
        <pre className="mt-3 max-h-72 overflow-auto rounded-md border border-rule bg-page p-2 font-mono text-xs text-ink">
          {json}
        </pre>
      ) : null}
    </div>
  );
}
