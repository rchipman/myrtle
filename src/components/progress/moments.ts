/**
 * What the quiet celebrations say, and why a milestone review opened. Pure, so
 * the wording and the order are tested (moments.test.ts). Tone: warm and short,
 * glad the reader is learning (docs/STYLE_GUIDE.md, "Feedback tone").
 */
import { testamentTestName } from "@/lib/progress/testament-test";
import {
  CHOICE_NOTE_KEY,
  pendingCelebrations,
  SAVING_NOTE_KEY,
  type CelebrationSource,
  type CatalogDive,
} from "@/lib/progress/rules";
import { weavingKey } from "@/lib/progress/weaving";
import type { BookmarkTier } from "@/lib/progress/chapters";
import type { Award } from "@/lib/content/schema";
import { BOOKS, bookSlug } from "@/lib/bible/books";

export type Moment = {
  keys: string[];
  overline: string;
  title: string;
  text: string;
  portrait?: string;
  /**
   * Drawn as the book's stamp, or its red wax seal for a tested book (a book
   * of the Bible, or one arc of it, read), not a portrait.
   */
  bookmark?: { book: string; label: string; tier?: BookmarkTier | null };
  /** Drawn as an icon in place of a portrait. */
  icon?: "device";
  /** The one-time Explorer-or-Scholar and name question, drawn as a form. */
  choice?: true;
  /** "Well done, Rob." before the text, when the reader gave a name. */
  greeting?: string;
  placeholder: string;
  /** Where the link goes, and what it says ("See your journey" if not given). */
  href: string;
  linkLabel?: string;
};

type StationInfo = {
  id: string;
  order: number;
  place: string;
  headline: string;
  traveler: string;
  portrait?: string;
};

export type MomentData = {
  stations: StationInfo[];
  awards: Array<{
    id: string;
    title: string;
    summary: string;
    kind?: string;
    art?: { src: string; focus: number };
    /** What earns it: a book's or an arc's, drawn as its stamp or seal. */
    rule?: Award["rule"];
    /** A progressive badge's series, and what the tier means. */
    series?: string;
    meaning?: string[];
  }>;
  catalog: {
    books: Array<{ id: string; title: string }>;
    dives?: Array<Pick<CatalogDive, "id" | "sittings">>;
  };
  cardTitles?: Record<string, string>;
};

