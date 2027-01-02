/**
 * What a Path stop says aloud, step by step (whole-story-touchstone): the
 * narrator's clips (scripts/audio/narrate.mjs voices them, the manifest is
 * data/audio/narration/<path>.json) and the verses they lead into, read by
 * the chapter's own reader (quoteListen). The stop's player (StopNarrator)
 * plays each step's parts in order and turns the step when they end.
 *
 * - Where we are: the welcome (left out when the reader comes straight on
 *   from the stop before), the arc's opening, the picture, the opening
 *   paragraph itself, the bridge in, the world around the story (led into
 *   by a line saying what it is).
 * - Read: the idea itself, each slide's picture told after that slide's words
 *   (picture-told-after-its-own-slide: the idea's one clip is played in
 *   pieces, cut in the silence between two slides), then each verse it leads
 *   into, lead-in first.
 * - Checkpoint: the Explorer hears the recap and plays on; the Scholar hears
 *   the quiz's opening and the player waits for the answers. A checkpoint
 *   without the stop's own opening for the reader's mode (every Explorer's,
 *   the Scholar's after the first) has the path's line for it. Then, where
 *   the idea has a Go further it is its own step after the quiz, open to
 *   every reader: where its invitation is voiced, the narrator says what the
 *   passage holds and waits for Play (path-narration-go-further-pause,
 *   go-further-for-everyone). Where its reading is voiced, Play then reads
 *   it as shown, an aside (go-further-narrated): More to know, the
 *   passages chapter by chapter, Evidence, each led into, then a hand-off.
 * - See it: the caption under the place, then the place's verse, when a
 *   lead-in names it.
 * - Spotlight: the narrator's own words on the person, place, theme or fact
 *   the slide shows (path-narration-every-slide).
 * - Review, when it is due: a short line, then the player waits for the
 *   answers, in both reader modes, as at the Scholar's checkpoints.
 * - Reflect: the bridge out, the path's lesson at its end, the question and
 *   a moment to think.
 *   Where the reflect stop is voiced, the narrator asks the reader to take
 *   their time and the player waits for Play in place of the moment.
 * - Stamp, the slide after it: an arc's close where the arc ends, then the
 *   path's award or the hand-off, over the way on.
 *   On a side stop the hand-off is said on its Next step, back to the road.
 *
 * Every step a stop shows has a part (path-narration-every-slide): each
 * slot is filled once its clip is voiced (whole-story-one-script writes the
 * words), and is passed over until then.
 *
 * The stop breathes (path-narration-pauses): a short pause between one
 * clip and the next, a longer one after each Bible reading so the Word
 * lands, and the player's own gap between steps; the beds play on under
 * them. Pauses are parts of the script, never baked into the clips.
 *
 * Follow along (path-narration-follow-along): a part's `at` names the block
 * on the stop's page it reads (the block's `data-said`), and a verse window
 * carries each verse's time, so the player can light what is being read.
 * Each lead-in's verses have a card of their own (`stepReadings`), laid out
 * in the order read (path-slides-follow-narration).
 */
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expandRef, parseRef, type Range } from "@/lib/bible/reference";
import { bookIndex } from "@/lib/bible/books";
import { unrespellClip } from "@/lib/pronounce";
import { alignTimed, blockStarts, SHOWN_WORD } from "@/lib/path-follow";
import { stripCites } from "./footnotes";
import { quoteListen } from "./quote-listen";
import { chapterAudio } from "./chapter-audio";
import type { SlidePicture } from "./slide-pictures";

/** Where on the page a part is read from: the block's `data-said`. */
export type Said =
  | "opening"
  | "bridge-before"
  | "world"
  | "idea"
  | "bridge-after"
  | "lesson"
  | "reflect"
  /** See it's caption, under the place. */
  | "see-it"
  /** An idea's Go further, on its checkpoint once the card is earned. */
  | "further"
  /** A block of it read aloud (go-further-narrated): `deeper-<n>`, a
   * paragraph of More to know, or `claim-<n>`, a line of Evidence. */
  | `further:${string}`
  | `verse:${string}`
  /** A reading's lead-in, printed on the reading's slide (mock B). */
  | `lead:${string}`
  /** A deep dive's block, by its clip key (dive-narration-player). */
  | `dive:${string}`;

/** A word as heard: [from, to) in its text, and its start and end in ms
 * (align-narration.py for a clip, align.py for a reading). */
export type Timed = [from: number, to: number, start: number, end: number];

