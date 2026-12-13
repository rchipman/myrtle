import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BookOpen, CalendarDays, Check, MapPin } from "lucide-react";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import { EYEBROW_USES, type EyebrowKind } from "./inventory";
import { ExportBar, PickRadio, RequestBox, type PickKind } from "./picker";

export const metadata: Metadata = {
  title: "Eyebrows · Design system",
  robots: { index: false },
};

/**
 * Mock: every small all-caps "eyebrow" in the app, grouped by what it does,
 * with the current treatment beside two or three alternatives in a realistic
 * setting. Dev only. Nothing here changes the live components; the pick
 * comes first.
 */

type Option = {
  id: string;
  name: string;
  note: string;
};

type Kind = {
  id: EyebrowKind;
  title: string;
  what: string;
  /** The option I would pick, and why. */
  recommend: string;
  why: string;
  options: Option[];
  sample: (opt: string) => ReactNode;
};

const CURRENT: Option = {
  id: "current",
  name: "Current",
  note: "All caps, letter-spaced, small, muted.",
};

/* ---------- shared bits for the samples ---------- */

const CARD =
  "rounded-xl border border-rule bg-surface-raised p-5 shadow-raised";
const OVERLINE = "type-ui-overline text-ink-muted";
const SMALL_CAPS =
  "font-reading [font-variant-caps:all-small-caps] tracking-[0.06em]";

/** The kicker / heading text in each option's treatment. */
function eyebrow(opt: string, text: string, current = OVERLINE) {
  switch (opt) {
    case "sentence":
      return (
        <p className="font-ui text-[0.8125rem] font-medium text-ink-muted">
          {text}
        </p>
      );
    case "italic":
      return (
        <p className="font-reading text-base text-ink-muted italic">{text}</p>
      );
    case "smallcaps":
      return (
        <p className={`${SMALL_CAPS} text-[0.9375rem] text-ink-muted`}>
          {text}
        </p>
      );
    default:
      return <p className={current}>{text}</p>;
  }
}

/* ---------- the kinds ---------- */