const TENS = [
  "",
  "Ten",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

/** "Ten", "Twenty", … for round tens under 100; digits otherwise. */
export function countWord(n: number): string {
  return n > 0 && n < 100 && n % 10 === 0 ? TENS[n / 10] : String(n);
}

/**
 * The seen key of a card's toast. Where the card's own celebration plays (a
 * Path stop's Check) it is marked seen as that begins, so one earned card
 * gets one celebration, not a toast as well.
 */
export const cardMomentKey = (idea: string) => `card:${idea}`;

/**
 * The idea whose deck this page is, when the reader holds its card. The deck
 * ends on a page that shows the card and offers its questions, so no toast
 * comes up there (it would cover those buttons on a phone); it waits for the
 * next page. The card's own toast is marked seen once that page shows it, so
 * only a reader who leaves before then gets it.
 */
export function heldDeck(
  pathname: string,
  cards: { idea: string }[],
): string | undefined {
  const idea = /^\/read\/[^/]+\/open\/([^/]+)/.exec(pathname)?.[1];
  return cards.find((c) => c.idea === idea)?.idea;
}

/** Why a milestone review opened: "You've reached Ur", "Ten cards collected", "Every card in Ruth". */
export function milestoneReason(
  m: { kind: string; of: string },
  data: Pick<MomentData, "stations" | "catalog">,
): string {
  if (m.kind === "station") {
    const s = data.stations.find((x) => x.id === m.of);
    return `You've reached ${s?.place ?? "a new level"}`;
  }
  if (m.kind === "cards") return `${countWord(Number(m.of))} cards collected`;
  const b = data.catalog.books.find((x) => x.id === m.of);
  if (m.kind === "test") return `You passed the ${b?.title ?? "book"} test`;
  return `Every card in ${b?.title ?? "this book"}`;
}

/** Splits "station:ur" into its kind and subject. */
export function parseMilestoneId(id: string): { kind: string; of: string } {
  const i = id.indexOf(":");
  return { kind: id.slice(0, i), of: id.slice(i + 1) };
}

/**
 * The station the road opened to when a station's review was passed, if the
 * reader has moved past it since: passing Ur's review opens the road to the
 * station after Ur.
 */
export function openedBy(
  milestone: string,
  stationIndex: number | null,
  stations: StationInfo[],
): StationInfo | null {
  const m = parseMilestoneId(milestone);
  if (m.kind !== "station" || stationIndex === null) return null;
  const at = stations.findIndex((s) => s.id === m.of);
  if (at < 0 || stationIndex <= at) return null;
  return stations[at + 1] ?? null;
}

/**
 * How saving works, said once after the first card or Path step. There are no
 * accounts: progress lives in this browser. `saved` is false when the browser
 * won't let Myrtle store anything (private mode, blocked storage).
 */
export function savingMoment(saved: boolean): Moment {
  return {
    keys: [SAVING_NOTE_KEY],
    overline: "Your progress",
    title: saved ? "Saved in this browser" : "Not saved after you leave",
    text: saved
      ? "No account needed. Clearing your browsing data can erase it, and some browsers clear sites after a while away, so keep a copy."
      : "This browser isn't letting Myrtle save. Download your progress file to keep it.",
    icon: "device",
    placeholder: "Your progress",
    href: "/journey/settings",
    linkLabel: "Download a copy",
  };
}

/**
 * Asked once, after the first award is celebrated: Explorer or Scholar, and
 * what to call the reader. The card draws the choices (celebration.tsx).
 */
export function choiceMoment(): Moment {
  return {
    keys: [CHOICE_NOTE_KEY],
    overline: "Your first award",
    title: "How would you like to go on?",
    text: "Explorer: read and listen freely, and answer questions when you like. Scholar: answer a chapter's questions to pass it. You can switch any time in the My Journey menu.",
    choice: true,
    placeholder: "Your way",
    href: "/journey",
  };
}

/**
 * The next celebration to show, or null. Order: a passed review, then the
 * furthest new station, then new cards (several at once are one note, never a
 * burst), then the one-time note on saving, then awards, then (once the first
 * award has been seen) the one-time choice. `name` greets the reader on awards.
 */
export function nextMoment(
  summary: CelebrationSource,
  seen: Record<string, number>,
  data: MomentData,
  { saved = true, name = null }: { saved?: boolean; name?: string | null } = {},
): Moment | null {
  const pending = pendingCelebrations(summary, data.stations, seen);
  const stationIndex = summary.station?.index ?? null;

  if (pending.milestones.length > 0) {
    const id = pending.milestones[0];
    const opened = openedBy(id, stationIndex, data.stations);
    const m = parseMilestoneId(id);
    const test = testamentTestName(id);
    if (test)
      return {
        keys: [`milestone:${id}`],
        overline: "Test passed",
        title: `The ${test}`,
        text: "It counts toward your Scholar award.",
        placeholder: test,
        href: "/journey/awards",
      };
    const subject =
      m.kind === "cards"
        ? `${countWord(Number(m.of))} cards`
        : m.kind === "book"
          ? (data.catalog.books.find((b) => b.id === m.of)?.title ?? "A book")
          : (data.stations.find((s) => s.id === m.of)?.place ?? "A level");
    return {
      keys: [`milestone:${id}`],
      overline: "Review complete",
      title: opened ? `The road to ${opened.place} is open` : subject,
      text: opened
        ? "Your cards held, and the journey goes on."
        : "Your cards are stronger for it.",
      placeholder: opened?.place ?? subject,
      href: "/journey",
    };
  }

  if (pending.stations.length > 0) {
    const id = pending.stations[pending.stations.length - 1];
    const s = data.stations.find((x) => x.id === id)!;
    return {
      keys: pending.stations.map((x) => `station:${x}`),
      overline: `Level ${s.order} reached`,
      title: s.place,
      text: `${s.headline}. You travel on as a ${s.traveler}.`,
      portrait: s.portrait,
      placeholder: s.place,
      href: "/journey",
    };
  }

  if (pending.cards.length > 0) {
    const n = pending.cards.length;
    const latest = pending.cards[n - 1];
    const title = data.cardTitles?.[latest] ?? "A new card";
    return {
      keys: pending.cards.map(cardMomentKey),
      overline: n === 1 ? "Card collected" : "Cards collected",
      title: n === 1 ? title : `${n} new cards`,
      text:
        n === 1
          ? "It's on your shelf in My Journey."
          : `The latest is ${title}. They're on your shelf in My Journey.`,
      placeholder: title,
      href: "/journey/cards",
    };
  }

  if (pending.saving) return savingMoment(saved);

  // a weaving's own celebration tells of its award, so the toast waits until
  // that has played (dive-weaving-moment)
  const awards = pending.awards
    .map((id) => data.awards.find((x) => x.id === id)!)
    .filter((a) => !weavingDue(a, data, seen));
  if (awards.length > 0) {
    const a = awards[0];
    const greeting = name ? `Well done, ${name}.` : undefined;
    // a progressive badge's tier: its level, and what it means
    const tiers = a.series
      ? data.awards.filter((x) => x.series === a.series)
      : [];
    if (tiers.length > 0)
      return {
        keys: [`award:${a.id}`],
        overline: `Badge, level ${tiers.indexOf(a) + 1} of ${tiers.length}`,
        title: a.title,
        text: a.meaning?.[0] ?? a.summary,
        greeting,
        placeholder: a.title,
        href: "/journey/awards",
      };
    const look =
      a.kind === "bookmark" ? bookmarkLook(a.rule, summary) : undefined;
    return {
      keys: [`award:${a.id}`],
      overline: look ? (look.tier ? "New seal" : "New stamp") : "New award",
      bookmark: look,
      title: a.title,
      text: a.summary,
      greeting,
      placeholder: a.title,
      href:
        a.kind === "bookmark" || a.kind === "book"
          ? "/journey/books"
          : "/journey/awards",
    };
  }

  if (pending.choice) return choiceMoment();
  return null;
}

/** An award for a dive whose weaving has still to come off its loom before the reader. */
function weavingDue(
  { rule }: MomentData["awards"][number],
  { catalog }: MomentData,
  seen: Record<string, number>,
): boolean {
  if (rule?.type !== "deep-dive-complete") return false;
  const dive = catalog.dives?.find((d) => d.id === rule.dive);
  return !!dive?.sittings && !(weavingKey(dive.id) in seen);
}

/** What a book's (or an arc's) award looks like in the celebration. */
function bookmarkLook(
  rule: Award["rule"] | undefined,
  summary: CelebrationSource,
): Moment["bookmark"] {
  if (rule?.type !== "bible-book" && rule?.type !== "bible-arc")
    return undefined;
  const name = BOOKS.find((b) => bookSlug(b) === rule.book)?.name ?? rule.book;
  return rule.type === "bible-arc"
    ? { book: `${name} ${rule.from}`, label: `${rule.from}–${rule.to}` }
    : {
        book: name,
        label: name,
        tier: summary.facts?.bookTests?.get(rule.book)?.tier,
      };
}