export type NarrationPart =
  | {
      kind: "clip";
      src: string;
      /** The whole file's length, whatever piece of it this part plays. */
      ms: number;
      /** A piece of the file, in ms (an idea cut between two of its slides,
       * picture-told-after-its-own-slide): from its top with no `start`, to
       * its end with no `end`. `text` and `words` stay the whole clip's. */
      start?: number;
      end?: number;
      /** The deck cards, first and last, that piece reads. */
      cards?: [number, number];
      text: string;
      /** The block it reads, if the page shows one. */
      at?: Said;
      /** Each word's time in the clip, where the page shows the block or
       * the clip is a caption. */
      words?: Timed[];
      /** The narrator's frame, whose words the slide doesn't show: shown as
       * a caption over the slide while it plays (narration-captions). */
      caption?: true;
      /** Only when the reader arrives fresh, not from the stop before. */
      welcome?: true;
      /** The path's first-visit line naming the narration's choices
       * (narration-options): said only to a reader who has not yet seen
       * them, with the panel on the slide. */
      options?: true;
      /** Only in this reader mode. */
      mode?: "explorer" | "scholar";
      /** The offer of the mode at a path's first checkpoint: said only to a
       * reader who has not chosen one (narration-quiz-invite-voice). */
      unchosen?: true;
      /** The invitation into this idea's Go further: said only while it is
       * on screen, then the player waits for Play. */
      further?: string;
      /** A slide picture's part (slide-art-narration): the picture it
       * tells of, by its file, for the full-screen view and the
       * narration options to know it by. */
      picture?: string;
      /** The deck card that picture is on: the deck holds it there while the
       * picture is described, even when the idea's words have moved on. */
      card?: number;
      /** That picture's nudity swap, if it has one. */
      pictureSwap?: string;
      /** An aside (the world, the spotlight, a Go further read aloud): a
       * reader may turn them off (narration-options). */
      aside?: true;
      /** Said only with the asides off: a Go further's invitation to read
       * it yourself, where it is read aloud with them on. */
      noAsides?: true;
      /** Only while this view of the opening shows: its sketch with AI
       * art on ("ai"), its painting with it off ("plain"). */
      view?: "ai" | "plain";
      /** A picture whose nudity swap has a part of its own (a deep dive's,
       * or a stop's crop): the original's (false), said while artworks with
       * nudity show, or the swap's (true), said while they are hidden. */
      modest?: boolean;
      /** Kept in view while a caption is said: the page block it leads into
       * (a deep dive's lead-in, its quote; dive-narration-player). */
      near?: Said;
    }
  | {
      kind: "verses";
      src: string;
      /** The window in the reading, in ms. */
      start: number;
      end: number;
      ref: string;
      /** How far the reader is under the narrator, in dB (narrators.ts):
       * the player plays the sitting's clips that much softer
       * (narrator-reader-loudness-match). */
      gainDb?: number;
      /** The quote on the page that shows these verses. */
      at?: Said;
      /** A passage in a Go further read aloud: left out with the asides. */
      aside?: true;
      /** Which chapter of a quote that crosses chapters this window reads
       * (0 for its first): its verse numbers repeat in the others, so the
       * page's verse is found by chapter as well as number. */
      run?: number;
      /** Each verse's window in the reading, in ms, and the quote showing
       * it where that isn't `at` (a window read across two cards), or null
       * where no quote on the page shows it. */
      times?: Array<{
        v: number;
        start: number;
        end: number;
        at?: Said | null;
        /** The verse's words in the reading (offsets in the verse's text). */
        words?: Timed[];
      }>;
    }
  | {
      kind: "pause";
      ms: number;
      /** A stop, not a breath: the player waits for the reader's Play. */
      wait?: true;
      /** A breath put between two parts (breathe), not a moment of its own. */
      breath?: true;
      /** The stop after the options line (narration-options): left out with it. */
      options?: true;
    };

/** A stop's parts, by step id ("where", "read-1", "check-1"…). */
export type StopScript = Record<string, NarrationPart[]>;

type Manifest = Record<
  string,
  {
    src: string;
    hash: string;
    /** the audio's own version (scripts/audio/clip-versions.mjs) */
    v?: string;
    ms: number;
    text: string;
  }
>;

/** How long Reflect's question is left to think about, where no reflect
 * stop is voiced to wait for Play instead. */
const THINK_MS = 4000;
/** A breath between one clip and the next. */
export const BREATH_MS = 600;
/** After a Bible reading, before what follows: let the Word land. */
export const AFTER_READING_MS = 1500;

/**
 * A step's parts with a breath between each two that speak: longer after a
 * reading. A pause already there (a moment to think, a stop) stands alone.
 */
