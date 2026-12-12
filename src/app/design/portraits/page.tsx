import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import {
  allPortraits,
  getPortrait,
  namePortrait,
  speakerPortrait,
} from "@/lib/art";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOK_BY_OSIS, BOOKS } from "@/lib/bible/books";
import { nameEntry, nameLinks } from "@/lib/bible/names";
import { isVisible } from "@/lib/content/load";
import { getContent } from "@/lib/content/site-content";
import { nameOfPortrait } from "@/lib/generated-art";
import { glossaryKey } from "@/lib/glossary";
import { GOD_LABEL } from "@/lib/speech-tags";
import {
  PortraitBoard,
  type CastMember,
  type Ref,
  type StandInOption,
  STAND_IN_GROUPS,
} from "./board";

const NATIONS =
  /^placeholder-(egyptian|babylonian|roman|greek|king-foreign|champion-foreign|idol)/;
const FIRST_CENTURY =
  /first-century|^placeholder-(jesus|fisherman|disciple|pharisee|tax-collector|beggar|soldier-roman|woman-wealthy|sanhedrin)/;
const GROUP = /^placeholder-(group-|crowd|shepherds|elders$|sanhedrin)/;
const FIGURE =
  /^placeholder-(angel|adversary|unclean-spirit|heavenly-creature|voice|serpent|donkey|wisdom|city-woman|idol)/;

/** Which dropdown group a portrait sits in: its era, one person or a group. */
function standInGroup(id: string): (typeof STAND_IN_GROUPS)[number] {
  if (!id.startsWith("placeholder-")) return "Own sketches (one named person)";
  if (FIGURE.test(id)) return "Angels, spirits and other figures";
  const group = GROUP.test(id);
  if (
    /^placeholder-group-(egyptian|mesopotamian|canaanite|sea-peoples|greco-roman|desert)/.test(
      id,
    )
  )
    return "Other nations: groups";
  if (FIRST_CENTURY.test(id))
    return group ? "First century: groups" : "First century: one person";
  if (NATIONS.test(id)) return "Other nations: one person";
  if (/patriarchs/.test(id)) return "Patriarchs (Genesis): one person";
  if (/^placeholder-(man|woman|boy|girl)(-b)?$/.test(id))
    return "Any era: one person";
  return group
    ? "Israel, Exodus to exile: groups"
    : "Israel, Exodus to exile: one person";
}

export const metadata: Metadata = {
  title: "Portraits · Design system",
  robots: { index: false },
};

/**
 * The portrait picker (Rob, 2026-12-11: "build a portrait picker as well -
 * so i can at least highlight when things seem wrong"). Every person in the
 * cast with the portrait they wear, with the AI sketches on and off side by
 * side, sorted by my confidence that the portrait fits the name and the
 * person's part in the Bible (data/art/portrait-ratings.json). Picks, flags
 * and notes stay on this device and go back as JSON, as on /design/eyebrows
 * and /design/sound-beds. Dev only: nothing here changes a portrait.
 *
 * Second section (Rob, 2026-12-12: "Add them", the speakers without a person
 * page, "include the book/chapter/verse where used"): every speaker the
 * tagged speech names only by a label ("the shepherds", "the elders", "the
 * crowd") or by a name-index entry no page of ours links to, with the
 * stand-in the reader shows for them worked out the reader's way
 * (src/lib/content/bible-chapter.ts), rated in data/art/speaker-ratings.json.
 * Every card lists the verses where that speaker speaks.
 */

type Rating = {
  wears: string | null;
  confidence: number;
  why: string;
  suggest?: string;
  suggestConfidence?: number;
  suggestWhy?: string;
  needsNew?: string;
};
type RatingsFile = { rated: string; ratings: Record<string, Rating> };

function ratings(file: string): RatingsFile {
  return JSON.parse(
    readFileSync(join(process.cwd(), "data/art", file), "utf8"),
  ) as RatingsFile;
}

/** God's mark (the hand from the cloud) stands in for God and the Holy Spirit. */
const GOD_MARK = "god-mark";

type Quote = {
  from: [number, number];
  text: string;
  who?: string;
  label?: string;
};
type SpeechFile = { chapter: number; quotes: Quote[] };
type RawRef = { osis: string; chapter: number; verse: number };
type Spoken = {
  key: string;
  name: string;
  summary: string;
  label: boolean;
  wears: string | null;
  refs: RawRef[];
  words: number;
};

