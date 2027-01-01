import { ideaHref } from "@/lib/idea-href";
import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { Lockup, MyrtleMarkSmall } from "@/components/myrtle/brand";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import {
  DropCapParagraph,
  SPRIG_PLACEMENT,
} from "@/components/myrtle/drop-cap";
import { EntityChip } from "@/components/myrtle/entity-chip";
import { IdeaCards } from "@/components/myrtle/idea-cards";
import { Hero } from "@/components/home/hero";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { SceneVignette } from "@/components/myrtle/scene";
import { QuizChoice } from "@/components/myrtle/quiz-choice";
import { ProseText } from "@/components/myrtle/prose-text";
import { QuoteBlock, QuoteStack } from "@/components/myrtle/quote-block";
import { passageQuote } from "@/lib/content/quote-listen";
import { ReadingSettingsControls } from "@/components/myrtle/reading-settings";
import { Button } from "@/components/myrtle/button";
import { ProgressBar } from "@/components/myrtle/progress-bar";
import { Tip } from "@/components/myrtle/tip";
import { cn } from "@/lib/cn";
import {
  KICKER,
  PANEL_FLOATING,
  PANEL_HEADING,
  PANEL_INSET,
  PANEL_RAISED,
} from "@/lib/ui";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { CloseButton } from "@/components/myrtle/close-button";
import { SideSketch } from "@/components/myrtle/side-sketch";
import { BackToTop } from "@/components/shell/back-to-top";
import { KofiButton } from "@/components/myrtle/kofi-button";
import { SupportLine } from "@/components/myrtle/support-note";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { Loading } from "@/components/myrtle/loading";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SourcesList } from "@/components/myrtle/sources-list";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import { allPortraits } from "@/lib/art";
import { DosAndDonts } from "./dos";
import { Patterns } from "./patterns";
import { allScenes } from "@/lib/scenes";
import { fallbackPortrait } from "@/lib/card-art";
import { canonGenre, claimSourceIds, GENRE_LABEL } from "@/lib/content/read";
import { quoteSegments } from "@/lib/bible/text-core";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { displayFace } from "@/lib/card-faces";
import {
  cardFaces,
  sourcesById,
  taggedEntities,
  visibleBook,
  visibleIdeas,
} from "@/lib/content/site-content";
import { ERA_YEARS, ERAS } from "@/lib/story";
import { ElsewhereMap } from "@/components/world/elsewhere-map";
import { EventMark } from "@/components/myrtle/event-type-icon";
import { EVENT_TYPES, EVENT_TYPE_LABEL } from "@/lib/event-types";
import { elsewhere } from "@/lib/content/elsewhere";
import { CERTAINTY_LEVELS } from "@/lib/content/schema";
import {
  CARD_TILES,
  ENTITIES,
  IDEA,
  QUOTE_SETS,
  SOURCES,
  SPEECH_QUOTES,
} from "./fixtures";
import { ReadingPreview } from "./reading-preview";
import { Swatches } from "./swatches";
import { FilterSample, Lazy, States, SwitchSample } from "./kit";
import { SkeletonSamples } from "./skeleton-samples";
import { ToastDemo } from "./toast-demo";
import { ReflectionStates } from "./reflection-states";
import { bookReflectionSets } from "@/lib/content/reflection-sets";
import { ReviewStateBarView } from "@/components/dev/review-state-bar";
import { PresetList } from "../state/preset-list";
import { cardBack } from "@/lib/content/card-back";
import { Rolodex } from "@/components/myrtle/rolodex";
import { SiteHeader } from "@/components/shell/site-header";
import { SiteFooter } from "@/components/shell/site-footer";
import { FocusBar } from "@/components/shell/focus-bar";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { LostPage } from "@/components/shell/lost-page";
import { rolodexBooks, rolodexEras } from "@/lib/content/rolodex";
import { BookJump } from "@/components/myrtle/book-jump";
import { ChapterJump } from "@/components/bible/chapter-jump";
import { ChapterJumps } from "@/components/bible/chapter-jumps";
import { TrailMap } from "@/components/bible/trail-map";
import { trailStill } from "@/lib/trail-stills";
import { bookTally } from "@/lib/content/book-tally";
import { bibleHref } from "@/lib/bible/bible-href";
import { BORDER_YEARS } from "@/lib/borders";
import { BOOKS, BOOK_BY_OSIS, bookSlug } from "@/lib/bible/books";
import { openBook, shelfGroups } from "@/lib/content/shelf";
import { glossed } from "@/components/myrtle/glossed";
import { DatedText } from "@/components/myrtle/date-chip";
import { pathIndex, visiblePaths } from "@/lib/content/paths";
import type { EraId } from "@/lib/story";
import {
  AwardSpecimen,
  BookSpecimen,
  CelebrationSpecimen,
  CoverKindsSpecimen,
  DeckSpecimen,
  JourneyHeaderSpecimen,
  PassportSpecimen,
  ReadingPlanSpecimen,
  ScreenSpecimen,
} from "./journey-specimens";
import { journeyStations, visibleDive } from "@/lib/content/site-content";
import { DiveWeaving } from "@/components/deep-dive/dive-weaving";
import { diveWeaving } from "@/lib/content/dive-weaving";
import { AccountSpecimen } from "@/components/account/account-panel";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false },
};

const THEMES = ["parchment", "ink"] as const;
type Theme = (typeof THEMES)[number];

/** Renders its children once per theme, side by side. */
function Both({
  children,
  className,
}: {
  children: ReactNode | ((theme: Theme) => ReactNode);
  className?: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-rule bg-rule xl:grid-cols-2">
      {THEMES.map((t) => (
        <div
          key={t}
          data-theme={t}
          className={`min-w-0 p-6 sm:p-8 ${className ?? ""}`}
        >
          <p className="mb-5 font-ui text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-muted uppercase">
            {t === "parchment" ? "Parchment" : "Ink"}
          </p>
          {typeof children === "function" ? children(t) : children}
        </div>
      ))}
    </div>
  );
}

/** Where each component stands after the design review (2026-12-13). */
type Rating = "keep" | "one recipe" | "to consolidate";

function Section({
  id,
  title,
  note,
  height = 520,
  children,
}: {
  id: (typeof SECTIONS)[number][0];
  title: string;
  note?: string;
  /** Space held until the section mounts near the screen. */
  height?: number;
  children: ReactNode;
}) {
  const s = SECTIONS.find(([k]) => k === id);
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-6">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={`${id}-h`} className="font-reading text-2xl font-medium">
          {title}
        </h2>
        {s && (
          <span className="rounded-pill border border-rule px-2 py-0.5 font-ui text-xs text-ink-muted">
            {s[2]}
          </span>
        )}
      </div>
      {s?.[3] && (
        <p className="mt-1 max-w-3xl font-ui text-xs text-ink-muted italic">
          Review: {s[3]}
        </p>
      )}
      {note && (
        <p className="mt-1 mb-4 max-w-3xl font-ui text-sm text-ink-muted">
          {note}
        </p>
      )}
      <div className={note ? "" : "mt-4"}>
        <Lazy height={height}>{children}</Lazy>
      </div>
    </section>
  );
}

const TYPE_SCALE: Array<[string, string, string]> = [
  ["text-read-4", "font-read", "Display · step 4"],
  ["text-read-3", "font-read", "Title · step 3"],
  ["text-read-2", "font-read", "Heading · step 2"],
  ["text-read-1", "font-read", "Subhead · step 1"],
  ["text-read-0", "font-read", "Body · step 0 — the reading size"],
  ["text-read--1", "font-ui", "UI small · step −1"],
];