export function breathe(parts: NarrationPart[]): NarrationPart[] {
  const out: NarrationPart[] = [];
  for (const p of parts) {
    const before = out.at(-1);
    if (before && before.kind !== "pause" && p.kind !== "pause")
      out.push({
        kind: "pause",
        ms: before.kind === "verses" ? AFTER_READING_MS : BREATH_MS,
        breath: true,
      });
    out.push(p);
  }
  return out;
}

/** The words a page shows for a paragraph that its clip reads: cites, links,
 * emphasis and a bracketed reference out (narrate.mjs's spoken() leaves those
 * unsaid: "(1 Cor 10:7)"), each word as the player splits them (SHOWN_WORD: a
 * hyphen joins "Amel-Marduk" into one). */
export const shownWords = (paragraph: string): string[] =>
  stripCites(paragraph)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\s*\([^)]*\d+:\d+[^)]*\)/g, "")
    .replace(/\*+/g, "")
    .match(SHOWN_WORD) ?? [];

/** The least silence between two slides' words that a clip is cut in. */
const CUT_GAP_MS = 120;

/**
 * Where an idea's clip may be cut before each of its slides, in ms: the
 * middle of the silence between the last word of one paragraph and the first
 * of the next, by the clip's word timings. Undefined for the first slide, and
 * where the timings give no clean break.
 */
export function slideCuts(
  text: string,
  words: readonly Timed[],
  body: readonly string[],
): Array<number | undefined> {
  const shown = body.flatMap((p, block) =>
    shownWords(p).map((word) => ({ word, block })),
  );
  const map = alignTimed(
    text,
    words,
    shown.map((w) => w.word),
  );
  const starts = blockStarts(
    text,
    words,
    map.map((k) => shown[k]?.block),
    body.length,
  );
  return starts.map((start, b) => {
    if (b === 0 || start === undefined) return undefined;
    const at = words.findIndex((w) => w[2] === start);
    if (at < 1) return undefined;
    const before = words[at - 1][3];
    return start - before >= CUT_GAP_MS
      ? Math.round((before + start) / 2)
      : undefined;
  });
}