const KINDS: Kind[] = [
  {
    id: "section",
    recommend: "ui",
    why: "Most of these sit in dense panels and sheets, where a plain sentence-case heading in full ink is easiest to scan and reads as a heading rather than a tag.",
    title: "Section headings",
    what: "An h2, h3 or h4 that names a block of content: “Key events” in the Atlas panel, “In short” on a glossary entry, “Who” in Follow along, “Highlights” on an idea page, list group titles in sheets.",
    options: [
      CURRENT,
      {
        id: "ui",
        name: "A · Sentence case, UI face",
        note: "Geist 14px semibold in full ink. Reads as a heading, not a label.",
      },
      {
        id: "reading",
        name: "B · Small reading-face heading",
        note: "EB Garamond 18px medium. Matches the page titles, one step down.",
      },
      {
        id: "rule",
        name: "C · Small caps with a hairline",
        note: "Garamond small caps, a rule runs to the edge. Keeps the bookish caps without shouting.",
      },
    ],
    sample: (opt) => {
      const heading = (text: string) =>
        opt === "ui" ? (
          <h3 className="font-ui text-sm font-semibold text-ink">{text}</h3>
        ) : opt === "reading" ? (
          <h3 className="font-reading text-lg leading-tight font-medium text-ink">
            {text}
          </h3>
        ) : opt === "rule" ? (
          <h3
            className={`flex items-center gap-3 ${SMALL_CAPS} text-base text-ink-muted`}
          >
            <span>{text}</span>
            <span aria-hidden className="h-px flex-1 bg-rule" />
          </h3>
        ) : (
          <h3 className={OVERLINE}>{text}</h3>
        );
      return (
        <div className={CARD}>
          <p className="font-reading text-2xl leading-tight">Bethlehem</p>
          <p className="mt-1 font-ui text-sm text-ink-muted">
            A small town in the hills of Judah, south of Jerusalem.
          </p>
          <div className="mt-5">{heading("Key events")}</div>
          <ul className="mt-2 space-y-1.5 font-reading text-base">
            <li>Naomi and Ruth arrive at the barley harvest</li>
            <li>Samuel anoints David</li>
          </ul>
          <div className="mt-5">{heading("Read about it in")}</div>
          <p className="mt-2 font-reading text-base">Ruth 1–4 · 1 Samuel 16</p>
        </div>
      );
    },
  },
  {
    id: "kicker",
    recommend: "smallcaps",
    why: "Kickers sit right above Garamond titles; small caps keep the quiet rhythm of the caps you have now while matching the title’s face.",
    title: "Kickers above a title",
    what: "The line that sits right above a title and says where you are or what it is: “Ruth · Loyalty in a foreign land” on idea cards, “Deep dive · Person”, “Where you left off”, “Book test · Question 3 of 10”, “Stop 2 of 7 · The Judges”.",
    options: [
      CURRENT,
      {
        id: "sentence",
        name: "A · Sentence case, UI face",
        note: "Geist 13px medium, muted. Quietest change; the title does the work.",
      },
      {
        id: "italic",
        name: "B · Garamond italic",
        note: "Reading face, italic, 16px. Feels like a running head in a printed book.",
      },
      {
        id: "smallcaps",
        name: "C · Garamond small caps",
        note: "True small caps at 15px with light spacing. Same rhythm as now, softer.",
      },
    ],
    sample: (opt) => (
      <div className="space-y-4">
        <div className={CARD}>
          {eyebrow(opt, "Ruth · Loyalty in a foreign land")}
          <p className="mt-1.5 font-reading text-2xl leading-tight font-medium">
            The line to David
          </p>
          <p className="mt-2 font-reading text-base text-ink-muted">
            A Moabite widow becomes the great-grandmother of Israel’s king.
          </p>
        </div>
        <div className={CARD}>
          {eyebrow(opt, "Book test · Question 3 of 10")}
          <p className="mt-1.5 font-reading text-xl leading-snug">
            Where did Naomi’s family go to wait out the famine?
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "label",
    recommend: "sentence",
    why: "The icon already carries the kind; a short sentence-case word beside it is enough and stays legible at 12px.",
    title: "Chip and card labels",
    what: "The small label at the top of a pop-up card or fact row that names what kind of thing it is: “Date”, “Then & Now · Place”, “Person”, “Speaking”, the callout titles in sheets, hover fact labels.",
    options: [
      {
        ...CURRENT,
        note: "11px, 0.12em spacing, with a small icon.",
      },
      {
        id: "sentence",
        name: "A · Icon and sentence case",
        note: "Geist 12px medium. Keeps the icon, drops the caps.",
      },
      {
        id: "italic",
        name: "B · Icon and Garamond italic",
        note: "Reading face, italic, 14px. Ties the card to the text it came from.",
      },
      {
        id: "icon",
        name: "C · Icon only",
        note: "No word; the icon says the kind and the label stays for screen readers.",
      },
    ],
    sample: (opt) => {
      const label = (icon: ReactNode, text: string) =>
        opt === "sentence" ? (
          <span className="flex items-center gap-1.5 font-ui text-xs font-medium text-ink-muted">
            {icon}
            {text}
          </span>
        ) : opt === "italic" ? (
          <span className="flex items-center gap-1.5 font-reading text-sm text-ink-muted italic">
            {icon}
            {text}
          </span>
        ) : opt === "icon" ? (
          <span className="flex items-center text-ink-muted">
            {icon}
            <span className="sr-only">{text}</span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-[0.6875rem] tracking-[0.12em] text-ink-muted uppercase">
            {icon}
            {text}
          </span>
        );
      return (
        <div className="space-y-3">
          <div className={`${CARD} max-w-xs p-4`}>
            {label(
              <CalendarDays
                aria-hidden
                className="size-3.5"
                strokeWidth={1.75}
              />,
              "Date",
            )}
            <span className="mt-1 block font-reading text-base leading-tight font-medium">
              About 1100 BC
            </span>
            <span className="mt-1 block font-ui text-sm text-ink-muted">
              In the days when the judges ruled.
            </span>
          </div>
          <div className={`${CARD} max-w-xs p-4`}>
            {label(
              <MapPin aria-hidden className="size-3.5" strokeWidth={1.75} />,
              "Then & Now · Place",
            )}
            <span className="mt-1 block font-reading text-base leading-tight font-medium">
              Moab is in Jordan today
            </span>
          </div>
        </div>
      );
    },
  },
  {
    id: "meta",
    recommend: "sentence",
    why: "These are facts, not headings, so a plain caption with tabular numbers is clearest. The bar is worth it only where the count is progress.",
    title: "Counts and meta lines",
    what: "A line of facts or progress that is not a title: “3 of 12 cards read” on era decks, “Cards on this step · 1 of 4” on the path card, “The Judges · 3 books” on an era page, “How listening works · 2 of 5”.",
    options: [
      CURRENT,
      {
        id: "sentence",
        name: "A · Sentence-case caption",
        note: "Geist 13px, muted, numbers in tabular figures.",
      },
      {
        id: "ink",
        name: "B · Caption with the numbers in ink",
        note: "Same caption; the counts step up to full ink so progress reads first.",
      },
      {
        id: "bar",
        name: "C · Caption and a thin bar",
        note: "Where it is progress, a hairline bar says it without the words shouting.",
      },
    ],
    sample: (opt) => {
      const line =
        opt === "sentence" ? (
          <p className="font-ui text-[0.8125rem] text-ink-muted tabular-nums">
            3 of 12 cards read
          </p>
        ) : opt === "ink" ? (
          <p className="font-ui text-[0.8125rem] text-ink-muted tabular-nums">
            <span className="font-medium text-ink">3</span> of{" "}
            <span className="font-medium text-ink">12</span> cards read
          </p>
        ) : opt === "bar" ? (
          <div>
            <p className="font-ui text-[0.8125rem] text-ink-muted tabular-nums">
              3 of 12 cards read
            </p>
            <div className="mt-1.5 h-0.5 w-full overflow-hidden rounded-full bg-rule">
              <div className="h-full w-1/4 bg-ink-muted" />
            </div>
          </div>
        ) : (
          <span className="block font-sans text-xs tracking-[0.08em] text-ink-muted uppercase">
            3 of 12 cards read
          </span>
        );
      return (
        <div className={CARD}>
          <p className="font-reading text-xl leading-tight font-medium">
            The Judges
          </p>
          <p className="mt-1 font-ui text-sm text-ink-muted">
            Heroes, failures and a cycle that keeps repeating.
          </p>
          <div className="mt-3">{line}</div>
        </div>
      );
    },
  },
  {
    id: "badge",
    recommend: "sentence",
    why: "Keeps the pill the reader already knows, without the shout.",
    title: "Badges and pills",
    what: "Status pills: the “Read” pill under an idea card, the speaker’s name pill on the Atlas, “Draft” on the road map.",
    options: [
      CURRENT,
      {
        id: "sentence",
        name: "A · Sentence-case pill",
        note: "Same pill, Geist 12px medium, no spacing.",
      },
      {
        id: "plain",
        name: "B · Check and word, no pill",
        note: "Lighter: a check and the word in muted ink, inline.",
      },
      {
        id: "smallcaps",
        name: "C · Small-caps pill",
        note: "Garamond small caps in the pill, for a printed-label feel.",
      },
    ],
    sample: (opt) => {
      const pill =
        opt === "sentence" ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-rule-strong px-2 py-0.5 font-ui text-xs font-medium text-ink">
            <Check aria-hidden className="size-3" strokeWidth={3} />
            Read
          </span>
        ) : opt === "plain" ? (
          <span className="inline-flex items-center gap-1 font-ui text-[0.8125rem] text-ink-muted">
            <Check aria-hidden className="size-3.5" strokeWidth={2.5} />
            Read
          </span>
        ) : opt === "smallcaps" ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full border border-rule-strong px-2 py-0.5 ${SMALL_CAPS} text-sm text-ink`}
          >
            <Check aria-hidden className="size-3" strokeWidth={3} />
            Read
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-rule-strong px-2 py-0.5 font-ui text-[0.6875rem] font-semibold tracking-[0.08em] text-ink uppercase">
            <Check aria-hidden className="size-3" strokeWidth={3} />
            Read
          </span>
        );
      return (
        <div className={CARD}>
          <p className="font-reading text-xl leading-tight font-medium">
            Where you go, I will go
          </p>
          <div className="mt-3 flex items-center gap-3">
            {pill}
            <span className="font-ui text-[0.8125rem] text-ink-muted">
              Quiz 4 of 5
            </span>
          </div>
        </div>
      );
    },
  },
  {
    id: "scripture",
    recommend: "italic",
    why: "Printed Bibles set passage headings in italic; it separates the editor’s words from scripture without pulling the eye away from the text.",
    title: "Section headings inside Bible text",
    what: "The passage headings in the chapter reader and passage reader, set between paragraphs of scripture.",
    options: [
      CURRENT,
      {
        id: "italic",
        name: "A · Garamond italic",
        note: "The way many printed Bibles set them: reading face, italic, a touch larger.",
      },
      {
        id: "smallcaps",
        name: "B · Garamond small caps",
        note: "Small caps in the reading face; still clearly not scripture.",
      },
      {
        id: "ui",
        name: "C · Sentence-case UI face",
        note: "Geist 14px semibold, muted. Plain, modern, clearly an editor’s note.",
      },
    ],
    sample: (opt) => {
      const h =
        opt === "italic" ? (
          <h4 className="pt-4 font-reading text-lg text-ink-muted italic">
            Naomi and Ruth return to Bethlehem
          </h4>
        ) : opt === "smallcaps" ? (
          <h4 className={`pt-4 ${SMALL_CAPS} text-base text-ink-muted`}>
            Naomi and Ruth return to Bethlehem
          </h4>
        ) : opt === "ui" ? (
          <h4 className="pt-4 font-ui text-sm font-semibold text-ink-muted">
            Naomi and Ruth return to Bethlehem
          </h4>
        ) : (
          <h4 className="pt-4 font-sans text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase">
            Naomi and Ruth return to Bethlehem
          </h4>
        );
      return (
        <div className="rounded-xl border border-rule bg-page p-5 font-reading text-lg leading-relaxed">
          <p>
            <sup className="font-ui text-xs text-ink-faint">5</sup> Then Mahlon
            and Chilion both died, and the woman was left without her two sons
            and her husband.
          </p>
          {h}
          <p className="mt-2">
            <sup className="font-ui text-xs text-ink-faint">6</sup> Then she
            arose with her daughters-in-law, that she might return from the
            country of Moab.
          </p>
        </div>
      );
    },
  },
  {
    id: "map",
    recommend: "current",
    why: "Spaced capitals are how maps label places and regions; they read as map type, not interface.",
    title: "Map labels",
    what: "Place and region names drawn on the small place maps. Spaced capitals are a mapmaking convention.",
    options: [
      CURRENT,
      {
        id: "italic",
        name: "A · Sentence-case places, italic regions",
        note: "Places in Garamond regular, regions in spaced italic lower case.",
      },
      {
        id: "smallcaps",
        name: "B · Small caps",
        note: "Places and regions in Garamond small caps; regions also italic.",
      },
    ],
    sample: (opt) => {
      const place =
        opt === "italic"
          ? "font-reading text-xs text-ink-muted"
          : opt === "smallcaps"
            ? `${SMALL_CAPS} text-sm leading-none text-ink-muted`
            : "font-reading text-[0.625rem] leading-none tracking-wide text-ink-muted uppercase";
      const region =
        opt === "italic"
          ? "font-reading text-xs tracking-[0.2em] text-ink-muted italic"
          : opt === "smallcaps"
            ? `${SMALL_CAPS} text-sm leading-none tracking-[0.14em] text-ink-muted italic`
            : "font-reading text-[0.625rem] leading-none tracking-[0.14em] text-ink-muted uppercase italic";
      return (
        <div className="relative h-44 overflow-hidden rounded-xl border border-rule bg-surface-sunken">
          <span className={`absolute top-6 left-6 ${region}`}>Great Sea</span>
          <span className={`absolute top-10 right-8 ${region}`}>Moab</span>
          <span className="absolute top-[52%] left-[46%] size-1.5 rounded-full bg-ink" />
          <span className={`absolute top-[58%] left-[49%] ${place}`}>
            Bethlehem
          </span>
          <span className="absolute top-[30%] left-[50%] size-1.5 rounded-full bg-ink" />
          <span className={`absolute top-[36%] left-[53%] ${place}`}>
            Jerusalem
          </span>
        </div>
      );
    },
  },
  {
    id: "brand",
    recommend: "current",
    why: "Part of the marks; changing them is a brand decision, not a type-system one.",
    title: "Brand",
    what: "The wordmark’s tagline (“Explore God’s Word in context”), the spaced MYRTLE lockup and the book name on collectible card backs. These are part of the marks.",
    options: [
      CURRENT,
      {
        id: "italic",
        name: "A · Tagline in Garamond italic",
        note: "Sentence case, italic, no spacing, under the wordmark.",
      },
    ],
    sample: (opt) => (
      <div className={`${CARD} flex flex-col items-center py-8`}>
        <span className="font-reading text-[1.35rem] font-medium tracking-[0.24em] uppercase">
          Myrtle
        </span>
        {opt === "italic" ? (
          <span className="mt-1 font-reading text-sm text-ink-muted italic">
            Explore God’s Word in context
          </span>
        ) : (
          <span className="mt-[0.45em] font-reading text-[0.62rem] tracking-[0.22em] text-ink-muted uppercase">
            Explore God’s Word in context
          </span>
        )}
      </div>
    ),
  },
];

const KIND_TITLE: Record<EyebrowKind, string> = {
  ...(Object.fromEntries(KINDS.map((k) => [k.id, k.title])) as Record<
    EyebrowKind,
    string
  >),
  internal: "Internal pages (/design, /status)",
};

/** What the picker needs from each kind; plain data for the client. */
const PICK_KINDS: PickKind[] = KINDS.map((k) => ({
  id: k.id,
  title: k.title,
  options: k.options.map(({ id, name }) => ({ id, name })),
  recommended: k.recommend,
}));

const ORDER: EyebrowKind[] = [...KINDS.map((k) => k.id), "internal"];

function count(kind: EyebrowKind) {
  return EYEBROW_USES.filter((u) => u.kind === kind).length;
}

function UseList({ kind }: { kind: EyebrowKind }) {
  const uses = EYEBROW_USES.filter((u) => u.kind === kind);
  return (
    <details className="mt-4 rounded-lg border border-rule">
      <summary className="cursor-pointer px-4 py-2.5 font-ui text-sm text-ink-muted hover:text-ink">
        Every use ({uses.length})
      </summary>
      <div className="overflow-x-auto border-t border-rule">
        <table className="w-full font-ui text-xs">
          <thead className="text-left text-ink-muted">
            <tr>
              <th className="px-3 py-2 font-medium">File</th>
              <th className="px-3 py-2 font-medium">Element</th>
              <th className="px-3 py-2 font-medium">Text</th>
              <th className="px-3 py-2 font-medium">Style now</th>
            </tr>
          </thead>
          <tbody>
            {uses.map((u) => (
              <tr key={`${u.file}:${u.line}`} className="border-t border-rule">
                <td className="px-3 py-1.5 font-mono whitespace-nowrap">
                  {u.file}:{u.line}
                </td>
                <td className="px-3 py-1.5 font-mono">{u.el}</td>
                <td className="px-3 py-1.5 font-mono text-ink-muted">
                  {u.text}
                </td>
                <td className="px-3 py-1.5 whitespace-nowrap text-ink-muted">
                  {u.recipe}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export default function EyebrowsMock() {
  if (process.env.NODE_ENV === "production") notFound();
  const live = EYEBROW_USES.filter((u) => u.kind !== "internal");
  const token = live.filter((u) => u.recipe.startsWith("token")).length;
  const recipes = new Map<string, number>();
  for (const u of live)
    if (!u.recipe.startsWith("token"))
      recipes.set(u.recipe, (recipes.get(u.recipe) ?? 0) + 1);
  const topRecipes = [...recipes.entries()].sort((a, b) => b[1] - a[1]);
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
            Eyebrows: inventory and alternatives
          </h1>
          <p className="mt-2 max-w-3xl font-ui text-sm text-ink-muted">
            Development only. Every small all-caps label in the app, grouped by
            what it does, with the current treatment beside alternatives in a
            realistic setting. Nothing here changes the live components. Toggle
            the theme to see each option in Ink. Pick one option per kind, or
            choose “Something else” and describe it; my pick is marked on each.
            Your picks stay on this device. When you are done, copy or download
            the JSON from the box at the bottom right and hand it back.
          </p>
          <p className="mt-2 max-w-3xl font-ui text-sm">
            <span className="font-semibold">Applied Dec 11, 2026.</span>{" "}
            <span className="text-ink-muted">
              Rob’s picks are now on the live screens: sentence-case section
              headings (<code>type-ui-heading</code>), small-caps kickers (
              <code>type-kicker</code>), chip icons on the title line, captions
              with a thin bar for progress counts, sentence-case pills (
              <code>type-ui-label-s</code>) and italic passage headings (
              <code>type-passage-heading</code>). Map labels and the brand are
              unchanged. “Current” below shows the old treatment, and the
              inventory is the snapshot from before the change.
            </span>
          </p>
        </div>
        <ThemeToggle />
      </header>

      <section aria-labelledby="summary-h" className="mb-14">
        <h2 id="summary-h" className="font-reading text-2xl font-medium">
          What’s there now
        </h2>
        <p className="mt-2 max-w-3xl font-ui text-sm text-ink-muted">
          {EYEBROW_USES.length} uses in all, {live.length} on real screens.{" "}
          {token} of those use the <code>type-ui-overline</code> token (12px,
          600, 0.08em). The other {live.length - token} are set by hand in{" "}
          {topRecipes.length} different mixes of size, weight and spacing.
        </p>
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <table className="w-full font-ui text-sm">
            <thead className="text-left text-ink-muted">
              <tr>
                <th className="py-1.5 font-medium">Kind</th>
                <th className="py-1.5 text-right font-medium">Uses</th>
              </tr>
            </thead>
            <tbody>
              {ORDER.map((k) => (
                <tr key={k} className="border-t border-rule">
                  <td className="py-1.5">
                    <a
                      href={`#${k}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {KIND_TITLE[k]}
                    </a>
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{count(k)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="w-full font-ui text-sm">
            <thead className="text-left text-ink-muted">
              <tr>
                <th className="py-1.5 font-medium">
                  Hand-set mixes (size · weight · spacing)
                </th>
                <th className="py-1.5 text-right font-medium">Uses</th>
              </tr>
            </thead>
            <tbody>
              {topRecipes.slice(0, 8).map(([r, n]) => (
                <tr key={r} className="border-t border-rule">
                  <td className="py-1.5">{r.replace("ad hoc ", "")}</td>
                  <td className="py-1.5 text-right tabular-nums">{n}</td>
                </tr>
              ))}
              {topRecipes.length > 8 && (
                <tr className="border-t border-rule text-ink-muted">
                  <td className="py-1.5">
                    {topRecipes.length - 8} more, used once or twice each
                  </td>
                  <td className="py-1.5 text-right tabular-nums">
                    {topRecipes.slice(8).reduce((s, [, n]) => s + n, 0)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="space-y-16">
        {KINDS.map((k) => (
          <section
            key={k.id}
            id={k.id}
            aria-labelledby={`${k.id}-h`}
            className="scroll-mt-6"
          >
            <h2 id={`${k.id}-h`} className="font-reading text-2xl font-medium">
              {k.title}{" "}
              <span className="font-ui text-base text-ink-muted tabular-nums">
                · {count(k.id)} uses
              </span>
            </h2>
            <p className="mt-1 max-w-3xl font-ui text-sm text-ink-muted">
              {k.what}
            </p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {k.options.map((o) => (
                <figure key={o.id} className="min-w-0">
                  {k.sample(o.id)}
                  <figcaption className="mt-3">
                    <span className="block font-ui text-sm font-semibold">
                      {o.name}
                    </span>
                    <span className="mt-0.5 block font-ui text-sm text-ink-muted">
                      {o.note}
                    </span>
                  </figcaption>
                  <PickRadio
                    kind={k.id}
                    option={o.id}
                    label={o.name}
                    recommended={o.id === k.recommend}
                  />
                </figure>
              ))}
            </div>
            <p className="mt-4 max-w-3xl font-ui text-sm">
              <span className="font-semibold">
                My pick:{" "}
                {k.options.find((o) => o.id === k.recommend)?.name ?? "Current"}
                .
              </span>{" "}
              <span className="text-ink-muted">{k.why}</span>
            </p>
            <RequestBox kind={k.id} />
            <UseList kind={k.id} />
          </section>
        ))}

        <section
          id="internal"
          aria-labelledby="internal-h"
          className="scroll-mt-6"
        >
          <h2 id="internal-h" className="font-reading text-2xl font-medium">
            {KIND_TITLE.internal}{" "}
            <span className="font-ui text-base text-ink-muted tabular-nums">
              · {count("internal")} uses
            </span>
          </h2>
          <p className="mt-1 max-w-3xl font-ui text-sm text-ink-muted">
            Labels on the design pages and the status page. No separate options:
            these can follow whatever wins for section headings.
          </p>
          <UseList kind="internal" />
        </section>
      </div>

      <ExportBar kinds={PICK_KINDS} />

      <p className="mt-16 flex items-center gap-2 font-ui text-xs text-ink-muted">
        <BookOpen aria-hidden className="size-3.5" />
        Inventory snapshot from dev at 887b339, in{" "}
        <code>src/app/design/eyebrows/inventory.ts</code>.
      </p>
    </main>
  );
}