/** [id, sidebar label, rating, review note] */
const SECTIONS: ReadonlyArray<readonly [string, string, Rating, string]> = [
  [
    "patterns",
    "Patterns: the job, the component",
    "keep",
    "From docs/design-system/PATTERNS.md: reuse before building.",
  ],
  [
    "dos",
    "Dos and don’ts",
    "keep",
    "From RULES.md: each rule with a look, right beside wrong.",
  ],
  [
    "brand",
    "Brand",
    "keep",
    "One lockup, the header's; the italic wordmark and the drop-cap mark are retired.",
  ],
  [
    "shell",
    "Header, footer & bars",
    "keep",
    "The site's frame: header with nav, story ribbon and My Journey; focus bar; footer.",
  ],
  ["palette", "Palettes", "keep", "Every colour comes from tokens.json."],
  [
    "type",
    "Type & reading tokens",
    "keep",
    "Three title recipes: KICKER over a title, SectionHeading for a page's sections, PANEL_HEADING inside a card. Uppercase overlines are gone.",
  ],
  [
    "buttons",
    "Buttons",
    "one recipe",
    "Three sizes and three styles; 24 hand-built pills moved onto it.",
  ],
  [
    "switches",
    "Switches",
    "one recipe",
    "Every single choice uses Segmented, the read-along speed included.",
  ],
  [
    "filters",
    "Filter pills",
    "one recipe",
    "Glossary, sources, marks, the Atlas bar and timeline, the status finder: one FilterPill.",
  ],
  [
    "progress",
    "Progress bars",
    "one recipe",
    "Ten hand-made bars moved onto ProgressBar: one track, two heights, ink or gilt.",
  ],
  [
    "small",
    "Links, draft badge, loading",
    "one recipe",
    "Link underlines typed about 90 times in a dozen variants, draft marks in four shapes, loading lines each solving the jump alone: now one of each.",
  ],
  [
    "skeletons",
    "Loading skeletons",
    "one recipe",
    "Atoms and molecules in skeleton.tsx, one organism per page type in skeletons.tsx; every client wait and every followed link's wait (nav-skeleton.tsx) draws one.",
  ],
  [
    "close",
    "Close button",
    "one recipe",
    "Fourteen hand-built X buttons in five sizes and two hover tints: now CloseButton, sm or md.",
  ],
  [
    "headings",
    "Kickers & headings",
    "one recipe",
    "SectionHead was copied twice, HEADING declared six times, KICKER five: now one of each.",
  ],
  [
    "panels",
    "Panels",
    "one recipe",
    "Raised, inset, floating: 61 hand-built boxes in five radii moved onto three tones.",
  ],
  [
    "aa",
    "Reading settings",
    "keep",
    "Built from Segmented and the shared row.",
  ],
  ["dropcaps", "Drop caps", "keep", "Plain and illuminated only."],
  [
    "speech",
    "Speech & key phrases",
    "keep",
    "The gold for speech waits on Rob after tagging.",
  ],
  [
    "portraits",
    "Portraits",
    "keep",
    "A sample; every portrait is on /tfl/design-system/portraits and /generated-art.",
  ],
  [
    "scenes",
    "Hero scenes",
    "keep",
    "A sample; every scene is on /generated-art.",
  ],
  [
    "chips",
    "Entity chips & certainty",
    "keep",
    "One chip recipe; filters moved to FilterPill.",
  ],
  ["idea-cards", "Idea cards", "keep", "The live idea pages use this deck."],
  ["quiz", "Quiz states", "keep", "Right and wrong without green or red."],
  [
    "reflection",
    "Guided reflection",
    "keep",
    "Approved from the reflections mock (2026-12-15).",
  ],
  ["cards", "Collectible cards", "keep", "Step through its states."],
  [
    "pins",
    "Atlas pins",
    "keep",
    "Three sizes by importance (docs/plans/atlas-pins.md); the small ones wait for zoom 6.",
  ],
  [
    "elsewhere",
    "Elsewhere in the world",
    "keep",
    "Approved from the world mock (2026-12-12); live on era and book pages.",
  ],
  [
    "journey-header",
    "Portrait & levels",
    "keep",
    "From the journey rethink (2026-12-12): pick a portrait, levels kept.",
  ],
  ["books", "Books", "keep", "The one book: shelf, journey and celebration."],
  [
    "book-covers",
    "Book covers",
    "keep",
    "From the journey rethink: a framing and words for each kind of book.",
  ],
  [
    "passports",
    "Passports",
    "keep",
    "Every path a passport, every step a stamp.",
  ],
  [
    "weavings",
    "Weavings",
    "keep",
    "Every deep dive a weaving, every sitting a band.",
  ],
  ["decks", "Decks", "keep", "A book's cards, bundled behind its back."],
  [
    "awards",
    "Awards",
    "keep",
    "Stamp then seal, for books and paths alike; habits take the badge.",
  ],
  [
    "celebrations",
    "Celebrations",
    "keep",
    "One lift for every win: the thing rises, takes its mark, is set back.",
  ],
  ["key-ideas", "Key ideas", "keep", "Framed live: an idea, open."],
  ["path-step", "Path step", "keep", "Framed live: one step of a path."],
  ["reading-mode", "Reading mode", "keep", "Framed live: the Bible reader."],
  ["atlas-mode", "Atlas mode", "keep", "Framed live: the Atlas."],
  [
    "atlas-watch",
    "Atlas watch mode",
    "keep",
    "Framed live: the map alone, letterboxed, the verse as a subtitle.",
  ],
  ["rolodex", "Rolodex", "keep", "One turning line for books and eras."],
  [
    "jumps",
    "Jump menus",
    "one recipe",
    "One Chapters sheet for book pages and the reader, book switcher in both (Rob, 2026-12-15); ChapterJumps stays for in-page chapters.",
  ],
  [
    "story-moves",
    "Where the story moves",
    "keep",
    "New (2026-12-13): one map per book page, walked in full screen.",
  ],
  [
    "hover-cards",
    "Hover cards",
    "one recipe",
    "Mentions, Then & Now and dates all open through ChipHoverCard.",
  ],
  [
    "toasts",
    "Welcome & award toasts",
    "one recipe",
    "Every floating notice wears PANEL_FLOATING, every inline note PANEL_INSET, and the X is one CloseButton.",
  ],
  [
    "review-states",
    "Review states",
    "keep",
    "Dev only: open any page as a given reader, then back to your own reading.",
  ],
  [
    "library",
    "The library",
    "keep",
    "Framed live: the Bible's books, the reading desk and the paths.",
  ],
  ["book-page", "Book page", "keep", "Framed live: a book's own page."],
  [
    "era-page",
    "Era front door",
    "keep",
    "Framed live: an era's overview page.",
  ],
  ["echoes", "Echoes", "keep", "Framed live: where one book echoes another."],
  [
    "idea-page",
    "Key idea page",
    "keep",
    "Framed live: a key idea's own page, closed.",
  ],
  ["path-board", "Path board", "keep", "Framed live: the path, step by step."],
  ["path-test", "Tests", "keep", "Framed live: a path's test and a book's."],
  [
    "journey-page",
    "My Journey page",
    "keep",
    "Framed live: the journey, its marks and journal.",
  ],
  [
    "account",
    "Account",
    "keep",
    "Settings' Account section: sign in, sign out, delete. Shown only while accounts are on.",
  ],
  [
    "reading-plan",
    "Reading plan",
    "keep",
    "My Journey's plan: choose, set up, today. Shown only while accounts are on.",
  ],
  [
    "glossary-pages",
    "Glossary",
    "keep",
    "Framed live: the glossary and one entry.",
  ],
  [
    "deep-dive-pages",
    "Deep dives",
    "keep",
    "Framed live: the dives and one dive.",
  ],
  [
    "reference-pages",
    "Sources, sounds & art",
    "keep",
    "Framed live: the credits-side pages.",
  ],
  [
    "gospel-pages",
    "Four Gospels & Bible timeline",
    "keep",
    "Framed live: Rob picked mock A (2026-12-28), a page per question.",
  ],
] as const;

/** The sidebar and the page, by page template: shared pieces first (Rob, 2026-12-13). Every SECTIONS id sits in exactly one group. */
const GROUPS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["Before you build", ["patterns", "dos"]],
  [
    "Everywhere: frame & controls",
    [
      "brand",
      "shell",
      "palette",
      "type",
      "headings",
      "buttons",
      "switches",
      "filters",
      "progress",
      "small",
      "skeletons",
      "close",
      "panels",
      "toasts",
      "review-states",
    ],
  ],
  [
    "Everywhere: in the text",
    [
      "chips",
      "hover-cards",
      "speech",
      "dropcaps",
      "portraits",
      "scenes",
      "idea-cards",
    ],
  ],
  [
    "Book & era pages",
    [
      "library",
      "book-page",
      "era-page",
      "echoes",
      "rolodex",
      "jumps",
      "story-moves",
      "quiz",
      "reflection",
    ],
  ],
  ["Reading mode", ["reading-mode", "aa"]],
  ["Key idea", ["idea-page", "key-ideas"]],
  ["Path", ["path-board", "path-step", "path-test"]],
  ["Atlas", ["atlas-mode", "atlas-watch", "pins", "elsewhere"]],
  [
    "My Journey",
    [
      "journey-page",
      "account",
      "reading-plan",
      "journey-header",
      "books",
      "book-covers",
      "passports",
      "weavings",
      "decks",
      "cards",
      "awards",
      "celebrations",
    ],
  ],
  [
    "Reference pages",
    ["glossary-pages", "deep-dive-pages", "reference-pages", "gospel-pages"],
  ],
];
if (
  GROUPS.flatMap(([, ids]) => ids)
    .sort()
    .join() !==
  SECTIONS.map(([id]) => id)
    .sort()
    .join()
)
  throw new Error(
    "design: every SECTIONS id belongs in exactly one GROUPS entry",
  );

/** A real idea (and what its cards need) for the "Idea cards" specimens. */
function designIdea(book: string, id: string) {
  const idea = visibleIdeas(book).find((i) => i.id === id);
  if (!idea) return undefined;
  return {
    idea,
    entities: taggedEntities(idea.tags),
    sources: sourcesById(claimSourceIds(idea.claims)),
  };
}

/** A book of each kind for the covers section; Acts and 1 Corinthians for their own words. */
const COVER_SAMPLES = [
  "Gen",
  "Ruth",
  "Ps",
  "Isa",
  "John",
  "Acts",
  "1Cor",
  "Rev",
];