type Narration = {
  stops?: Record<
    string,
    {
      leadIns?: Record<string, string>;
      /** Each slide picture's part, by its file (slide-art-narration). */
      art?: Record<string, string>;
    }
  >;
  /** The lines that lead into each kind of aside (path-narration-aside-leadins). */
  asides?: Record<string, unknown>;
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

/** a portrait medallion, in the round frame */
const MEDALLION = /\/art\/portraits\/[^?]*-medallion/;

/** A slide picture's part, by its file: `/art/paths/sketch/x.webp` is
 * `art-paths-sketch-x` (narrate.mjs names it the same). */
export const artKey = (src: string) =>
  `art-${slug(src.replace(/^\/art\//, "").replace(/\.\w+$/, ""))}`;

/** A range's first and last verse as one number, to compare within a book. */
const order = (r: Range) => r.start.chapter * 1000 + r.start.verse;
/** Where a range starts in the Bible, book first (Isaiah 52 before Acts 8:
 * narration-pipeline-checks), to order a step's readings. */
const canon = (r: Range) => bookIndex(r.start.book) * 1_000_000 + order(r);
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
  side = false,
  offers = false,
  ideas,
  seeRef,
  pictures = [],
}: {
  path: string;
  stop: string;
  /** The stop's arc, and whether the arc ends here. */
  arc?: string;
  arcEnds: boolean;
  /** The path's last stop on the road. */
  last: boolean;
  /** A side stop: its Next step goes back to the road. */
  side?: boolean;
  /** A road stop with a side stop after it: its close offers the side stop
   * and the road, and the player waits for the reader's choice
   * (side-stop-handoff-choice). */
  offers?: boolean;
  ideas: ScriptIdea[];
  seeRef?: string;
  /** The pictures on the stop's slides (slidePictures), to place each
   * picture's part beside the card it is on. */
  pictures?: SlidePicture[];
}): StopScript | undefined {
  const m = readJson<Manifest>(`data/audio/narration/${path}.json`);
  if (!m) return undefined;
  const timed = readJson<Record<string, Timed[]>>(
    `data/audio/narration/${path}.words.json`,
  );
  // the refs the narrator leads into
  const narration = readJson<Narration>(`content/paths/narration/${path}.json`);
  const leadIns = Object.keys(narration?.stops?.[stop]?.leadIns ?? {});
  const clip = (
    key: string,
    extra: Partial<Extract<NarrationPart, { kind: "clip" }>> = {},
  ): NarrationPart[] => {
    const c = m[key];
    // the narrator's frame: words the slide doesn't show (narration-captions)
    // a lead-in printed on its reading's slide is read there (mock B)
    const caption = isCaption(key) && !extra.at?.startsWith("lead:");
    // word timings for a caption, and for a clip whose own words the page
    // shows (a lead-in's are not the verse it leads into)
    const words =
      caption || (extra.at && !extra.at.startsWith("verse:"))
        ? timed?.[key]
        : undefined;
    // the page's spelling of a name the narrator was given a respelling for
    const said = unrespellClip(c?.text ?? "", words);
    return c
      ? [
          {
            kind: "clip",
            // a new take of the same words is a new URL (release-2-review-code M3)
            src: `${c.src}?v=${c.v ?? c.hash}`,
            ms: c.ms,
            text: said.text,
            ...extra,
            ...(said.words?.length && { words: said.words }),
            ...(caption && { caption: true as const }),
          },
        ]
      : [];
  };
  const say = (part: string, extra?: Parameters<typeof clip>[1]) =>
    clip(`${stop}/${part}`, extra);

  // an aside set apart under its own kicker (the world around the story) is
  // led into by a line saying what it is: the path's wordings for its kind
  // in turn, by the stop's place, so no two stops in a row say the same
  // (path-narration-aside-leadins)
  const asideOf = (p: NarrationPart): NarrationPart =>
    p.kind === "pause" ? p : { ...p, aside: true };
  const place = pathStopIds(path).indexOf(stop);
  const aside = (kind: string, parts: NarrationPart[]): NarrationPart[] => {
    if (!parts.length) return parts;
    const key = asideWording(
      kind,
      narration?.asides?.[kind],
      (k) => m[k]?.text,
      place,
    );
    // the lead-in sits on the block it leads into, so the deck holds that
    // slide while it is said instead of turning by the clock
    // (narration-world-slide-skips)
    const on = parts.find((p) => p.kind === "clip")?.at;
    return (key ? [...clip(key, on ? { at: on } : {}), ...parts] : parts).map(
      asideOf,
    );
  };

  // each slide picture's part (slide-art-narration): said once a stop, just
  // after the words on its card (the idea's first card after the idea, a
  // reading's after its verses), so it tells how the picture bears on what
  // was just heard. A caption, as the narrator's frame is.
  const art = narration?.stops?.[stop]?.art ?? {};
  const told = new Set<string>();
  const tell = (pics: SlidePicture[]): NarrationPart[] =>
    pics.flatMap((p) => {
      // the opening's two views are each told, the player plays the one shown
      if (!(p.src in art) || (told.has(p.src) && !p.view)) return [];
      // no medallion is ever described, faceless or stand-in: a real-face one
      // gets its own part (narration-likeness-faces; narration-medallion-lines-fix)
      if (MEDALLION.test(p.src)) return [];
      told.add(p.src);
      // art the AI-art setting hides is told only with it on: the sketches,
      // portraits and stand-ins, whichever view the opening has
      const aiOnly =
        !p.view &&
        /\/art\/(portraits|marks|covers|paths\/sketch)\//.test(p.src);
      const shown = {
        ...(p.card !== undefined && { card: p.card }),
        ...(aiOnly && { view: "ai" as const }),
        ...(p.view && { view: p.view }),
      };
      // a swap that shows less than the picture has a part of its own, for a
      // reader who hides artworks with nudity: each hears what they see
      const own =
        p.swap && p.swap in art
          ? say(artKey(p.swap), { picture: p.swap, modest: true, ...shown })
          : [];
      if (own.length) told.add(p.swap!);
      return [
        ...say(artKey(p.src), {
          picture: p.src,
          ...(p.swap && { pictureSwap: p.swap }),
          ...(own.length && { modest: false }),
          ...shown,
        }),
        ...own,
      ];
    });
  const picturesOn = (step: string, on?: SlidePicture["on"] | "other") =>
    pictures.filter(
      (p) =>
        p.step === step &&
        (on === "other"
          ? p.on !== "idea" && !p.on?.startsWith("verse:")
          : p.on === on),
    );
  // where a picture is told, the opening's short picture line gives way
  const opening = tell(picturesOn("where"));
  // an opening whose only picture is its sketch shows none with AI art off,
  // so its short picture line is said with AI art on only
  // (narration-picture-both-views)
  const lead = picturesOn("where");
  const sketchOnly = lead.length > 0 && lead.every((p) => p.view === "ai");

  const placed = placeLeadIns(leadIns, ideas, seeRef);
  const leadInto = (step: string): NarrationPart[] =>
    leadIns
      .filter((ref) => placed.get(ref) === step)
      .sort(
        (a, b) => canon(parseRef(a)!.ranges[0]) - canon(parseRef(b)!.ranges[0]),
      )
      .flatMap((ref) => {
        const heard = quoteListen(ref, "BSB");
        // its own card shows the reading, verse for verse
        // (path-slides-follow-narration; See it's passage is the place's ref)
        const at: Said = `verse:${ref}`;
        const times = verseTimes(ref);
        return [
          ...say(`lead-in-${slug(ref)}`, { at: `lead:${ref}` }),
          ...(heard
            ? [
                {
                  kind: "verses" as const,
                  src: heard.src,
                  start: heard.start,
                  end: heard.end,
                  ...(heard.gainDb && { gainDb: heard.gainDb }),
                  ref,
                  at,
                  ...(times && { times }),
                },
              ]
            : []),
          // the picture on the reading's card
          ...tell(picturesOn(step, `verse:${ref}`)),
        ];
      });

  // the reflect stop: the stop's own words, else the path's
  const stopHere = say("reflect-stop");
  const reflectStop = stopHere.length ? stopHere : clip("_path/reflect-stop");

  const optionsClip = clip("_path/options", { options: true });
  const optionsLine: NarrationPart[] = optionsClip.length
    ? [...optionsClip, { kind: "pause", ms: 0, wait: true, options: true }]
    : [];

  const script: StopScript = {
    where: [
      ...say("welcome", { welcome: true, at: "opening" }),
      // the narration's choices, to a reader's first path only, then a stop
      // for them to choose (narration-options)
      ...(place === 0 && !side ? optionsLine : []),
      ...say("arcintro", { at: "opening" }),
      ...(opening.length
        ? []
        : say("picture", {
            at: "opening",
            ...(sketchOnly && { view: "ai" as const }),
          })),
      // the opening paragraph as written, for every reader, lit as heard
      // (path-narration-opening-read)
      ...say("recap", { at: "opening" }),
      // the opening's picture, told once its paragraph is heard
      ...opening,
      ...say("bridge-before", { at: "bridge-before" }),
      // the world around the story, under the bridge on the page
      ...aside("world", say("world", { at: "world" })),
      ...leadInto("where"),
    ],
    "see-it": [...say("see-it", { at: "see-it" }), ...leadInto("see-it")],
    // led into as the world is: a line saying what it is
    // (path-narration-aside-leadins)
    spotlight: aside("spotlight", say("spotlight")),
    // played only when the step shows (a review due); the player then
    // waits for the answers (StopNarrator)
    review: clip("_path/review"),
    reflect: [
      ...say("bridge-after", { at: "bridge-after" }),
      ...(last ? clip("_path/lesson", { at: "lesson" }) : []),
      ...say("reflect", { at: "reflect" }),
      ...(reflectStop.length
        ? [
            ...reflectStop,
            { kind: "pause" as const, ms: 0, wait: true as const },
          ]
        : [{ kind: "pause" as const, ms: THINK_MS }]),
    ],
    // the stamp slide (stamp-needs-every-slide-read): the arc's close, then
    // the award or the hand-off, over the stamp and the way on
    stamp: [
      ...(arcEnds && arc ? clip(`_path/arc-${arc}`) : []),
      ...(last ? clip("_path/award") : side || offers ? [] : say("handoff")),
    ],
    // a close that offers a side stop reads the offer over the Where next
    // slide and waits for the reader to choose (side-stop-handoff-choice)
    ...(offers && !last && !side && say("handoff").length
      ? {
          "where-next": [
            ...say("handoff"),
            { kind: "pause" as const, ms: 0, wait: true as const },
          ],
        }
      : {}),
    // a side stop's way back to the road
    ...(side && { next: say("handoff") }),
  };
  // an idea's slides, each picture told once its own slide is read
  // (picture-told-after-its-own-slide): the idea's clip in pieces, cut before
  // the slide after each picture. Timings with no clean break at one of them
  // leave the clip whole, its pictures after it.
  const readIdea = (k: ScriptIdea, step: string): NarrationPart[] => {
    const [whole] = clip(`_idea/${k.id}`, { at: "idea" });
    const shows = picturesOn(step, "idea").flatMap((p) => {
      const parts = tell([p]);
      return parts.length ? [{ card: p.card, parts }] : [];
    });
    const after = shows.flatMap((s) => s.parts);
    if (whole?.kind !== "clip") return after;
    const end = (k.body?.length ?? 0) - 1;
    const between = shows.filter((s) => s.card !== undefined && s.card < end);
    const cuts =
      between.length && whole.words
        ? slideCuts(whole.text, whole.words, k.body!)
        : [];
    if (!between.length || between.some((s) => !cuts[s.card! + 1]))
      return [whole, ...after];
    const out: NarrationPart[] = [];
    let start: number | undefined;
    let card = 0;
    for (const s of between) {
      const cut = cuts[s.card! + 1]!;
      out.push(
        {
          ...whole,
          ...(start !== undefined && { start }),
          end: cut,
          cards: [card, s.card!],
        },
        ...s.parts,
      );
      start = cut;
      card = s.card! + 1;
    }
    return [
      ...out,
      { ...whole, start, cards: [card, end] },
      ...shows.filter((s) => !between.includes(s)).flatMap((s) => s.parts),
    ];
  };
  ideas.forEach((k, i) => {
    const step = `read-${i + 1}`;
    script[step] = [
      ...readIdea(k, step),
      ...leadInto(step),
      // a picture on a card no reading reads (a quote card)
      ...tell(picturesOn(step, "other")),
      // the Explorer's recap of the whole stop, once every idea is read
      ...(i === ideas.length - 1
        ? say("explorerrecap", { mode: "explorer" })
        : []),
    ];
    // the Scholar's opening at the first checkpoint, then the questions
    // wait for answers
    // a checkpoint the stop's own opening doesn't open, for either mode:
    // the path's line for it
    const opening = i === 0 ? say("quizintro", { mode: "scholar" }) : [];
    script[`check-${i + 1}`] = [
      // the offer, where the reader has chosen no mode yet: the path's
      // first stop only, then the narrator waits for the choice
      ...(i === 0 ? say("modeoffer", { unchosen: true }) : []),
      ...(opening.length ? opening : clip("_path/check", { mode: "scholar" })),
      ...clip("_path/check-explorer", { mode: "explorer" }),
    ];
    // Go further is its own step after the quiz, open to every reader: the
    // invitation into it, and a stop for the reader (go-further-for-everyone)
    if (k.further) {
      // where it is read aloud (go-further-narrated), its own invitation,
      // then after Play every section as shown: More to know, the passage,
      // Evidence, each led into, and the hand-off on. An aside: with the
      // asides off the invitation says to read it yourself, and nothing is
      // read.
      const key = `_further/${k.id}`;
      // read aloud only where today's invitation is voiced too, so with the
      // asides off the stop for Play never stands with nothing said before
      // it (go-further-narrated-review)
      const read = !!m[key] && !!m[`${key}/invite`];
      const invite = [
        ...clip(key, {
          at: "further",
          further: k.id,
          ...(read && { noAsides: true as const }),
        }),
        ...(read
          ? clip(`${key}/invite`, { at: "further", further: k.id, aside: true })
          : []),
      ];
      const blocks = (kind: string) => {
        const out: NarrationPart[] = [];
        for (let n = 1; m[`${key}/${kind}-${n}`]; n++)
          out.push(
            ...clip(`${key}/${kind}-${n}`, { at: `further:${kind}-${n}` }),
          );
        return out;
      };
      // only the passages the sheet lays open (not where they open in
      // Read it in Scripture), as the narrator reads only what is shown
      const passage =
        k.furtherShowsPassages === false
          ? []
          : (k.whereToRead ?? []).flatMap(passageReadings);
      const section = (lead: string, parts: NarrationPart[]) =>
        parts.length ? [...clip(`${key}/${lead}`), ...parts] : [];
      // each picture told where the sheet shows it, after More to know and
      // after the passage (go-further-pictures-narrated)
      const step = `further-${i + 1}`;
      const reading = read
        ? [
            ...section("more", blocks("deeper")),
            ...tell(picturesOn(step, "deeper")),
            ...section("passage", passage),
            ...tell(picturesOn(step, "passage")),
            ...section("evidence", blocks("claim")),
            ...clip(`${key}/handoff`),
          ].map(asideOf)
        : [];
      script[`further-${i + 1}`] = [
        ...invite,
        ...(invite.length
          ? [{ kind: "pause" as const, ms: 0, wait: true as const }]
          : []),
        ...reading,
      ];
    }
  });
  // the spotlight's picture: any the stop's slides haven't told already
  script.spotlight.push(
    ...Object.keys(art)
      .filter((src) => !told.has(src))
      .flatMap((src) => tell([{ step: "spotlight", src }]).map(asideOf)),
  );
  for (const step of Object.keys(script)) script[step] = breathe(script[step]);
  return script;
}

