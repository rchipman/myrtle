/**
 * What a Path stop says aloud, step by step (whole-story-touchstone): the
 * narrator's clips (scripts/audio/narrate.mjs voices them, the manifest is
 * data/audio/narration/<path>.json) and the verses they lead into, read by
 * the chapter's own reader (quoteListen). The stop's player (StopNarrator)
 * plays each step's parts in order and turns the step when they end.
 *
 * - Where we are: the welcome (left out when the reader comes straight on
 *   from the stop before), the arc's opening, the picture, the bridge in.
 * - Read: the idea itself, then each verse it leads into, lead-in first.
 * - Checkpoint: the Explorer hears the recap and plays on; the Scholar hears
 *   the quiz's opening and the player waits for the answers.
 * - See it: the place's verse, when a lead-in names it.
 * - Reflect: the bridge out, the path's lesson at its end, the question and
 *   a moment to think, an arc's award where the arc ends, the hand-off.
 */
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseRef, type Range } from "@/lib/bible/reference";
import { quoteListen } from "./quote-listen";

export type NarrationPart =
  | {
      kind: "clip";
      src: string;
      ms: number;
      text: string;
      /** Only when the reader arrives fresh, not from the stop before. */
      welcome?: true;
      /** Only in this reader mode. */
      mode?: "explorer" | "scholar";
    }
  | {
      kind: "verses";
      src: string;
      /** The window in the reading, in ms. */
      start: number;
      end: number;
      ref: string;
    }
  | { kind: "pause"; ms: number };

/** A stop's parts, by step id ("where", "read-1", "check-1"…). */
export type StopScript = Record<string, NarrationPart[]>;

type Manifest = Record<
  string,
  { src: string; hash: string; ms: number; text: string }
>;

/** How long Reflect's question is left to think about. */
const THINK_MS = 4000;

type Narration = {
  stops?: Record<string, { leadIns?: Record<string, string> }>;
};

const files = new Map<string, unknown>();

function readJson<T>(file: string): T | null {
  if (!files.has(file)) {
    const f = join(process.cwd(), file);
    files.set(file, existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null);
  }
  return files.get(file) as T | null;
}

/** As narrate.mjs names a lead-in. */
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A range's first and last verse as one number, to compare within a book. */
const order = (r: Range) => r.start.chapter * 1000 + r.start.verse;
const close = (r: Range) => r.end.chapter * 1000 + r.end.verse;

const overlaps = (a: Range, b: Range) =>
  a.start.book === b.start.book && order(a) <= close(b) && order(b) <= close(a);

const within = (a: Range, b: Range) =>
  a.start.book === b.start.book && order(a) >= order(b) && close(a) <= close(b);

const ranges = (refs: string[] | undefined) =>
  (refs ?? []).flatMap((r) => parseRef(r)?.ranges ?? []);

export function stopScript({
  path,
  stop,
  arc,
  arcEnds,
  last,
  ideas,
  seeRef,
}: {
  path: string;
  stop: string;
  /** The stop's arc, and whether the arc ends here. */
  arc?: string;
  arcEnds: boolean;
  /** The path's last stop on the road. */
  last: boolean;
  ideas: Array<{ id: string; verses?: string[]; whereToRead?: string[] }>;
  seeRef?: string;
}): StopScript | undefined {
  const m = readJson<Manifest>(`data/audio/narration/${path}.json`);
  if (!m) return undefined;
  // the refs the narrator leads into
  const leadIns = Object.keys(
    readJson<Narration>(`content/paths/narration/${path}.json`)?.stops?.[stop]
      ?.leadIns ?? {},
  );
  const clip = (
    key: string,
    extra: Partial<Extract<NarrationPart, { kind: "clip" }>> = {},
  ): NarrationPart[] => {
    const c = m[key];
    return c
      ? [{ kind: "clip", src: c.src, ms: c.ms, text: c.text, ...extra }]
      : [];
  };
  const say = (part: string, extra?: Parameters<typeof clip>[1]) =>
    clip(`${stop}/${part}`, extra);

  // each lead-in goes to the idea whose verses it reads, else the one whose
  // passage holds it; the place's verse goes to See it
  const placed = new Map<string, string>();
  for (const ref of leadIns) {
    const r = parseRef(ref)?.ranges[0];
    if (!r) continue;
    if (seeRef && ref === seeRef) {
      placed.set(ref, "see-it");
      continue;
    }
    const i = ideas.findIndex((k) =>
      ranges(k.verses).some((v) => overlaps(r, v)),
    );
    const j =
      i >= 0
        ? i
        : ideas.findIndex((k) =>
            ranges(k.whereToRead).some((v) => within(r, v)),
          );
    placed.set(ref, j >= 0 ? `read-${j + 1}` : "where");
  }
  const leadInto = (step: string): NarrationPart[] =>
    leadIns
      .filter((ref) => placed.get(ref) === step)
      .sort(
        (a, b) => order(parseRef(a)!.ranges[0]) - order(parseRef(b)!.ranges[0]),
      )
      .flatMap((ref) => {
        const heard = quoteListen(ref, "BSB");
        return [
          ...say(`lead-in-${slug(ref)}`),
          ...(heard
            ? [
                {
                  kind: "verses" as const,
                  src: heard.src,
                  start: heard.start,
                  end: heard.end,
                  ref,
                },
              ]
            : []),
        ];
      });

  const script: StopScript = {
    where: [
      ...say("welcome", { welcome: true }),
      ...say("arcintro"),
      ...say("picture"),
      ...say("bridge-before"),
      ...leadInto("where"),
    ],
    "see-it": leadInto("see-it"),
    reflect: [
      ...say("bridge-after"),
      ...(last ? clip("_path/lesson") : []),
      ...say("reflect"),
      { kind: "pause", ms: THINK_MS },
      ...(arcEnds && arc ? clip(`_path/arc-${arc}`) : []),
      ...(last ? clip("_path/award") : say("handoff")),
    ],
  };
  ideas.forEach((k, i) => {
    script[`read-${i + 1}`] = [
      ...clip(`_idea/${k.id}`),
      ...leadInto(`read-${i + 1}`),
      // the Explorer's recap of the whole stop, once every idea is read
      ...(i === ideas.length - 1
        ? say("explorerrecap", { mode: "explorer" })
        : []),
    ];
    // the Scholar's opening at the first checkpoint, then the questions
    // wait for answers
    script[`check-${i + 1}`] =
      i === 0 ? say("quizintro", { mode: "scholar" }) : [];
  });
  return script;
}