export default function DesignPage() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const portraits = allPortraits();
  const scenes = allScenes();
  const eraLabel = (id: string) => ERAS.find((e) => e.id === id)?.label ?? id;
  const withArt = designIdea("ruth", "line-to-david");
  const ruthFaces = cardFaces()
    .map(displayFace)
    .filter((f) => f.book === "ruth");
  const ruthBack = cardBack("ruth");
  const bookBacks = Object.fromEntries(
    BOOKS.map(bookSlug).map((id) => [id, cardBack(id)]),
  );
  const planPaths = visiblePaths().flatMap((p) => pathIndex(p.id) ?? []);
  // One book cover of each kind: their framings and small words differ.
  const coverKinds = shelfGroups().flatMap((g) =>
    g.books
      .filter((b) => COVER_SAMPLES.includes(b.osis))
      .map((b) => ({
        book: {
          osis: b.osis,
          name: b.name,
          genre: canonGenre(b.osis),
          era: b.id ? cardBack(b.id).era : undefined,
        },
        kind: GENRE_LABEL[canonGenre(b.osis)],
      })),
  );
  // The navs and the trail, from the pages that use them.
  const books = rolodexBooks();
  const eras = rolodexEras();
  const ruthFound = visibleBook("ruth");
  const ruth = ruthFound && openBook(ruthFound);
  const genesis = visibleBook("genesis");
  const genesisTally =
    genesis &&
    bookTally(
      genesis.id,
      genesis.osis,
      BOOK_BY_OSIS.get(genesis.osis)?.chapters ?? 0,
    );
  const walk = genesisTally?.trail
    .filter((t) => t.note && t.at)
    .map((t) => ({ ...t, href: bibleHref(genesis!.osis, t.from) }));
  const hover = (theme: string) =>
    glossed(
      [
        "Ruth went with Naomi to Bethlehem, where Boaz let her glean in his field at the barley harvest. David was born of her line, and Matthew names her in the genealogy of Jesus.",
      ],
      `design-hover-${theme}`,
      { passages: ["Ruth"] },
    );
  const noArt = designIdea("genesis", "babel");
  return (
    <main className="mx-auto max-w-[96rem] px-5 py-10 sm:px-8">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-6 border-b border-rule pb-8">
        <div>
          <Lockup />
          <h1 className="mt-6 font-reading text-4xl font-medium">
            Design system
          </h1>
          <p className="mt-2 max-w-2xl font-ui text-sm text-ink-muted">
            Development only — this route 404s in production. Every specimen
            renders in both themes from the same tokens. The interface is
            monochrome; color comes only from the illustrations.
          </p>
          <p className="mt-2 font-ui text-sm">
            <Link
              href="/tfl/design-system/sound-beds"
              className="text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              Sound beds: hear, swap and sort →
            </Link>
          </p>
        </div>
        <ThemeToggle />
      </header>

      <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
        <nav
          aria-label="Components"
          className="mb-12 lg:sticky lg:top-6 lg:mb-0 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto"
        >
          {GROUPS.map(([group, ids]) => (
            <div key={group} className="mb-4">
              <p className="mb-1 font-ui text-[0.6875rem] tracking-widest text-ink-faint uppercase lg:px-2">
                {group}
              </p>
              <ol className="flex flex-wrap gap-x-4 gap-y-2 font-ui text-sm lg:flex-col lg:gap-y-1">
                {ids.map((id) => {
                  const [, label, rating] = SECTIONS.find(([k]) => k === id)!;
                  return (
                    <li key={id}>
                      <a
                        href={`#${id}`}
                        className="flex items-baseline justify-between gap-2 rounded-md text-ink-muted underline-offset-4 hover:text-ink hover:underline lg:px-2 lg:py-1"
                      >
                        {label}
                        {rating !== "keep" && (
                          <span className="hidden text-[0.6875rem] text-ink-faint lg:inline">
                            {rating}
                          </span>
                        )}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </nav>

        <div className="space-y-16">
          <h2
            id="group-patterns"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            Before you build
          </h2>

          <Section
            id="patterns"
            title="Patterns"
            note="Each job a builder meets, the component that already does it and the pages it shows on. Reuse before building; a new pattern is Rob’s call. Every component under shell, progress and myrtle has its line in PATTERNS.md, or check:design fails."
            height={1600}
          >
            <Patterns />
          </Section>

          <Section
            id="dos"
            title="Dos and don’ts"
            note="A rule from RULES.md that has a look, built both ways from the real components: the Do keeps it, the Don’t breaks it on purpose. The rule and its why are read from RULES.md. Shown in the page’s theme; the toggle above swaps it."
            height={2400}
          >
            <DosAndDonts />
          </Section>

          <h2
            id="group-0"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            Everywhere: frame & controls
          </h2>

          <Section
            id="brand"
            title="Brand"
            note="As the header sets it: Lockup, the Apex mark (40px) beside the letterhead, the name in plain wide serif capitals over the tagline. On phones the mark stands alone. The mark alone also signs the footer (24px) and the tab icon."
          >
            <Both>
              <Lockup />
              <div className="mt-8 flex flex-wrap items-end gap-8">
                {[64, 40, 24, 16].map((n) => (
                  <span key={n} className="flex flex-col items-center gap-2">
                    <MyrtleMarkSmall size={n} />
                    <span className="font-ui text-xs text-ink-muted">
                      {n}px
                    </span>
                  </span>
                ))}
              </div>
            </Both>
          </Section>

          <Section
            id="shell"
            title="Header, footer & bars"
            note="The frame every page sits in. SiteHeader: the lockup, the main nav (NavLinks) and My Journey (JourneyBadge, which opens the journey menu), with the story ribbon under it; on phones the mark alone, the nav on its own row. FocusBar: the reader's and a session's top bar, an X out, the page's own controls, and the journey medallion. Breadcrumb: a deep page's way back. SiteFooter, and the lost page (404). Live, in the page's own theme; the framed home shows the header at phone width."
            height={900}
          >
            <div className="space-y-(--space-6)">
              <div>
                <p className="mb-2 font-ui text-xs text-ink-muted">
                  SiteHeader (with StoryRibbon and the journey menu)
                </p>
                <div className="relative overflow-hidden rounded-2xl border border-rule bg-page">
                  <SiteHeader />
                </div>
              </div>
              <div>
                <p className="mb-2 font-ui text-xs text-ink-muted">
                  FocusBar (reading mode, Ruth 1)
                </p>
                <div className="relative overflow-hidden rounded-2xl border border-rule bg-page px-6 md:px-12">
                  <FocusBar
                    leaveHref="/read/ruth"
                    leaveLabel="Leave the reader: back to Ruth"
                    measure
                  >
                    <span className="font-ui text-sm text-ink">Ruth 1</span>
                  </FocusBar>
                </div>
              </div>
              <div>
                <p className="mb-2 font-ui text-xs text-ink-muted">
                  Breadcrumb
                </p>
                <Breadcrumb
                  items={[
                    { label: "Glossary", href: "/glossary" },
                    { label: "Ruth" },
                  ]}
                />
              </div>
              <div>
                <p className="mb-2 font-ui text-xs text-ink-muted">
                  SiteFooter
                </p>
                <div className="overflow-hidden rounded-2xl border border-rule bg-page [&>footer]:mt-0">
                  <SiteFooter />
                </div>
              </div>
              <div>
                <p className="mb-2 font-ui text-xs text-ink-muted">
                  LostPage (404)
                </p>
                <div className="rounded-2xl border border-rule bg-page px-6">
                  <LostPage />
                </div>
              </div>
              <ScreenSpecimen
                label="Header at phone width"
                screens={[{ id: "home", label: "Home", src: "/" }]}
              />
            </div>
          </Section>

          <Section
            id="palette"
            title="Palettes"
            note="The design system’s colour roles (generated from tokens.json) and live WCAG contrast. ink-faint and gilt are decorative only."
          >
            <Both>
              <Swatches />
            </Both>
          </Section>

          <Section
            id="type"
            title="Type & reading tokens"
            note="Reading surfaces read only the --read-* variables. These controls set the same data attributes the M2 Reading Settings panel will set on <html>."
          >
            <Both>
              {(theme) => (
                <ReadingPreview theme={theme}>
                  <div className="space-y-2">
                    {TYPE_SCALE.map(([size, face, label]) => (
                      <p
                        key={size}
                        className={`${size} ${face} leading-read-tight`}
                      >
                        {label}
                      </p>
                    ))}
                  </div>
                  <div className="prose-myrtle mt-8">
                    <DropCapParagraph>
                      In the days when the judges ruled, a famine came on the
                      land, and a family from Bethlehem crossed the Jordan to
                      wait it out in Moab. Ten years later only the women were
                      left, and Naomi set out for home with nothing but a
                      daughter-in-law who would not let her go alone.
                    </DropCapParagraph>
                    <p>
                      This paragraph shows the measure, leading, alignment and
                      hyphenation at the chosen settings. Turn on justification
                      to see hyphenation take over the ragged edge, and try the
                      largest size to check that nothing overflows its column.
                    </p>
                  </div>
                  <QuoteBlock
                    className="mt-6 max-w-[var(--read-measure)]"
                    quote={IDEA.quotes[0].quote}
                    alternate={IDEA.quotes[0].alternate}
                  />
                </ReadingPreview>
              )}
            </Both>
          </Section>

          <Section
            id="headings"
            title="Kickers & headings"
            note="KICKER (lib/ui.ts): the small-caps line over a title or a group. SectionHeading: a page's sections, in the reading face with a rule out to the edge (book, era, sources and about pages). PANEL_HEADING (lib/ui.ts): a heading inside a card or panel. RuledHeading stays for the three ceremonial places; page titles keep type-headline-l."
            height={260}
          >
            <Both>
              <div className="max-w-md space-y-6">
                <div>
                  <p className={KICKER}>Book of Ruth</p>
                  <p className="type-headline-s">A kicker over a title</p>
                </div>
                <SectionHeading title="Key ideas" />
                <div className={cn(PANEL_RAISED, "p-4")}>
                  <h3 className={PANEL_HEADING}>Your progress</h3>
                  <p className="mt-1 font-ui text-sm text-ink-muted">
                    A heading inside a panel.
                  </p>
                </div>
              </div>
            </Both>
          </Section>

          <Section
            id="buttons"
            title="Buttons"
            note="Button and ButtonLink, or buttonClass() on anything else. Filled for a lone or leading action; outlined only beside a filled one; quiet for a way out. md (44px) is the default; sm sits in toolbars and cards; lg is the one big call on a page."
            height={360}
          >
            <Both>
              <div className="space-y-5">
                {(["lg", "md", "sm"] as const).map((size) => (
                  <div key={size} className="flex flex-wrap items-center gap-3">
                    <span className="w-8 font-ui text-xs text-ink-muted">
                      {size}
                    </span>
                    <Button size={size}>Begin reading</Button>
                    <Button size={size} variant="secondary">
                      Not yet
                    </Button>
                    <Button size={size} variant="quiet">
                      Skip
                    </Button>
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-8 font-ui text-xs text-ink-muted">
                    off
                  </span>
                  <Button disabled>Begin reading</Button>
                  <Button disabled variant="secondary">
                    Not yet
                  </Button>
                </div>
              </div>
            </Both>
          </Section>

          <Section
            id="switches"
            title="Switches"
            note="Segmented: one choice from a few, as a radiogroup with arrow keys. sm and md sit in bars and menus; lg (44px) stands alone; fluid sizes to the text around it (a card's foot); icon for the theme."
            height={320}
          >
            <Both>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-10 font-ui text-xs text-ink-muted">
                    lg
                  </span>
                  <SwitchSample size="lg" options={["Explorer", "Scholar"]} />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-10 font-ui text-xs text-ink-muted">
                    md
                  </span>
                  <SwitchSample options={["Compact", "Normal", "Relaxed"]} />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-10 font-ui text-xs text-ink-muted">
                    sm
                  </span>
                  <SwitchSample size="sm" options={["BSB", "KJV"]} />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-10 font-ui text-xs text-ink-muted">
                    icon
                  </span>
                  <ThemeToggle />
                </div>
              </div>
            </Both>
          </Section>

          <Section
            id="filters"
            title="Filter pills"
            note="FilterPill: turns a filter or a layer on and off; several can be on, or none. Ink when on, with an optional count. sm (28px) in the Atlas timeline; md (36px) on browse pages and the Atlas bar; lg (44px) where the filter is the page's main control. One choice that is always set → Segmented instead."
            height={260}
          >
            <Both>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-10 font-ui text-xs text-ink-muted">
                    lg
                  </span>
                  <FilterSample
                    size="lg"
                    options={[
                      ["All", 42],
                      ["Highlights", 30],
                      ["Notes", 12],
                    ]}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-10 font-ui text-xs text-ink-muted">
                    md
                  </span>
                  <FilterSample
                    options={[
                      ["People", 18],
                      ["Places", 24],
                      ["Objects", 7],
                    ]}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="w-10 font-ui text-xs text-ink-muted">
                    sm
                  </span>
                  <FilterSample
                    size="sm"
                    options={[["Exodus"], ["Return from exile"]]}
                  />
                </div>
              </div>
            </Both>
          </Section>

          <Section
            id="progress"
            title="Progress bars"
            note="ProgressBar: how far along. Ink for how far through a book, a path or a review; gilt for the way to an award (a level, a deck, a book's seal). md (6px) stands on its own; sm (4px) sits under a line of text; xs (2px) is the hairline under a count caption (muted, as MetaBar) or a playing clip (live; inverse over a dark scene). A start can keep a sliver showing. The read-along ring and the test's answer strip are their own controls."
            height={240}
          >
            <Both>
              <div className="space-y-4">
                <div className="grid grid-cols-[6rem_minmax(0,16rem)] items-center gap-3">
                  <span className="font-ui text-xs text-ink-muted">
                    md · ink
                  </span>
                  <ProgressBar value={40} label="Ideas read" />
                </div>
                <div className="grid grid-cols-[6rem_minmax(0,16rem)] items-center gap-3">
                  <span className="font-ui text-xs text-ink-muted">
                    md · gilt
                  </span>
                  <ProgressBar
                    value={70}
                    tone="gilt"
                    label="Progress to level 4"
                  />
                </div>
                <div className="grid grid-cols-[6rem_minmax(0,16rem)] items-center gap-3">
                  <span className="font-ui text-xs text-ink-muted">
                    sm · ink
                  </span>
                  <ProgressBar value={3} max={12} size="sm" />
                </div>
                <div className="grid grid-cols-[6rem_minmax(0,16rem)] items-center gap-3">
                  <span className="font-ui text-xs text-ink-muted">
                    sm · gilt, a start
                  </span>
                  <ProgressBar
                    value={1}
                    max={80}
                    tone="gilt"
                    size="sm"
                    min={2}
                  />
                </div>
                <div className="grid grid-cols-[6rem_minmax(0,16rem)] items-center gap-3">
                  <span className="font-ui text-xs text-ink-muted">
                    xs · muted
                  </span>
                  <ProgressBar value={3} max={12} size="xs" tone="muted" />
                </div>
                <div className="grid grid-cols-[6rem_minmax(0,16rem)] items-center gap-3">
                  <span className="font-ui text-xs text-ink-muted">
                    xs · ink, live
                  </span>
                  <ProgressBar value={0.4} max={1} size="xs" live />
                </div>
                <div className="grid grid-cols-[6rem_minmax(0,16rem)] items-center gap-3 rounded-sm bg-black/85 p-2">
                  <span className="font-ui text-xs text-white/70">
                    xs · inverse
                  </span>
                  <ProgressBar
                    value={0.6}
                    max={1}
                    size="xs"
                    tone="inverse"
                    live
                  />
                </div>
              </div>
            </Both>
          </Section>

          <Section
            id="tooltips"
            title="Tooltips"
            note="Myrtle's one tooltip, in place of the browser's title: TipLayer, mounted once in the root layout, shows it for anything with data-tip (data-tip-note for a quieter second line). Two looks, kept from the tooltips it replaced: panel (default), the light card the graphs used; ink (data-tip-tone=&quot;ink&quot;), the dark label an uncollected card shows. Tip wraps a bare icon. Portaled to <body>, above (below at the top of the screen), inside the screen at the sides. Hover or focus the lock, the ink word or a bar. Entity chips keep their own rich preview card."
            height={140}
          >
            <Both>
              <Tip
                focusable
                text="Finish “The door opens” and stamp it to open this side path"
                className="mb-3 text-ink-muted"
              >
                <Lock aria-hidden className="size-4" />
              </Tip>
              <Tip
                focusable
                tone="ink"
                text="The Letters"
                note="Not collected yet. Read every page of this key idea to collect the card."
                className="mb-3 ml-4 font-ui text-sm text-ink"
              >
                Ink
              </Tip>
              <ol className="flex h-16 max-w-80 items-end gap-[2px] border-b border-rule">
                {[3, 7, 5, 9, 2, 6, 8, 4, 1, 5, 7, 3].map((w, i) => (
                  <li key={i} className="flex h-full min-w-0 flex-1 items-end">
                    <span
                      tabIndex={0}
                      data-tip={`Chapter ${i + 1}`}
                      data-tip-note={`${w * 100} words`}
                      className="block w-full rounded-t-[3px] bg-ink-muted/45 hover:bg-ink focus-visible:bg-ink"
                      style={{ height: `${w * 10}%` }}
                    />
                  </li>
                ))}
              </ol>
            </Both>
          </Section>

          <Section
            id="small"
            title="Links, draft badge, loading"
            note="link-underline (globals.css): the one text link, a quiet underline that darkens on hover; muted links add hover:text-ink. DraftBadge: the one mark for work shipped as a draft. Loading: the one loading line; a page-level one holds a screen's height so nothing jumps."
            height={170}
          >
            <Both>
              <div className="space-y-4 font-ui text-sm">
                <p>
                  Read{" "}
                  <a href="#small" className="link-underline">
                    why the Bible tells hard stories
                  </a>
                  .
                </p>
                <p className="type-headline-s">
                  Tone, by a word list <DraftBadge className="ml-1" />
                </p>
                <Loading what="your progress" inline />
              </div>
            </Both>
          </Section>

          <Section
            id="skeletons"
            title="Loading skeletons"
            note="Quiet blocks in the shape of what is coming, so nothing jumps when it lands. Ink at 6% (10% on ink) with a slow 1.6s breath, still under reduced motion. Hidden for the first 150ms so fast loads never flash; once shown, held 300ms (useSkeletonDone). Screen readers hear one line, as Loading does."
            height={900}
          >
            <SkeletonSamples />
          </Section>

          <Section
            id="close"
            title="Close button"
            note="CloseButton: the one X that closes, dismisses or clears on parchment. sm (32px) in a header row or a field; md (44px) in the corner of a toast, sheet or card. Modals on the ink dim keep ModalClose; the picture lightbox keeps its white X."
            height={140}
          >
            <Both>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <CloseButton label="Close (sm)" />
                  <span className="font-ui text-xs text-ink-muted">sm</span>
                </div>
                <div className="flex items-center gap-2">
                  <CloseButton label="Close (md)" size="md" />
                  <span className="font-ui text-xs text-ink-muted">md</span>
                </div>
              </div>
            </Both>
          </Section>

          <Section
            id="side-sketch"
            title="Side sketch"
            note="SideSketch: a quiet footer page beside a tall sketch (848 by 1264). The page keeps the left column, so its first action stays high; the sketch sits on the right on wide screens and is hidden on phones. Keep Myrtle free, How we built this, Our sources, Roadmap and Report a problem use it. Not on busy pages such as Generated art."
            height={360}
          >
            <SideSketch src="/art/covers/sketch/hill-town.webp" alt="">
              <h3 className="font-reading text-3xl font-medium">
                A footer page
              </h3>
              <p className="mt-3 max-w-prose font-reading text-lg text-ink-muted">
                The page reads on the left. On a wide screen the sketch sits on
                the right; on a phone it is gone.
              </p>
            </SideSketch>
          </Section>

          <Section
            id="back-to-top"
            title="Back to top"
            note="BackToTop: one for the whole site, in the site layout. It shows on a long page (at least 4 screens tall) once the reader is 1.5 screens down, at the foot of the screen, right, opposite the Continue pill. BACK_TO_TOP_OFF in back-to-top.tsx lists pages it stays off, each with why. The chapter reader has its own layout and never gets it."
            height={100}
          >
            <Both>
              <BackToTop demo />
            </Both>
          </Section>

          <Section
            id="kofi"
            title="Ko-fi button"
            note="KofiButton: the one way to tip, on Keep Myrtle free (/support). Primary lg, opens ko-fi.com/myrtlebible in a new tab and counts one kofi_click. Never in the reader."
            height={120}
          >
            <Both>
              <KofiButton />
            </Both>
          </Section>

          <Section
            id="support-note"
            title="Support note"
            note="SupportNote: one quiet line under the caption of a finished book's stamp or a walked path, never a popup. Rules in lib/support-note.ts: 7 days of use, once in 30, never on a chapter page or while audio plays. Not now hides it 90 days, I have tipped a year."
            height={120}
          >
            <div className="rounded-lg bg-ink px-6 pb-6 text-center">
              <SupportLine from="book-end" />
            </div>
          </Section>

          <Section
            id="panels"
            title="Panels"
            note="One box in three tones (lib/ui.ts); padding is the caller's. Raised: a thing on the page, such as a card, a quiz, a disclosure or a map frame (CARD is raised with space-5 padding). Inset: a quiet box inside a page or card, such as the hard-chapter note or the path bridge. Floating: anything over the page, such as popovers, hover cards, the Atlas docks and the welcome. Over a map a floating panel may go glassy (bg /95 and a blur)."
            height={260}
          >
            <Both>
              <div className="flex flex-wrap items-start gap-4 font-ui text-sm">
                {(
                  [
                    ["Raised", PANEL_RAISED, "A card, a quiz, a disclosure."],
                    ["Inset", PANEL_INSET, "A note inside the flow."],
                    ["Floating", PANEL_FLOATING, "A popover or hover card."],
                  ] as const
                ).map(([name, cls, says]) => (
                  <div key={name} className={cn(cls, "w-52 p-4")}>
                    <p className="type-kicker text-ink">{name}</p>
                    <p className="mt-1 text-ink-muted">{says}</p>
                  </div>
                ))}
              </div>
            </Both>
          </Section>

          <Section
            id="toasts"
            title="Welcome & award toasts"
            note="Each button fires the real card in this page's corner, with its rise, timer and fade out. Pick an era to see the sketch an award earned there wears."
          >
            <ToastSpecimens />
          </Section>

          <Section
            id="review-states"
            title="Review states"
            note="Each link opens its page as that reader (content/dev/review-states.json, applied by /tfl/state?preset=<name>&to=<path>; join names with commas to layer them). Your own progress and settings are set aside first; the strip below then heads every page until Back to my own reading puts them back exactly. Dev and review builds only."
            height={560}
          >
            <div className="space-y-(--space-4)">
              <ReviewStateBarView names={["Passport half", "Nudity off"]} />
              <PresetList />
            </div>
          </Section>

          <h2
            id="group-1"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            Everywhere: in the text
          </h2>

          <Section
            id="chips"
            title="Entity chips & certainty"
            note="Hover or focus a chip for its preview. Certainty is shown by icon and border style, never by color."
          >
            <Both>
              <div className="flex flex-wrap gap-2">
                {ENTITIES.map((e) => (
                  <EntityChip key={e.id} entity={e} />
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-2">
                {CERTAINTY_LEVELS.map((l) => (
                  <CertaintyBadge key={l} level={l} />
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {CERTAINTY_LEVELS.map((l) => (
                  <CertaintyBadge key={l} level={l} compact />
                ))}
              </div>
              <div className="mt-8">
                <SourcesList sources={SOURCES} />
              </div>
            </Both>
          </Section>

          <Section
            id="hover-cards"
            title="Hover cards"
            note="Every marked word in prose opens a card on hover or focus, and a sheet on tap: people and places (MentionChip, from the glossary), Then & Now words (ThenNowChip), and dates (DateChip, with how long ago). All share ChipHoverCard; the reader picks how they are marked in Reading settings."
            height={220}
          >
            <Both>
              {(t) => (
                <div className="max-w-prose space-y-(--space-3) type-read">
                  <p>{hover(t)[0]}</p>
                  <p>
                    <DatedText text="The book is set in the days of the judges, about 1100 BC." />
                  </p>
                </div>
              )}
            </Both>
          </Section>

          <Section
            id="speech"
            title="Words of God and Jesus; key phrases"
            note="Inside scripture, the words of God (authored spans on a quote) and of Jesus (the BSB's own markup) are semibold in --speech, a gold that passes 4.5:1 as body text (7:1 in high contrast). A legend sits by the gold wherever it shows. In our own prose, one **key phrase** per idea is semibold in ink."
          >
            <Both>
              <div className="space-y-6">
                {SPEECH_QUOTES.map((q) => (
                  <QuoteBlock
                    key={q.ref}
                    className="max-w-[var(--read-measure)]"
                    quote={{ ...q, segments: quoteSegments(q) }}
                  />
                ))}
                <div className="prose-myrtle">
                  <p>
                    <ProseText segments="God speaks, and the world comes to be. The first chapter of the Bible is built on **a voice that makes things**, one day at a time." />
                  </p>
                </div>
              </div>
            </Both>
          </Section>

          <Section
            id="quotes"
            title="Where a quote names itself"
            note="A short quote keeps its reference, Listen and the BSB or KJV switch under the words. One of three or more verses, or over 60 words, and every passage of a set have them in a row above; Go to the book, the note and the key to the gold stay below. The quote decides (lib/quote-caption.ts)."
          >
            <Both>
              <div className="max-w-(--read-measure) space-y-(--space-6)">
                {QUOTE_SETS.map((refs) => (
                  <QuoteStack
                    key={refs[0]}
                    quotes={refs.flatMap((r) => passageQuote(r) ?? [])}
                  />
                ))}
              </div>
            </Both>
          </Section>

          <Section
            id="dropcaps"
            title="Drop caps"
            note="Plain (IM Fell French Canon) for content openers; illuminated, with the myrtle sprig and gilded flower, for chapter-level openers only."
          >
            <Both>
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
                <div className="prose-myrtle">
                  <p className="mb-2 font-ui text-xs font-semibold tracking-widest text-ink-muted uppercase">
                    Plain
                  </p>
                  <DropCapParagraph>
                    Abram was seventy-five years old when the call came to leave
                    his country, his relatives and his father’s house, for a
                    land he had never seen. He went, and the whole story of
                    Israel begins with that departure.
                  </DropCapParagraph>
                </div>
                <div className="prose-myrtle">
                  <p className="mb-2 font-ui text-xs font-semibold tracking-widest text-ink-muted uppercase">
                    Illuminated
                  </p>
                  <DropCapParagraph level="illuminated">
                    Many readers come to the Bible expecting a rulebook and find
                    a family story instead: sixty-six books, written across more
                    than a thousand years, that keep returning to one promise
                    and the people who carried it.
                  </DropCapParagraph>
                </div>
              </div>
              <p className="mt-10 mb-4 font-ui text-xs font-semibold tracking-widest text-ink-muted uppercase">
                The illuminated alphabet
              </p>
              <ul
                aria-label="Illuminated initials, A to Z"
                className="grid grid-cols-3 gap-x-6 gap-y-10 sm:grid-cols-5 2xl:grid-cols-6"
              >
                {Object.keys(SPRIG_PLACEMENT).map((l) => (
                  <li key={l} className="prose-myrtle min-h-32 pt-4 pl-6">
                    <DropCapParagraph level="illuminated">{l}</DropCapParagraph>
                  </li>
                ))}
              </ul>
              <p className="mt-10 mb-4 font-ui text-xs font-semibold tracking-widest text-ink-muted uppercase">
                Medallions without a painting yet
              </p>
              <ul
                aria-label="Stand-in medallions, by kind"
                className="grid grid-cols-3 gap-4 sm:grid-cols-6"
              >
                {/* never a letter: the alphabet is for drop caps only (Rob, 2026-12-07) */}
                {["person", "place", "concept"].map((k) => (
                  <li key={k} className="flex flex-col items-center gap-2">
                    <PortraitPlaceholder size={96} kind={k} />
                    <PortraitPlaceholder size={48} kind={k} />
                    <span className="font-ui text-xs text-ink-muted">{k}</span>
                  </li>
                ))}
              </ul>
            </Both>
          </Section>

          <Section
            id="portraits"
            title="Portraits"
            note="Approved reference art, circle-cropped by scripts/assets/crop-portraits.ts. Medallion (full painting) at 72px and up; face-centred bust below; the face alone at 40px and under."
          >
            <Both>
              <div className="flex flex-wrap gap-6">
                {portraits.slice(0, 6).map((p) => (
                  <figure
                    key={p.id}
                    className="flex flex-col items-center gap-2"
                  >
                    <Portrait
                      id={p.id}
                      size={112}
                      alt={`Illustration: ${p.id}`}
                    />
                    <figcaption className="font-ui text-xs text-ink-muted capitalize">
                      {p.id}
                    </figcaption>
                  </figure>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap items-end gap-4">
                {portraits.slice(0, 4).map((p) => (
                  <span key={p.id} className="flex items-end gap-2">
                    <Portrait id={p.id} size={48} accentRing />
                    <Portrait id={p.id} size={32} />
                    <Portrait id={p.id} size={20} ring={false} />
                  </span>
                ))}
              </div>
            </Both>
          </Section>

          <Section
            id="scenes"
            title="Hero scenes"
            note="16:9 paintings, one or more per era. scripts/assets/process-scenes.ts turns the cream canvas into transparency, so the brushed edges fade into either theme. Opening screen: the promise and first choice beside 2–3 scenes that crossfade with a slow Ken Burns; reduced motion shows one still."
          >
            <h3 className="mb-3 font-ui text-sm font-semibold">
              Opening screen
            </h3>
            <Hero as="h2" contained />

            <h3 className="mt-12 mb-3 font-ui text-sm font-semibold">
              Era header (band crop around each scene&rsquo;s focus)
            </h3>
            <Both>
              <p className="font-ui text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-muted uppercase">
                Era · Exodus
              </p>
              <SceneVignette
                id="scene-red-sea"
                variant="band"
                sizes="(min-width: 80rem) 44rem, 100vw"
                className="mt-2"
              />
              <h4 className="mt-3 font-reading text-3xl font-medium">
                Out of Egypt
              </h4>
            </Both>

            <h3 className="mt-12 mb-3 font-ui text-sm font-semibold">
              A sample of {scenes.length} scenes; all are on{" "}
              <Link
                href="/generated-art"
                className="underline underline-offset-4"
              >
                /generated-art
              </Link>
            </h3>
            <Both>
              <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                {scenes.slice(0, 4).map((s) => (
                  <div key={s.id}>
                    <SceneVignette
                      id={s.id}
                      sizes="(min-width: 80rem) 22rem, (min-width: 40rem) 50vw, 100vw"
                      caption={false}
                    />
                    <p className="mt-1 font-ui text-xs">
                      <span className="font-semibold">{s.title}</span>{" "}
                      <span className="text-ink-muted">
                        · {s.era ? eraLabel(s.era) : "home door"} ·{" "}
                        {s.refs.join("; ")} · calm: {s.calm}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </Both>
          </Section>

          <Section
            id="idea-cards"
            title="Idea cards"
            note="One point per card: each paragraph, each quote, then 'Go further'. A deck under md and in the Paged layout, a stack otherwise. Card n takes tile n, else a tagged portrait, never the same image twice; a card without one is still complete. Placeholder tiles."
          >
            {withArt && (
              <Both>
                {(t) => (
                  <IdeaCards
                    idea={withArt.idea}
                    art={{
                      tiles: CARD_TILES,
                      portrait: fallbackPortrait(withArt.entities),
                    }}
                    sources={withArt.sources}
                    idPrefix={`design-${t}-art`}
                  />
                )}
              </Both>
            )}
            {noArt && (
              <div className="mt-8">
                <Both>
                  {(t) => (
                    <IdeaCards
                      idea={noArt.idea}
                      art={{ tiles: [] }}
                      sources={noArt.sources}
                      idPrefix={`design-${t}-plain`}
                    />
                  )}
                </Both>
              </div>
            )}
          </Section>

          <h2
            id="group-2"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            Book & era pages
          </h2>

          <Section
            id="library"
            title="The library"
            note="The Bible's books on their shelf, the reading desk with what to pick up next, and the way into the paths (CoverFan, ReadingDesk, BibleNumbers, PathChoiceCard). Live, so it is always current."
            height={120}
          >
            <ScreenSpecimen
              label="The library"
              screens={[{ id: "read", label: "Library", src: "/read" }]}
            />
          </Section>

          <Section
            id="book-page"
            title="Book page"
            note="A book's own page: its cover and credits, where its story moves, its era's atlas, what happened elsewhere at the time, the book test and the way to the next book (BookCredits, EraAtlas, ElsewhereMap, BookTestPanel, SectionNav). Live; here Ruth."
            height={120}
          >
            <ScreenSpecimen
              label="Book page"
              screens={[{ id: "ruth", label: "Ruth", src: "/read/ruth" }]}
            />
          </Section>

          <Section
            id="era-page"
            title="Era front door"
            note="An era's overview: its cover, its books and their decks, its atlas, and the world around it (EraDecks, EraAtlas, ElsewhereMap). Live; here the Conquest and Judges."
            height={120}
          >
            <ScreenSpecimen
              label="Era front door"
              screens={[
                {
                  id: "judges",
                  label: "Conquest & Judges",
                  src: "/eras/conquest-judges",
                },
              ]}
            />
          </Section>

          <Section
            id="echoes"
            title="Echoes"
            note="Where one book echoes in another, each pair side by side, with the swap to turn the pair round (SwapBook) and a bookmark on each passage to save it to the journal with a note (SaveEchoButton, EchoNote). Live; here Ruth and Genesis."
            height={120}
          >
            <ScreenSpecimen
              label="Echoes"
              screens={[
                {
                  id: "genesis",
                  label: "Ruth · Genesis",
                  src: "/read/ruth/echoes/genesis",
                },
              ]}
            />
          </Section>

          <Section
            id="rolodex"
            title="Rolodex"
            note="Rolodex: every book, or every era, on a line that turns. The current one sits in the middle with its picture; its neighbours fall away to each side. Drag, scroll or use the arrows to turn it; tap one to go. Books under a book's cover; eras in the frosted pill on an era's front door."
            height={300}
          >
            <Both>
              <div className="space-y-(--space-6)">
                <div>
                  <p className="mb-2 font-ui text-xs text-ink-muted">
                    Books (on Ruth)
                  </p>
                  <Rolodex
                    items={books}
                    current={Math.max(
                      0,
                      books.findIndex((b) => b.id === "ruth"),
                    )}
                    kind="book"
                  />
                </div>
                <div className="max-w-[30rem]">
                  <p className="mb-2 font-ui text-xs text-ink-muted">
                    Eras (on the Judges)
                  </p>
                  <Rolodex
                    items={eras}
                    current={Math.max(
                      0,
                      eras.findIndex((e) => e.id === ruthFound?.storyPlace),
                    )}
                    kind="era"
                  />
                </div>
              </div>
            </Both>
          </Section>

          <Section
            id="jumps"
            title="Jump menus"
            note="The popover navs, one pill (JUMP_PILL) and one placement (useEdgeAware, edge-aware.ts). ChapterSheet: the Chapters pill and sheet, on a book page (BookJump) and in the reader (ChapterJump, after BSB/KJV). Open Chapters, then tap the book's name at the top to turn the menu into every book, under the nine sections, and jump to another book's chapters. BookJump adds Key ideas. ChapterJumps: in-page chapter links (the Echoes page), a row of pills that folds what won't fit into More."
            height={240}
          >
            <Both>
              {(t) => (
                <div className="flex flex-wrap items-start gap-x-(--space-6) gap-y-(--space-5)">
                  {ruth && (
                    <div>
                      <p className="mb-2 font-ui text-xs text-ink-muted">
                        BookJump
                      </p>
                      <BookJump
                        book={ruth.id}
                        osis={ruth.osis}
                        name={ruth.title}
                        parts={ruth.parts.map((p) => ({
                          title: p.title,
                          ideas: p.stories.map((st) => ({
                            id: st.id,
                            title: st.title,
                            href: ideaHref(ruth.id, st.id),
                          })),
                        }))}
                        scope={`-${t}`}
                      />
                    </div>
                  )}
                  <div>
                    <p className="mb-2 font-ui text-xs text-ink-muted">
                      ChapterJump (reading mode: books and chapters)
                    </p>
                    <ChapterJump
                      osis="Ruth"
                      chapter={1}
                      name="Ruth"
                      scope={`-${t}`}
                    />
                  </div>
                  <div className="min-w-64 flex-1">
                    <p className="mb-2 font-ui text-xs text-ink-muted">
                      ChapterJumps
                    </p>
                    <ChapterJumps
                      label="Genesis"
                      chapters={[1, 2, 3, 6, 12, 15, 22, 28, 37, 50]}
                    />
                  </div>
                </div>
              )}
            </Both>
          </Section>

          <Section
            id="story-moves"
            title="Where the story moves"
            note="TrailMap: the place each chapter names most, in order, on the era's map, with why the story moves there and what happens. A still until opened; full screen walks it one stop at a time. On a book page when its trail is written (Genesis so far)."
            height={560}
          >
            {walk && walk.length > 0 && genesis ? (
              <TrailMap
                stops={walk}
                era={genesis.storyPlace as EraId}
                year={BORDER_YEARS[genesis.storyPlace as EraId]}
                atlasHref={`/atlas?era=${genesis.storyPlace}`}
                still={trailStill(genesis.id, walk)}
              />
            ) : (
              <p className="font-ui text-sm">No trail written yet.</p>
            )}
          </Section>

          <Section
            id="quiz"
            title="Quiz states"
            note="No green or red: fill, weight, icon and strike-through carry right and wrong."
          >
            <Both>
              <p className="mb-3 font-reading text-lg">Where was Ruth from?</p>
              <div className="max-w-md space-y-2">
                <QuizChoice
                  letter="A"
                  label="Bethlehem"
                  state="idle"
                  lively={false}
                />
                <QuizChoice
                  letter="B"
                  label="Moab"
                  state="selected"
                  lively={false}
                />
                <QuizChoice
                  letter="C"
                  label="Egypt"
                  state="incorrect"
                  lively={false}
                />
                <QuizChoice
                  letter="D"
                  label="Moab"
                  state="revealed"
                  lively={false}
                />
                <QuizChoice
                  letter="E"
                  label="Moab"
                  state="correct"
                  lively={false}
                />
              </div>
            </Both>
          </Section>

          <Section
            id="reflection"
            title="Guided reflection"
            note="At the end of an arc (5 questions) or a book (8), then Any other thoughts?. The reader can switch to a blank page. Every box is optional; answers are dated, and a later read stacks a new answer over the old one. Saving here does nothing."
            height={900}
          >
            <RuthReflection />
          </Section>

          <h2
            id="group-3"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            Reading mode
          </h2>

          <Section
            id="reading-mode"
            title="Reading mode"
            note="The Bible reader, full screen: the text with its read-along, the chapter panel beside it on a desk and in a sheet on a phone. Live, so it is always current."
            height={120}
          >
            <ScreenSpecimen
              label="Reading mode"
              screens={[{ id: "ruth", label: "Ruth 1", src: "/bible/ruth/1" }]}
            />
          </Section>

          <Section
            id="aa"
            title="Reading settings"
            note="The reader's panel, as it shows in the My Journey menu and on the My Journey page. Settings are saved on this device and apply to every ReadingSurface at once; change anything and both panels below update."
          >
            <div className="mb-6 max-w-sm rounded-2xl border border-rule bg-surface-raised p-4 font-ui text-sm">
              <ReadingSettingsControls />
            </div>
            <Both>
              <ReadingSurface>
                <div className="prose-myrtle">
                  <DropCapParagraph>
                    In the days when the judges ruled, a famine came on the
                    land, and a family from Bethlehem crossed the Jordan to wait
                    it out in Moab. Ten years later only the women were left,
                    and Naomi set out for home with nothing but a
                    daughter-in-law who would not let her go alone.
                  </DropCapParagraph>
                  <p>
                    A second paragraph, to show line spacing, alignment and
                    hyphenation at the chosen settings. Justified text turns
                    hyphenation on, so long words break at the edge instead of
                    leaving gaps.
                  </p>
                </div>
                <QuoteBlock
                  className="mt-6 max-w-[var(--read-measure)]"
                  quote={IDEA.quotes[0].quote}
                  alternate={IDEA.quotes[0].alternate}
                />
              </ReadingSurface>
            </Both>
          </Section>

          <h2
            id="group-4"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            Key idea
          </h2>

          <Section
            id="idea-page"
            title="Key idea page"
            note="The whole idea on one page, to read, review and print: how to start it, its text, verses, passage, claims and questions, then the ideas either side (IdeaStart, PrintButton, QuoteStack plain, ReadItInScripture, Disclosure row, IdeaNeighbour, PathBridge). Live; here Ruth's Boaz notices."
            height={120}
          >
            <ScreenSpecimen
              label="Key idea page"
              screens={[
                {
                  id: "boaz",
                  label: "Boaz notices",
                  src: "/read/ruth/boaz-notices",
                },
              ]}
            />
          </Section>

          <Section
            id="key-ideas"
            title="Key ideas"
            note="A key idea, open: its short pages one at a time under a progress bar, then its card, and the questions that level it up. Live, so it is always current; here Ruth's Call me Mara."
            height={120}
          >
            <ScreenSpecimen
              label="Key ideas"
              screens={[
                {
                  id: "mara",
                  label: "Call me Mara",
                  src: "/read/ruth/open/call-me-mara",
                },
              ]}
            />
          </Section>

          <h2
            id="group-5"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            Path
          </h2>

          <Section
            id="path-board"
            title="Path board"
            note="The path as a board: the steps walked and to come, the passport it fills, and the way to its test (PathBoard, PathJourney, PathTestLink). Live; here the Whole Story."
            height={120}
          >
            <ScreenSpecimen
              label="Path board"
              screens={[
                { id: "board", label: "The Whole Story", src: "/path" },
              ]}
            />
          </Section>

          <Section
            id="path-step"
            title="Path step"
            note="One step of a path, full screen: its reading and what goes with it, step by step, ending on the slide that gives its stamp (StampSlide). Live, so it is always current; here the Whole Story's first step."
            height={120}
          >
            <ScreenSpecimen
              label="Path step"
              screens={[
                {
                  id: "beginning",
                  label: "In the beginning",
                  src: "/path/in-the-beginning",
                },
                {
                  id: "stamp",
                  label: "The stop's stamp",
                  src: "/path/flood-and-tower#stamp",
                },
              ]}
            />
          </Section>

          <Section
            id="path-test"
            title="Tests"
            note="A test, full screen over its own backdrop: the questions one at a time, the tally, and the standing it earns (PathTestPage, PathTest, TestBackdrop, TestTally, TierStanding). Live; the Whole Story's test, Ruth's book test and the New Testament's."
            height={120}
          >
            <ScreenSpecimen
              label="Tests"
              screens={[
                { id: "path", label: "Path test", src: "/path/test" },
                { id: "book", label: "Ruth test", src: "/read/ruth/test" },
                {
                  id: "testament",
                  label: "New Testament test",
                  src: "/journey/awards/new-testament/test",
                },
              ]}
            />
          </Section>

          <h2
            id="group-6"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            Atlas
          </h2>

          <Section
            id="atlas-mode"
            title="Atlas mode"
            note="The Atlas, full screen: the map with its pins, the bar and timeline over it, and the panel for a chosen place. Live, so it is always current."
            height={120}
          >
            <ScreenSpecimen
              label="Atlas mode"
              screens={[{ id: "atlas", label: "Atlas", src: "/atlas" }]}
            />
          </Section>

          <Section
            id="atlas-watch"
            title="Atlas watch mode"
            note="Watch: everything but the map fades, letterbox bars close in, and the verse being read runs along the top as a subtitle, the spoken word lit. Offered only while a reading plays; Esc or Leave comes back. Here the frame starts the reading and goes into watch mode by itself once loaded."
            height={120}
          >
            <ScreenSpecimen
              label="Atlas watch mode"
              screens={[
                {
                  id: "atlas",
                  label: "Atlas",
                  src: "/atlas",
                  press: ["Listen to", "Watch"],
                },
              ]}
            />
          </Section>

          <Section
            id="pins"
            title="Atlas pins"
            note="Score: the verses naming a place, plus 4 for each key idea it appears in. Large from 70 (46 places), medium from 15 (80), small below (150). Below zoom 6 the small ones fade and give up their labels, unless focused, a journey stop or named in the moment. A chosen pin fills with ink."
          >
            <Both>
              <div className="flex flex-wrap items-center gap-8 rounded-xl bg-map-land p-6">
                {(
                  [
                    [20, 2, "Jerusalem", "large"],
                    [16, 2, "Hebron", "medium"],
                    [12, 1.5, "Zoar", "small"],
                    [16, 2, "Bethel", "chosen"],
                  ] as const
                ).map(([dot, border, name, kind]) => (
                  <span key={kind} className="flex items-center gap-1">
                    <span
                      aria-hidden
                      className={`block shrink-0 rounded-full border-ink ${kind === "chosen" ? "bg-ink" : "bg-map-land"}`}
                      style={{ width: dot, height: dot, borderWidth: border }}
                    />
                    <span className="rounded-sm px-1 font-ui text-xs leading-5 font-semibold text-ink">
                      {name}
                    </span>
                    <span className="font-ui text-[0.6875rem] text-ink-muted">
                      {kind}
                    </span>
                  </span>
                ))}
              </div>
            </Both>
          </Section>

          <Section
            id="elsewhere"
            title="Elsewhere in the world"
            note="ElsewhereMap, on era and book pages: each event's type mark on a small world map with the Bible's lands ringed, the events listed below with the same marks, and a Kinds of event key above that filters both. Pins that would overlap merge into one with a count, whose card lists them. Events in the Bible's own lands are left out, and no place shows more than two. Tried first: leader lines to cards round the map (too busy), bare dots with hover cards (nothing to scan). Here the Kingdom era."
          >
            <ElsewhereMap
              events={elsewhere(ERA_YEARS.kingdom)}
              atlasHref="/atlas?era=kingdom&world=1"
            />
            <p className="mt-6 font-ui text-xs text-ink-muted">
              Event types: one mark each, the same on every surface (EventMark):
              its icon in a diamond; a circle when the Bible names the event; a
              plain ink diamond for a power.
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 font-ui text-sm">
              {EVENT_TYPES.map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <EventMark type={t} size="xs" />
                  {EVENT_TYPE_LABEL[t]}
                </li>
              ))}
              <li className="flex items-center gap-1.5">
                <EventMark type="ruler" bible="Luke 2:1" size="xs" />
                Named in the Bible
              </li>
              <li className="flex items-center gap-1.5">
                <EventMark type="ruler" power size="xs" />A power
              </li>
            </ul>
          </Section>

          <h2
            id="group-7"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            My Journey
          </h2>

          <Section
            id="journey-page"
            title="My Journey page"
            note="The journey: where you are, the passports on their shelf, your marks, your saved echoes (SavedEchoes), the journal's questions and reflections, and what you have used (PassportShelf, AllMarks, LookItUp, JournalQuestions, JournalReflections, UsageAwards). Live, from this browser's own progress."
            height={120}
          >
            <ScreenSpecimen
              label="My Journey page"
              screens={[
                { id: "journey", label: "My Journey", src: "/journey" },
              ]}
            />
          </Section>

          <Section
            id="account"
            title="Account"
            note="AccountPanel (account/account-panel.tsx), the band across the top of Settings, only while accounts are on (src/lib/account/flag.ts). Your medallion and what an account does on the left; signed out, Continue with Google filled on the right, Apple outlined under it, an or rule, then an email-link field (mock B). Signed in: Sign out on the right, Delete my account in its own row, which asks in place. On Settings the progress file is the band's foot. Google's mark keeps its own colours, as Google requires. Buttons here do nothing, but for the used-up invite's code field."
            height={420}
          >
            <Both>
              <States
                label="Account"
                states={[
                  {
                    id: "out",
                    label: "Signed out",
                    node: <AccountSpecimen state="out" />,
                  },
                  {
                    id: "in",
                    label: "Signed in",
                    node: <AccountSpecimen state="in" />,
                  },
                  {
                    id: "confirm",
                    label: "Deleting",
                    node: <AccountSpecimen state="confirm" />,
                  },
                  {
                    id: "invited",
                    label: "Invited",
                    node: <AccountSpecimen state="invited" />,
                  },
                  {
                    id: "used-up",
                    label: "Invite used up",
                    node: <AccountSpecimen state="used-up" />,
                  },
                ]}
              />
            </Both>
          </Section>

          <Section
            id="reading-plan"
            title="Reading plan"
            note="ReadingPlan (progress/reading-plan.tsx), the panel above the Cards row on My Journey, only while accounts are on (mock C). In turn: the five plans with their real minutes a day; the one chosen being set up, how long or minutes a day on the left and what that comes to on the right; then today's reading, what is read of it, the next chapter as the one filled button, and how far the whole plan is. Shown here from made-up progress; nothing presses."
            height={560}
          >
            <Both>
              <ReadingPlanSpecimen paths={planPaths} />
            </Both>
          </Section>

          <Section
            id="journey-header"
            title="Portrait & levels"
            note="PortraitPicker and LevelLine, the top of My Journey: the reader's portrait (press it for their name and every portrait their levels open), their level and place, and the XP to the next. Seventeen levels named for the road's places, each gap 15 XP more than the one before; two or three new portraits a level, named people from level 10, never Jesus or God. After a level up, LevelUp offers its new portraits once, in one slim row."
            height={520}
          >
            <Both>
              <JourneyHeaderSpecimen />
            </Both>
          </Section>

          <Section
            id="books"
            title="Books"
            note="OpeningBook: the one book, on My Journey's shelf and in its row. Leather by the book's spine; read chapters fill the bar. Stamped (Explorer) gives the cover pewter and an open diamond; a Scholar seal gives it bronze, silver or gold and one to three solid diamonds, the stamp or seal itself inside the front cover. Tap the cover to open it."
            height={380}
          >
            <Both>
              <BookSpecimen />
            </Both>
          </Section>

          <Section
            id="book-covers"
            title="Book covers"
            note="BookCover: every book a hardback for the row's fan, the latest on top. Its name in foil with small words for its kind ('the gospel of', 'a letter to the'), a framing for each kind (Law a double rule, History corner diamonds, Wisdom an arch, Prophets bands, Gospels and Acts a cut-corner panel, Letters a stitched edge, Revelation rays) and the era mark from its deck, in the leather of its spine. Being read, the ribbon hangs below; finished, the page edges and foil turn to the metal it won."
            height={420}
          >
            <Both>
              <CoverKindsSpecimen books={coverKinds} />
            </Both>
          </Section>

          <Section
            id="passports"
            title="Passports"
            note="MiniPassport on the shelf: every path a passport, every step a stamp. Its cover takes the path's leather and emblem, and its metal once every step is stamped; a Scholar seal goes on the last page. Open: FlipPassport, the spreads turned like a book."
            height={520}
          >
            <Both>
              <PassportSpecimen />
            </Both>
          </Section>

          <Section
            id="weavings"
            title="Weavings"
            note="DiveWeaving: a deep dive's award. Each sitting finished weaves one band on the loom, with its own sign in the dive's dye; the last takes the cloth off the loom with gold thread; every question right sews on the gold diamond. Here Abraham and Moses at each stage. The signs and dyes are in lib/weaving.ts, and each dive names its own."
          >
            <WeavingSpecimens />
          </Section>

          <Section
            id="decks"
            title="Decks"
            note="DeckShelf: each book's cards bundled behind its card back (the book's painting), set on its section's shelf. Uncollected cards lie face down, collected ones face up; tap a deck to fan it. A sample: Ruth's deck."
            height={520}
          >
            <DeckSpecimen faces={ruthFaces} back={ruthBack} />
          </Section>

          <Section
            id="cards"
            title="Collectible cards"
            note="Face: art, book and arc, title, summary and verse. The gilt edge strengthens with each review the card comes through (0, 1, 3 shown); a card ready for practice carries a quiet ink dot, never red. Back: a ruled card with its title and an invitation."
          >
            <CardSpecimens />
          </Section>

          <Section
            id="awards"
            title="Awards"
            note="BookAward: a book's Explorer stamp, then its Scholar seal by the book test (80% bronze, 90% silver, all right gold). The Bible: BibleAwards, five tiers for the whole Bible, alone in its Wreath, then for each testament, over a stamp for each of its sections, then The Whole Story's seven arcs. Decks: DeckSets, all 66 decks, then each testament's, with a set of decks for each section, drawn as its cards. Paths: PathStamp for each step, PassportSeal for the path test. Habits (days in a row, listening and the rest): AwardBadge in four tiers, on /journey/awards. With hideUnearned (the page's switch) a panel shows only what is earned."
            height={420}
          >
            <Both>
              <AwardSpecimen backs={bookBacks} />
            </Both>
          </Section>

          <Section
            id="celebrations"
            title="Celebrations"
            note="The one lift: the thing won rises off the page, opens to take its stamp or seal, closes in its new metal and is set back where it was. Books, passports and decks share it; on a phone a book or passport is one page, open from the start and set down from it, nothing turning by itself; reduced motion shows the end state. Small wins take a toast instead (below)."
            height={420}
          >
            <CelebrationSpecimen faces={ruthFaces} back={ruthBack} />
          </Section>
          <h2
            id="group-8"
            className="border-t border-rule pt-6 font-ui text-xs tracking-widest text-ink-muted uppercase"
          >
            Reference pages
          </h2>

          <Section
            id="glossary-pages"
            title="Glossary"
            note="The glossary: every person, place and thing, filtered and searched, and one entry's sheet with its rail, stats, callouts, atlas and its place in the wider world (GlossaryBrowser, SheetRail, SheetStats, SheetCallout, SheetAtlas), and a world event's sheet behind an era map's Read more (EventSheetPage). Live; here Bethlehem and the Egypt and Hittite treaty."
            height={120}
          >
            <ScreenSpecimen
              label="Glossary"
              screens={[
                { id: "index", label: "Glossary", src: "/glossary" },
                {
                  id: "bethlehem",
                  label: "Bethlehem",
                  src: "/glossary/place-bethlehem",
                },
                {
                  id: "event",
                  label: "World event",
                  src: "/glossary/event-egyptian-hittite-peace-treaty",
                },
              ]}
            />
          </Section>

          <Section
            id="deep-dive-pages"
            title="Deep dives"
            note="The dives, and one dive: its views, timeline, art, progress line and section ticks, and its finish (DiveViews, DiveTimelineView, DiveArtFigure, DiveProgressLine, SectionTick, DiveFinish), and a sitting's magazine inserts (DiveInsertView, DiveDating, DiveTree, DiveSection). Live; here Abraham."
            height={120}
          >
            <ScreenSpecimen
              label="Deep dives"
              screens={[
                { id: "index", label: "Deep dives", src: "/deep-dives" },
                { id: "abraham", label: "Abraham", src: "/deep-dives/abraham" },
                {
                  id: "abraham-sitting",
                  label: "A sitting",
                  src: "/deep-dives/abraham/the-world",
                },
              ]}
            />
          </Section>

          <Section
            id="beyond-room"
            title="A room in Beyond"
            note="A museum room as a shadowbox: layers that slide past each other as you drag, things to tap, and doors (Shadowbox). Here Paul's rented house: its wall and front edge (BackWall, FrontEdge), its doors (WayOut, ShutDoor) and its three exhibits (ChainArt, DoorArt, QuestionArt). Live."
            height={120}
          >
            <ScreenSpecimen
              label="A room in Beyond"
              screens={[
                {
                  id: "rented-house",
                  label: "Paul's rented house",
                  src: "/beyond/rooms/rented-house",
                },
              ]}
            />
          </Section>

          <Section
            id="reference-pages"
            title="Sources, sounds & art"
            note="The pages behind the credits: every source (SourcesBrowser), every sound (SoundLibrary) and every generated picture (ScenePreview). Live."
            height={120}
          >
            <ScreenSpecimen
              label="Sources, sounds & art"
              screens={[
                { id: "sources", label: "Sources", src: "/sources" },
                { id: "sounds", label: "Sounds", src: "/sounds" },
                { id: "art", label: "Generated art", src: "/generated-art" },
              ]}
            />
          </Section>

          <Section
            id="gospel-pages"
            title="Four Gospels, Bible timeline & chapters"
            note="The hub's six cards (GospelPicture, then OpenCue, the Open → every clickable card ends with), one question's page (Marked, Accounts, Views, HowWeKnow), the eras in order, and a chapter with Myrtle's words around its text (ChapterRefresher above, closed; ChapterAround below, opening on In short). Live."
            height={120}
          >
            <ScreenSpecimen
              label="Four Gospels & Bible timeline"
              screens={[
                { id: "hub", label: "Four Gospels", src: "/four-gospels" },
                {
                  id: "question",
                  label: "One question",
                  src: "/four-gospels/temple",
                },
                { id: "timeline", label: "Bible timeline", src: "/eras" },
                { id: "chapter", label: "A chapter", src: "/bible/gen/22" },
              ]}
            />
          </Section>
        </div>
      </div>
    </main>
  );
}

/** Abraham's and Moses' weavings at each stage, drawn from a made-up standing. */
function WeavingSpecimens() {
  const views = ["abraham", "moses"].flatMap((id) => {
    const dive = visibleDive(id);
    return (dive && diveWeaving(dive)) ?? [];
  });
  return (
    <div className="grid max-w-4xl gap-y-10">
      {views.map((view) => {
        const n = view.sittings.length;
        const stage = (done: number, diamond = false) => ({
          finished: view.sittings.map((_, i) => i < done),
          done,
          total: n,
          offLoom: done === n,
          diamond,
          begun: done > 0,
        });
        const stages = [
          ["Not started", stage(0)],
          [`2 of ${n} sittings`, stage(2)],
          ["Every sitting finished", stage(n)],
          ["Every question right", stage(n, true)],
        ] as const;
        return (
          <ul
            key={view.id}
            className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 md:gap-x-8"
          >
            {stages.map(([label, standing]) => (
              <li key={label}>
                <DiveWeaving view={view} standing={standing} />
                <p className="mt-2 text-center font-ui text-sm text-ink-muted">
                  {label}
                </p>
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}

/** One of each kind of award toast, from real stations and art where there is some. */
function ToastSpecimens() {
  const station = journeyStations().find((s) => s.portrait);
  const base = { placeholder: "", href: "/journey" };
  const moments = [
    {
      label: "Station",
      moment: {
        ...base,
        keys: ["demo:station"],
        overline: `Station ${station?.order ?? 2} reached`,
        title: station?.place ?? "Canaan",
        text: `${station?.headline ?? "Abram arrives in the land"}. You travel on as a ${station?.traveler ?? "pilgrim"}.`,
        portrait: station?.portrait,
      },
    },
    {
      label: "Book award",
      moment: {
        ...base,
        keys: ["demo:book"],
        overline: "New award",
        title: "Genesis",
        text: "You read every chapter of Genesis.",
        bookmark: { book: "Genesis", label: "Genesis" },
      },
    },
    {
      label: "Book seal",
      moment: {
        ...base,
        keys: ["demo:seal"],
        overline: "New seal",
        title: "Ruth",
        text: "Gold on the Ruth test.",
        bookmark: { book: "Ruth", label: "Ruth", tier: "gold" as const },
      },
    },
    {
      label: "Badge",
      moment: {
        ...base,
        keys: ["demo:badge"],
        overline: "Badge, level 1 of 4",
        title: "A first highlight",
        greeting: "Well done, Rob.",
        text: "A highlight says: this one mattered. Readers have long marked their Bibles by hand, underlining a verse to find it again.",
        href: "/journey/awards",
      },
    },
    {
      label: "Card",
      moment: {
        ...base,
        keys: ["demo:card"],
        overline: "Card collected",
        title: "A good world",
        text: "It's in your collection now. Answer its questions again later to keep it strong.",
        href: "/journey/cards",
        linkLabel: "See your cards",
      },
    },
    {
      label: "Device note",
      moment: {
        ...base,
        keys: ["demo:device"],
        overline: "Your progress",
        title: "Saved in this browser",
        text: "Your progress lives here, on this device. Download a copy to move it to another.",
        icon: "device" as const,
        href: "/journey/settings",
        linkLabel: "Download a copy",
      },
    },
    {
      label: "Explorer or Scholar",
      moment: {
        ...base,
        keys: ["demo:choice"],
        overline: "Your first award",
        title: "How would you like to go on?",
        text: "Explorer: read and listen freely, and answer questions when you like. Scholar: answer a chapter's questions to pass it. You can switch any time in the My Journey menu.",
        choice: true as const,
      },
    },
  ];
  return (
    <ToastDemo
      moments={moments}
      art={{
        welcome: (
          <Portrait
            id="placeholder-theme-promise"
            size={56}
            variant="medallion"
            alt=""
            ring={false}
          />
        ),
        story: (
          <Portrait
            id="placeholder-theme-discipleship"
            size={44}
            variant="medallion"
            alt=""
          />
        ),
        look: (
          <Portrait
            id="placeholder-theme-nations"
            size={44}
            variant="medallion"
            alt=""
          />
        ),
      }}
    />
  );
}

function CardSpecimens() {
  const faces = cardFaces().map(displayFace);
  const face = faces.find((f) => f.image) ?? faces[0];
  const plain = faces.find((f) => !f.image && f !== face);
  if (!face) return <p className="font-ui text-sm">No card faces yet.</p>;
  const one = (node: ReactNode) => (
    <Both>
      <div className="max-w-sm">{node}</div>
    </Both>
  );
  return (
    <States
      label="Card"
      initial="new"
      states={[
        {
          id: "locked",
          label: "Not collected",
          node: one(
            <CollectibleCard face={face} collected={false} heading="h4" />,
          ),
        },
        {
          id: "new",
          label: "Collected",
          node: one(
            <CollectibleCard face={face} collected strength={0} heading="h4" />,
          ),
        },
        {
          id: "once",
          label: "Reviewed once",
          node: one(
            <CollectibleCard face={face} collected strength={1} heading="h4" />,
          ),
        },
        {
          id: "strong",
          label: "Reviewed 3 times",
          node: one(
            <CollectibleCard face={face} collected strength={3} heading="h4" />,
          ),
        },
        {
          id: "practice",
          label: "Ready to practise",
          node: one(
            <CollectibleCard
              face={face}
              collected
              strength={1}
              practice
              heading="h4"
            />,
          ),
        },
        ...(plain
          ? [
              {
                id: "plain",
                label: "No art",
                node: one(
                  <CollectibleCard
                    face={plain}
                    collected
                    strength={0}
                    heading="h4"
                  />,
                ),
              },
            ]
          : []),
      ]}
    />
  );
}

/** Ruth 2's arc reflection, in each of its states. */
function RuthReflection() {
  const arc = bookReflectionSets("ruth", "Ruth").arcs.find((a) => a.from === 2);
  return arc ? <ReflectionStates set={arc.set} /> : null;
}