/**
 * A Go further's passage as the chapter readers read it (go-further-narrated):
 * one reading a chapter, since a reading is one chapter's file, all on the
 * passage's quote (`verse:<ref>`). A verse number the passage has already
 * read in an earlier chapter is read but not lit: the quote marks its verses
 * by number alone, so it would light the earlier one too.
 */
export function passageReadings(ref: string): NarrationPart[] {
  const chapters: Array<{ book: string; chapter: number; verses: number[] }> =
    [];
  for (const v of parseRef(ref) ? expandRef(ref) : []) {
    const last = chapters.at(-1);
    if (last?.book === v.book && last.chapter === v.chapter)
      last.verses.push(v.verse);
    else chapters.push({ book: v.book, chapter: v.chapter, verses: [v.verse] });
  }
  return chapters.flatMap((c, run): NarrationPart[] => {
    const sub = `${c.book} ${c.chapter}:${c.verses[0]}-${c.verses.at(-1)}`;
    const heard = quoteListen(sub, "BSB");
    if (!heard) return [];
    const times = verseTimes(sub);
    return [
      {
        kind: "verses",
        src: heard.src,
        start: heard.start,
        end: heard.end,
        ...(heard.gainDb && { gainDb: heard.gainDb }),
        ref: sub,
        at: `verse:${ref}`,
        // Gen 8:1 is lit in Genesis 8, not on Gen 7:1 above it
        ...(chapters.length > 1 && { run }),
        ...(times && { times }),
      },
    ];
  });
}