/** Words in one tagged quote, for the "words spoken" count and sort. */
const wordCount = (text: string) =>
  text.match(/[\p{L}\p{N}’']+/gu)?.length ?? 0;

const ORDER = new Map(BOOKS.map((b, i) => [b.osis, i]));

/** Where a speaker speaks, in Bible order, one entry per verse. */
function verses(raw: RawRef[]): Ref[] {
  const seen = new Set<string>();
  return raw
    .filter((r) => {
      const k = `${r.osis}.${r.chapter}.${r.verse}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort(
      (a, b) =>
        (ORDER.get(a.osis) ?? 99) - (ORDER.get(b.osis) ?? 99) ||
        a.chapter - b.chapter ||
        a.verse - b.verse,
    )
    .map((r) => ({
      label: `${BOOK_BY_OSIS.get(r.osis)?.name ?? r.osis} ${r.chapter}:${r.verse}`,
      href: `${bibleHref(r.osis, r.chapter)}#bsb-v${r.verse}`,
    }));
}

/**
 * Every tagged quote, sorted by who speaks: lines of people with a page of
 * ours (keyed by entity id), and the speakers without one, grouped the way
 * the reader pictures them (a label with the stand-in it gets in that book,
 * or a name-index entry with its seeded stand-in). God is left out.
 */
function speech() {
  const content = getContent();
  const osisOf = new Map(content.books.map((b) => [b.id, b.osis]));
  const links = nameLinks();
  const linked = new Map<string, string>();
  for (const e of content.entities)
    if (
      isVisible(e) &&
      (e.kind === "person" || e.kind === "place") &&
      links[e.id]
    )
      linked.set(links[e.id], e.id);

  const castRefs = new Map<string, RawRef[]>();
  const castWords = new Map<string, number>();
  const spoken = new Map<string, Spoken>();
  const dir = join(process.cwd(), "content/speech");
  for (const book of readdirSync(dir)) {
    const osis = osisOf.get(book);
    if (!osis) continue;
    for (const f of readdirSync(join(dir, book))) {
      if (!f.endsWith(".json")) continue;
      const file = JSON.parse(
        readFileSync(join(dir, book, f), "utf8"),
      ) as SpeechFile;
      for (const q of file.quotes) {
        const ref = { osis, chapter: file.chapter, verse: q.from[0] };
        if (q.who) {
          if (q.who === "lord") continue;
          const ours = linked.get(q.who);
          if (ours) {
            castRefs.set(ours, [...(castRefs.get(ours) ?? []), ref]);
            castWords.set(ours, (castWords.get(ours) ?? 0) + wordCount(q.text));
            continue;
          }
          const e = nameEntry(q.who);
          if (!e) continue;
          const key = `name:${e.id}`;
          const s = spoken.get(key) ?? {
            key,
            name: e.name,
            summary: [e.brief ?? e.about, e.tribe].filter(Boolean).join(" · "),
            label: false,
            wears: namePortrait(e) ?? null,
            refs: [],
            words: 0,
          };
          s.refs.push(ref);
          s.words += wordCount(q.text);
          spoken.set(key, s);
        } else if (q.label) {
          const wears = GOD_LABEL.test(q.label)
            ? GOD_MARK
            : (speakerPortrait(q.label, osis) ?? null);
          const key = `label:${q.label}|${wears ?? "none"}`;
          const s = spoken.get(key) ?? {
            key,
            name: q.label,
            summary: "Named only by this label in the tagged speech.",
            label: true,
            wears,
            refs: [],
            words: 0,
          };
          s.refs.push(ref);
          s.words += wordCount(q.text);
          spoken.set(key, s);
        }
      }
    }
  }
  return { castRefs, castWords, spoken: [...spoken.values()] };
}

function load() {
  const { rated, ratings: byId } = ratings("portrait-ratings.json");
  const { rated: speakersRated, ratings: bySpeaker } = ratings(
    "speaker-ratings.json",
  );
  const { castRefs, castWords, spoken } = speech();
  const people = getContent().entities.filter((e) => e.kind === "person");
  const worn = new Map<string, number>();
  const wears = (portrait: string | undefined) =>
    portrait ? getPortrait(portrait)?.id : undefined;
  for (const e of people) {
    const id = wears(e.portrait);
    if (id) worn.set(id, (worn.get(id) ?? 0) + 1);
  }
  const named = new Map<string, string>();
  const nameOf = (id: string) => {
    let n = named.get(id);
    if (n === undefined) {
      const p = getPortrait(id);
      n = p
        ? nameOfPortrait(p)
        : id === GOD_MARK
          ? "God’s mark (the hand from the cloud)"
          : id;
      named.set(id, n);
    }
    return n;
  };

  const cast: CastMember[] = people.map((e) => {
    const id = wears(e.portrait);
    const asset = id ? getPortrait(id) : undefined;
    const r = byId[e.id];
    const stale = Boolean(r && id && r.wears !== id);
    const refs = verses(castRefs.get(e.id) ?? []);
    return {
      section: "cast",
      id: e.id,
      name: e.name,
      summary: e.summary,
      href: `/glossary/${glossaryKey(e.kind, e.id)}`,
      portrait: id ?? null,
      wears: id ? nameOf(id) : "No portrait",
      own: Boolean(asset && (!asset.placeholder || id?.startsWith("sketch-"))),
      sharedBy: id ? (worn.get(id) ?? 1) : 0,
      confidence: r && !stale ? r.confidence : null,
      why: r ? r.why : "Not rated yet.",
      stale,
      suggest: r?.suggest ?? null,
      suggestName: r?.suggest ? nameOf(r.suggest) : null,
      suggestConfidence: r?.suggestConfidence ?? null,
      suggestWhy: r?.suggestWhy ?? null,
      needsNew: r?.needsNew ?? null,
      lines: castRefs.get(e.id)?.length ?? 0,
      words: castWords.get(e.id) ?? 0,
      refs,
    };
  });

  const speakers: CastMember[] = spoken.map((s) => {
    const r = bySpeaker[s.key];
    const stale = Boolean(r && (r.wears ?? null) !== s.wears);
    return {
      section: "speaker",
      id: s.key,
      name: s.name,
      summary: s.summary,
      href: null,
      portrait: s.wears,
      wears: s.wears ? nameOf(s.wears) : "No portrait",
      own: false,
      sharedBy: 0,
      confidence: r && !stale ? r.confidence : null,
      why: r ? r.why : "Not rated yet.",
      stale,
      suggest: r?.suggest ?? null,
      suggestName: r?.suggest ? nameOf(r.suggest) : null,
      suggestConfidence: r?.suggestConfidence ?? null,
      suggestWhy: r?.suggestWhy ?? null,
      needsNew: r?.needsNew ?? null,
      lines: s.refs.length,
      words: s.words,
      refs: verses(s.refs),
      label: s.label,
    };
  });

  const standIns: StandInOption[] = allPortraits()
    .filter((p) => p.entity.startsWith("person:"))
    .map((p) => ({ id: p.id, name: nameOf(p.id), group: standInGroup(p.id) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { cast, speakers, standIns, rated, speakersRated };
}

export default function PortraitsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const { cast, speakers, standIns, rated, speakersRated } = load();
  const low = cast.filter((c) => c.confidence !== null && c.confidence < 60);
  return (
    <main className="mx-auto max-w-[96rem] px-5 pt-10 pb-56 sm:px-8">
      <header className="mb-10 flex flex-wrap items-start justify-between gap-6 border-b border-rule pb-8">
        <div>
          <Link
            href="/design"
            className="font-ui text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            ← Design system
          </Link>
          <h1 className="mt-4 font-reading text-4xl font-medium">
            Portraits: flag what looks wrong
          </h1>
          <p className="mt-2 max-w-3xl font-ui text-sm text-ink-muted">
            Development only. Every person in the cast ({cast.length}) with the
            portrait they wear, the AI sketch on the left and what a reader with
            AI sketches off sees on the right. The number is my confidence that
            the portrait fits the name and the person’s part in the Bible (rated{" "}
            {rated}, {low.length} below 60). Every person also has my pick, with
            how sure I am of it, and the list runs from my least sure pick to my
            surest. The stand-ins in “Something else” are grouped by era and by
            one person or a group. Where nothing we have fits, the card says
            what new sketch would, and the “Needs a new sketch” filter shows
            just those. Tick “Looks wrong” where it does, pick AI on or AI off
            for the person, or pick “Something else” and choose another
            stand-in. Your changes stay on this device. When you are done, copy
            or download the JSON from the box at the bottom right and hand it
            back. Nothing here changes a portrait until the JSON is applied.
          </p>
          <p className="mt-2 max-w-3xl font-ui text-sm text-ink-muted">
            The second tab holds the {speakers.length} speakers without a person
            page: those the tagged speech names only by a label (the shepherds,
            the elders, the crowd) and the named speakers no page of ours links
            to, each with the stand-in the reader shows for them (rated{" "}
            {speakersRated}). Every card, in both tabs, lists the verses where
            that speaker speaks. God and the Holy Spirit show God’s mark, the
            hand from the cloud, never a figure; where God speaks under an index
            id the reader shows the mark too, and those lines are not listed
            here.
          </p>
        </div>
        <ThemeToggle />
      </header>
      <PortraitBoard cast={cast} speakers={speakers} standIns={standIns} />
    </main>
  );
}