/** A stop's idea, as the script places readings by it. */
export type ScriptIdea = {
  id: string;
  /** Its paragraphs, a slide each, as the page shows them. */
  body?: string[];
  verses?: string[];
  whereToRead?: string[];
  /** The scripture its quote cards show. */
  quotes?: string[];
  /** It has a Go further (hasFurther). */
  further?: boolean;
  /** False where Go further shows only links to its passages (they open
   * in Read it in Scripture, readsInScripture): none is read aloud there. */
  furtherShowsPassages?: false;
};

/** The scripture an idea's deck shows: its own verses, else its quote cards. */
export const deckRefs = (k: ScriptIdea) =>
  k.verses?.length ? k.verses : (k.quotes ?? []);

/**
 * The step each lead-in is read on, by its ref: the place's verse on See it,
 * else the idea whose deck shows its verses (`read-n`), else the one whose
 * passage holds it, else Where we are. A ref that doesn't parse is left out.
 */
export function placeLeadIns(
  leadIns: string[],
  ideas: ScriptIdea[],
  seeRef?: string,
) {
  const placed = new Map<string, string>();
  for (const ref of leadIns) {
    const r = parseRef(ref)?.ranges[0];
    if (!r) continue;
    if (seeRef && ref === seeRef) {
      placed.set(ref, "see-it");
      continue;
    }
    const i = ideas.findIndex((k) =>
      ranges(deckRefs(k)).some((x) => overlaps(r, x)),
    );
    const j =
      i >= 0
        ? i
        : ideas.findIndex((k) =>
            ranges(k.whereToRead).some((v) => within(r, v)),
          );
    placed.set(ref, j >= 0 ? `read-${j + 1}` : "where");
  }
  return placed;
}

/**
 * Which of a stop's readings no lead-in reads (narration-pipeline-checks):
 * the See it verse and each idea's quote cards against the narration file's
 * lead-in refs. A narrated deck shows no paired verse (readAlongCards), but
 * a quote card no reading touches stays, and the narrator passes it in
 * silence (`unread`). A lead-in whose ref doesn't parse is never played
 * (`unplaced`). A lead-in on Where we are reads a passage of its own.
 */
export function leadInGaps(
  leadIns: string[],
  ideas: ScriptIdea[],
  seeRef?: string,
) {
  // each step hears only the lead-ins placed on it (a See it verse read
  // there leaves an idea's card of the same verse silent)
  const placed = placeLeadIns(leadIns, ideas, seeRef);
  const on = (step: string) =>
    leadIns.flatMap((ref) =>
      placed.get(ref) === step ? (parseRef(ref)?.ranges[0] ?? []) : [],
    );
  const silent = (ref: string, step: string) =>
    !ranges([ref]).some((x) => on(step).some((l) => overlaps(l, x)));
  const unread = [
    ...(seeRef && silent(seeRef, "see-it") ? [seeRef] : []),
    ...ideas.flatMap((k, i) =>
      k.verses?.length
        ? []
        : (k.quotes ?? []).filter((ref) => silent(ref, `read-${i + 1}`)),
    ),
  ].filter((ref, i, all) => all.indexOf(ref) === i);
  const unplaced = leadIns.filter((ref) => !parseRef(ref)?.ranges[0]);
  return { unread, unplaced };
}

/**
 * Which of a path's lines leads into an aside of this kind at the stop in
 * this place (path-narration-aside-leadins): the wordings the narration file
 * holds now (`list`), as voiced, taken in turn. A wording it no longer holds
 * is not played, though its clip stays in the manifest; one alone would be
 * said at every stop, so none until two different ones are voiced. (Like
 * every clip, a wording plays its last voiced take until narrate.mjs voices
 * its new words.)
 */
export function asideWording(
  kind: string,
  list: unknown,
  /** A key's words as voiced, or undefined while it isn't. */
  voiced: (key: string) => string | undefined,
  place: number,
) {
  // two takes that say the same are one wording
  const said = new Set<string>();
  const keys = (Array.isArray(list) ? list : [])
    .map((_, i) => `_path/aside-${kind}-${i + 1}`)
    .filter((k) => {
      const words = voiced(k)
        ?.toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
      if (!words || said.has(words)) return false;
      said.add(words);
      return true;
    });
  return keys.length > 1 ? keys[Math.max(0, place) % keys.length] : undefined;
}

/** A path's stops in order, road then side, as its file lists them. */
function pathStopIds(path: string) {
  const p = readJson<{
    sessions?: Array<{ id: string }>;
    sideStops?: Array<{ id: string }>;
  }>(`content/paths/${path}.json`);
  return [...(p?.sessions ?? []), ...(p?.sideStops ?? [])].map((s) => s.id);
}

/** Clips whose words the stop's page shows as they are said: the idea, the
 * opening paragraph, the bridges, the world around the story, the question
 * and the path's lesson. */
const SHOWN = new Set([
  "recap",
  "bridge-before",
  "world",
  "bridge-after",
  "reflect",
  "lesson",
  "see-it",
]);

/**
 * Whether a clip (its manifest key, `<stop>/<part>` or `_path/…`, `_idea/…`)
 * is the narrator's frame, said with nothing on the slide to read along:
 * the welcome, the arc's opening, the picture, each lead-in, the Explorer's
 * recap, the quiz's opening, a checkpoint's and Review's line, the
 * spotlight, an arc's close, the award and the hand-off.
 */
export function isCaption(key: string) {
  const [owner, part = "", block = ""] = key.split("/");
  // a Go further's paragraphs and Evidence lines are read as shown
  // (go-further-narrated); its invitation, lead-ins and hand-off are frame
  if (owner === "_further") return !/^(deeper|claim)-\d+$/.test(block);
  return owner !== "_idea" && !SHOWN.has(part);
}

/** A path's stops, road and side alike, with the ideas each reads. */
type PathStops = {
  sessions: Array<{ id: string; ideas: string[] }>;
  sideStops?: Array<{ id: string; ideas: string[] }>;
};

/**
 * Whether a manifest voices a whole path (paths-narrated-mark): every stop's
 * Reflect and every idea it reads. Partly voiced paths don't count.
 */
export function voicesPath(manifest: Manifest | null, path: PathStops) {
  if (!manifest) return false;
  const stops = [...path.sessions, ...(path.sideStops ?? [])];
  return (
    stops.length > 0 &&
    stops.every(
      (s) =>
        `${s.id}/reflect` in manifest &&
        s.ideas.every((id) => `_idea/${id}` in manifest),
    )
  );
}

/** Whether every stop of a path is read aloud (the Paths page's mark). */
export function pathNarrated(path: PathStops & { id: string }) {
  return voicesPath(
    readJson<Manifest>(`data/audio/narration/${path.id}.json`),
    path,
  );
}

/**
 * The readings a step's deck shows, in the order they are read
 * (path-slides-follow-narration): each lead-in's verses, one card each.
 */
export function stepReadings(parts: NarrationPart[] | undefined) {
  const refs: string[] = [];
  for (const p of parts ?? [])
    if (p.kind !== "pause" && /^(verse|lead):/.test(p.at ?? "")) {
      // a voiced lead-in keeps its slide even where its verses can't play
      const ref = p.at!.replace(/^(verse|lead):/, "");
      if (!refs.includes(ref)) refs.push(ref);
    }
  return refs;
}

/**
 * Each reading's lead-in in a step, as said, by its ref: printed on the
 * reading's slide (path-slides-follow-narration, mock B).
 */
export function stepLeads(parts: NarrationPart[] | undefined) {
  const leads: Record<string, string> = {};
  for (const p of parts ?? [])
    if (p.kind === "clip" && p.at?.startsWith("lead:"))
      leads[p.at.slice("lead:".length)] ??= p.text;
  return leads;
}

/**
 * Each verse's window in the chapter's reading, for a one-chapter ref, all
 * on the reading's own card.
 */
export function verseTimes(ref: string) {
  const r = parseRef(ref)?.ranges[0];
  if (!r || r.start.chapter !== r.end.chapter) return undefined;
  return chapterAudio(r.start.book, r.start.chapter, "BSB")
    ?.verses.filter((v) => v.v >= r.start.verse && v.v <= r.end.verse)
    .map(({ v, start, end, words }) => ({
      v,
      start,
      end,
      ...(words.length && { words }),
    }));
}
