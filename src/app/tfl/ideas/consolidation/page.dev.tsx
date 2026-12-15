import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BookOpen, X } from "lucide-react";
import { Button } from "@/components/myrtle/button";
import { CARD } from "@/lib/ui";

/** FOCUS_PRIMARY as it was in lib/ui.ts before the review. */
const FOCUS_PRIMARY =
  "inline-flex min-h-11 items-center gap-2 rounded-pill border border-ink bg-ink px-5 type-ui-label text-on-ink shadow-raised";
import { cn } from "@/lib/cn";
import { SegmentedDemo } from "./segmented-demo";

export const metadata: Metadata = {
  title: "Design review: consolidation",
  robots: { index: false },
};

/**
 * The design review of 2026-12-13: each job the site does with more than one
 * recipe, what it looks like today (rebuilt from each file's class strings),
 * and the one recipe recommended. A proposal: nothing live has changed.
 */
type Group = {
  id: string;
  title: string;
  /** How many recipes do this job today. */
  count: string;
  rating: string;
  today: { label: string; where: string; node: ReactNode }[];
  keep: { label: string; node: ReactNode }[];
  change: string;
  /** What has landed so far, with its commit. */
  done?: string;
};

const LINK =
  "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";
const SAMPLE = "Text of a chapter, for scale.";

function Bar({ h, track, p = 0.6 }: { h: string; track: string; p?: number }) {
  return (
    <div className={cn("w-48 overflow-hidden rounded-full", h, track)}>
      <div className="h-full bg-ink" style={{ width: `${p * 100}%` }} />
    </div>
  );
}

function Close({ size }: { size: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full text-ink-muted hover:bg-ink/5",
        size,
      )}
    >
      <X aria-hidden className="size-4" />
    </span>
  );
}

function Diamond({ cls }: { cls: string }) {
  return <span className={cn("inline-block rotate-45", cls)} />;
}

function TierDiamonds({ n, size = 12 }: { n: number; size?: number }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${n * 12} 12`}
      style={{ width: (n * size * 12) / 12, height: size }}
    >
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          d={`M${i * 12 + 6} 1 L${i * 12 + 11} 6 L${i * 12 + 6} 11 L${i * 12 + 1} 6 Z`}
          className="fill-ink"
        />
      ))}
    </svg>
  );
}

const GROUPS: Group[] = [
  {
    id: "buttons",
    title: "Buttons",
    count:
      "Button + FOCUS_PRIMARY + 14 hand-built filled + 17 hand-built outlined",
    rating:
      "Button does its job well; the trouble is everything built beside it: five heights, four paddings, two filled recipes.",
    today: [
      {
        label: "Button primary",
        where: "myrtle/button.tsx",
        node: <Button>Start reading</Button>,
      },
      {
        label: "Button secondary",
        where: "myrtle/button.tsx",
        node: <Button variant="secondary">Not now</Button>,
      },
      {
        label: "FOCUS_PRIMARY",
        where: "lib/ui.ts, session-steps.tsx:37",
        node: <span className={FOCUS_PRIMARY}>Next</span>,
      },
      {
        label: "Small filled",
        where:
          "mini-context.tsx:88, mini-reader.tsx:808, reading-scene.tsx:215",
        node: (
          <span className="rounded-full bg-ink px-2.5 py-1 font-ui text-xs text-on-ink">
            Open
          </span>
        ),
      },
      {
        label: "Mid filled",
        where:
          "listen-tour.tsx:111, read-along.tsx:1618, sound-library.tsx:113",
        node: (
          <span className="rounded-full bg-ink px-4 py-1.5 font-ui text-sm text-on-ink">
            Got it
          </span>
        ),
      },
      {
        label: "Big filled",
        where: "idea-start.tsx:75, path-journey.tsx:898",
        node: (
          <span className="inline-flex min-h-14 items-center rounded-pill bg-ink px-8 font-ui text-lg text-on-ink shadow-raised">
            Begin
          </span>
        ),
      },
      {
        label: "Outlined, px-4",
        where:
          "check-runner.tsx:279 = session-parts.tsx:111, card-deck.tsx:243, look-it-up.tsx:35",
        node: (
          <span className="inline-flex min-h-11 items-center rounded-pill border border-rule-strong px-4 type-ui-label">
            Skip
          </span>
        ),
      },
      {
        label: "Light outline, small",
        where: "mini-reader.tsx:816, read-along.tsx:1627, verse-menu.tsx:479",
        node: (
          <span className="rounded-full border border-rule px-3 py-1 font-ui text-xs">
            Share
          </span>
        ),
      },
      {
        label: "Dashed",
        where: "path-journey.tsx:752",
        node: (
          <span className="inline-flex min-h-9 items-center rounded-pill border border-dashed border-rule-strong px-3 font-ui text-sm">
            More
          </span>
        ),
      },
    ],
    keep: [
      {
        label: "Button, size md (default)",
        node: (
          <span className="flex gap-2">
            <Button>Start reading</Button>
            <Button variant="secondary">Not now</Button>
          </span>
        ),
      },
      {
        label: "size sm (in readers and panels)",
        node: (
          <span className="flex gap-2">
            <span className="inline-flex h-8 items-center rounded-pill border border-ink bg-ink px-3 font-ui text-xs text-on-ink">
              Open
            </span>
            <span className="inline-flex h-8 items-center rounded-pill border border-rule-strong px-3 font-ui text-xs">
              Share
            </span>
          </span>
        ),
      },
      {
        label: "size lg (the one start on a page)",
        node: (
          <span className="inline-flex min-h-14 items-center rounded-pill bg-ink px-8 font-ui text-lg text-on-ink">
            Begin
          </span>
        ),
      },
      {
        label: "variant quiet (FOCUS_QUIET)",
        node: (
          <span className="inline-flex min-h-11 items-center rounded-pill px-3 type-ui-label text-ink-muted">
            Contents
          </span>
        ),
      },
    ],
    change:
      "Button and ButtonLink gain size (sm, md, lg) and a quiet variant. FOCUS_PRIMARY becomes Button md; its lift shadow goes, so every primary looks the same. The 31 hand-built pills move onto it; the dashed one becomes secondary.",
    done: "Done (b2600783): Button in sm, md, lg and quiet; FOCUS_PRIMARY and FOCUS_QUIET retired.",
  },
  {
    id: "choices",
    title: "Choosing one, or filtering",
    count:
      "5 hand-built segmented pills (BSB/KJV twice, Explorer/Scholar twice) + 12 filter pills",
    rating:
      "They look right but are typed out each time; BSB/KJV and the mode toggle each exist in two copies that can drift.",
    today: [
      {
        label: "Hand-built segmented",
        where:
          "journey-menu.tsx:316, celebration.tsx:497, chapter-jump.tsx:45, mini-reader.tsx:708",
        node: <SegmentedDemo options={["Explorer", "Scholar"]} />,
      },
      {
        label: "Filter pill, ink fill",
        where:
          "glossary-browser.tsx:121, sources-browser.tsx:135, all-marks.tsx:70",
        node: (
          <span className="flex gap-1.5">
            <span className="rounded-full border border-ink bg-ink px-3 py-1 font-ui text-xs text-page">
              People
            </span>
            <span className="rounded-full border border-rule px-3 py-1 font-ui text-xs">
              Places
            </span>
          </span>
        ),
      },
      {
        label: "Filter pill, other cuts",
        where:
          "atlas-map.tsx:1599, atlas-timeline.tsx:390, chapter-grid.tsx:125",
        node: (
          <span className="flex gap-1.5">
            <span className="inline-flex h-9 items-center rounded-pill bg-ink px-3 font-ui text-sm text-page">
              All
            </span>
            <span className="inline-flex h-9 items-center rounded-pill border border-rule-strong px-3 font-ui text-sm">
              Exodus
            </span>
          </span>
        ),
      },
    ],
    keep: [
      {
        label:
          "Segmented (new, src/components/myrtle/segmented.tsx): one of a few, all in view",
        node: <SegmentedDemo options={["BSB", "KJV"]} />,
      },
      {
        label: "FilterPill: any number on or off",
        node: (
          <span className="flex gap-1.5">
            <span className="inline-flex h-8 items-center rounded-pill border border-ink bg-ink px-3 font-ui text-xs text-page">
              People
            </span>
            <span className="inline-flex h-8 items-center rounded-pill border border-rule-strong px-3 font-ui text-xs">
              Places
            </span>
          </span>
        ),
      },
    ],
    change:
      "Two components: Segmented for a single choice (radiogroup, arrow keys) and FilterPill for toggles (aria-pressed). TranslationSwitch and ModeToggle become thin wrappers, used everywhere their copies are.",
    done: "Done (7e419f7f, aa5f0547): Segmented for every single choice, FilterPill for every filter.",
  },
  {
    id: "progress",
    title: "Progress bars",
    count: "About 20, no shared component",
    rating:
      "Each reads well alone; together they are four heights and four track colours for the same idea, and only 9 tell a screen reader what they are.",
    today: [
      {
        label: "h-1.5, rule track",
        where:
          "levels-header.tsx:144, reading.tsx:131, dive-progress.tsx:64 (+5)",
        node: <Bar h="h-1.5" track="bg-rule" />,
      },
      {
        label: "h-1.5, sunken track",
        where: "chapter-done.tsx:356, status (2)",
        node: <Bar h="h-1.5" track="bg-surface-sunken" />,
      },
      {
        label: "h-1.5, ink/10 track",
        where: "book-test-panel.tsx:101",
        node: <Bar h="h-1.5" track="bg-ink/10" />,
      },
      {
        label: "h-1, rule / sunken / ink/10",
        where:
          "review-flow.tsx:394, path-choice-progress.tsx:29, book-progress.tsx:30, chapter-grid.tsx:89",
        node: (
          <span className="flex flex-col gap-2">
            <Bar h="h-1" track="bg-rule" />
            <Bar h="h-1" track="bg-surface-sunken" />
            <Bar h="h-1" track="bg-ink/10" />
          </span>
        ),
      },
      {
        label: "h-0.5, rule track",
        where: "meta-bar.tsx:22, sound-library.tsx:301, mini-reader.tsx:864",
        node: <Bar h="h-0.5" track="bg-rule" />,
      },
    ],
    keep: [
      {
        label: "ProgressBar (default)",
        node: <Bar h="h-1.5" track="bg-rule" />,
      },
      {
        label: "ProgressBar thin (under a caption, as MetaBar)",
        node: <Bar h="h-0.5" track="bg-rule" />,
      },
    ],
    change:
      "One ProgressBar: two heights, rule track, ink fill, always role=progressbar with a label. The shelf bars with diamonds, the test tally and the XP ring keep their own looks, since they say more than a fraction.",
    done: "Done (5c370365): ProgressBar, ten bars moved onto it. 2026-12-13: the thin size followed as xs (2px); MetaBar and the three playback bars (sound library, read-along twice) now draw it.",
  },
  {
    id: "panels",
    title: "Cards and panels",
    count:
      "CARD (14 files) + about 85 hand-built boxes in 5 radii, 3 borders, 4 backgrounds",
    rating:
      "CARD is right and under-used. The rest are near-misses of it: the eye reads them as the same thing drawn slightly differently.",
    today: [
      {
        label: "CARD",
        where: "lib/ui.ts, 14 files",
        node: <div className={cn(CARD, "w-56 font-ui text-sm")}>{SAMPLE}</div>,
      },
      {
        label: "rounded-lg, raised, no shadow (26)",
        where: "status, atlas-map.tsx:1475, chapter-jump.tsx:94, …",
        node: (
          <div className="w-56 rounded-lg border border-rule bg-surface-raised p-4 font-ui text-sm">
            {SAMPLE}
          </div>
        ),
      },
      {
        label: "rounded-xl, page background (9)",
        where: "quiz.tsx:107, test-parts.tsx:140, disclosure.tsx:35, …",
        node: (
          <div className="w-56 rounded-xl border border-rule bg-surface p-4 font-ui text-sm">
            {SAMPLE}
          </div>
        ),
      },
      {
        label: "rounded-xl, strong border (3)",
        where: "journey-view.tsx:1084, quiz.tsx:234",
        node: (
          <div className="w-56 rounded-xl border border-rule-strong bg-surface-raised p-4 font-ui text-sm">
            {SAMPLE}
          </div>
        ),
      },
      {
        label: "rounded-md, sunken (6)",
        where: "hard-note.tsx:18, deck-shelf.tsx:87, …",
        node: (
          <div className="w-56 rounded-md border border-rule bg-surface-sunken p-4 font-ui text-sm">
            {SAMPLE}
          </div>
        ),
      },
      {
        label: "rounded-2xl floating (7)",
        where: "listen-tour.tsx:64, first-visit.tsx:150, verse-menu.tsx:334",
        node: (
          <div className="w-56 rounded-2xl border border-rule bg-surface-raised p-4 font-ui text-sm shadow-lift">
            {SAMPLE}
          </div>
        ),
      },
    ],
    keep: [
      {
        label: "Panel raised (CARD)",
        node: <div className={cn(CARD, "w-56 font-ui text-sm")}>{SAMPLE}</div>,
      },
      {
        label: "Panel inset: a box inside a page or card",
        node: (
          <div className="w-56 rounded-md border border-rule bg-surface-sunken p-4 font-ui text-sm">
            {SAMPLE}
          </div>
        ),
      },
      {
        label: "Panel floating: over the page",
        node: (
          <div className="w-56 rounded-2xl border border-rule bg-surface-raised p-4 font-ui text-sm shadow-lift">
            {SAMPLE}
          </div>
        ),
      },
    ],
    change:
      "Three tones, one radius each: raised (CARD, radius md), inset (sunken, radius md, no shadow) and floating (radius 2xl, lift shadow). rounded-lg and rounded-xl boxes become raised or inset by what they hold. eras/[era] stops redefining CARD.",
    done: "Done (b1c3a3ce): PANEL_RAISED, PANEL_INSET, PANEL_FLOATING; 61 boxes moved.",
  },
  {
    id: "headings",
    title: "Section headings and kickers",
    count:
      "8 h2 recipes, HEADING redeclared 6 times, KICKER 5 times, SectionHead copied twice",
    rating:
      "The kicker is consistent (type-kicker almost everywhere). Headings are not: the same rank of title is set four ways.",
    today: [
      {
        label: "SectionHead (reading face + rule)",
        where: "eras/[era]/page.tsx:513 = read/[book]/page.tsx:668",
        node: (
          <div className="flex w-72 items-end gap-4">
            <h3 className="font-read text-read-2 leading-read-tight font-medium">
              Key ideas
            </h3>
            <span className="mb-2.5 h-px flex-1 bg-rule" />
          </div>
        ),
      },
      {
        label: "font-reading text-2xl (19)",
        where: "design, status, journey",
        node: <h3 className="font-reading text-2xl font-medium">Key ideas</h3>,
      },
      {
        label: "type-ui-heading (40)",
        where: "HEADING in 6 files",
        node: <h3 className="type-ui-heading text-ink">Key ideas</h3>,
      },
      {
        label: "RuledHeading",
        where: "myrtle/ornament.tsx:78, 3 pages",
        node: (
          <div className="flex w-72 items-center gap-3">
            <span className="h-px flex-1 bg-rule" />
            <h3 className="font-read text-read-1">Key ideas</h3>
            <span className="h-px flex-1 bg-rule" />
          </div>
        ),
      },
      {
        label: "Uppercase overline",
        where: "status/page.tsx (10), levels-header.tsx:79, rolodex.tsx:395",
        node: (
          <p className="font-ui text-xs font-semibold tracking-wide text-ink-muted uppercase">
            Key ideas
          </p>
        ),
      },
    ],
    keep: [
      {
        label: "Kicker (type-kicker)",
        node: <p className="type-kicker text-ink">Book of Genesis</p>,
      },
      {
        label: "SectionHeading: a page's sections",
        node: (
          <div className="flex w-72 items-end gap-4">
            <h3 className="font-read text-read-2 leading-read-tight font-medium">
              Key ideas
            </h3>
            <span className="mb-2.5 h-px flex-1 bg-rule" />
          </div>
        ),
      },
      {
        label: "PanelHeading: inside a card or panel",
        node: <h3 className="type-ui-heading text-ink">Your progress</h3>,
      },
    ],
    change:
      "Kicker, SectionHeading (SectionHead, shared) and PanelHeading (type-ui-heading) as components; RuledHeading stays for the three ceremonial places. Uppercase overlines go (the internal status page aside).",
    done: "Done (332008c4): KICKER, SectionHeading, PANEL_HEADING.",
  },
  {
    id: "notices",
    title: "Notices: floating and inline",
    count: "7 floating recipes, 3 inline, 13 close buttons in 5 sizes",
    rating:
      "Each says its thing well, but a reader meets four different shapes of 'a note just for you' in one session, each with its own X.",
    today: [
      {
        label: "Award toast",
        where: "celebration.tsx (CARD, bottom)",
        node: (
          <div className={cn(CARD, "w-60 font-ui text-sm")}>
            <p className="type-kicker">New award</p>Genesis
          </div>
        ),
      },
      {
        label: "First visit / listen tour",
        where: "first-visit.tsx:150, listen-tour.tsx:64",
        node: (
          <div className="relative w-60 rounded-2xl border border-rule bg-surface-raised p-4 pr-10 font-ui text-sm shadow-lift">
            Welcome to Myrtle.
            <span className="absolute top-2 right-2">
              <Close size="size-8" />
            </span>
          </div>
        ),
      },
      {
        label: "Atlas pops / scenes invite",
        where: "atlas-pops.tsx:153, reading-scene.tsx:196",
        node: (
          <div className="relative w-60 rounded-xl border border-rule bg-surface-raised/95 p-3 pr-9 font-ui text-sm shadow-raised">
            See this on the map
            <span className="absolute top-1.5 right-1.5">
              <Close size="size-7" />
            </span>
          </div>
        ),
      },
      {
        label: "Path bridge",
        where: "path-bridge.tsx:57",
        node: (
          <div className="relative w-60 rounded-md border border-rule-strong bg-surface-sunken p-3 pr-9 font-ui text-sm">
            Back to your path
            <span className="absolute top-1.5 right-1.5">
              <Close size="size-6" />
            </span>
          </div>
        ),
      },
      {
        label: "Hard note",
        where: "hard-note.tsx:18",
        node: (
          <div className="flex w-60 gap-2 rounded-md border border-rule bg-surface-sunken px-3 py-2.5 font-ui text-sm">
            <BookOpen
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-ink-muted"
            />
            A hard chapter.
          </div>
        ),
      },
      {
        label: "Close buttons",
        where: "size-6 / 7 / 8 / 9 / 11",
        node: (
          <span className="flex items-center gap-2 border border-dashed border-rule p-1">
            <Close size="size-6" />
            <Close size="size-7" />
            <Close size="size-8" />
            <Close size="size-9" />
            <Close size="size-11" />
          </span>
        ),
      },
    ],
    keep: [
      {
        label: "Notice (floating; toasts, tours, invites)",
        node: (
          <div className="relative w-60 rounded-2xl border border-rule bg-surface-raised p-4 pr-12 font-ui text-sm shadow-lift">
            <p className="type-kicker">New award</p>Genesis
            <span className="absolute top-1 right-1">
              <Close size="size-11" />
            </span>
          </div>
        ),
      },
      {
        label: "Note (inline; hard note, path bridge)",
        node: (
          <div className="flex w-60 gap-2 rounded-md border border-rule bg-surface-sunken px-3 py-2.5 font-ui text-sm">
            <BookOpen
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-ink-muted"
            />
            A hard chapter.
          </div>
        ),
      },
      { label: "CloseButton (44px target)", node: <Close size="size-11" /> },
    ],
    change:
      "Notice for anything that floats (the floating panel, an optional picture, one CloseButton, role=status), Note for anything in the flow. The toast timer stays in useToast; the others pass their own content.",
    done: "Partly done (b1c3a3ce, ad678883): every floating notice wears PANEL_FLOATING and every inline note PANEL_INSET; the X is one CloseButton. A Notice wrapper component is left out for now: the shapes already match, and each notice's content and timing differ.",
  },
  {
    id: "tiers",
    title: "Tier diamonds and metals",
    count:
      "Diamonds, WonDiamonds, DrawnBar, CardMark, 4 rotate-45 boxes; bronze/silver/gold hex in 3 files",
    rating:
      "They look alike on screen, which is good; underneath, a change to the gold has to be made in three places, and two components are both called WaxSeal.",
    today: [
      {
        label: "Diamonds (svg)",
        where: "test-parts.tsx:81",
        node: <TierDiamonds n={3} size={16} />,
      },
      {
        label: "rotate-45 boxes",
        where:
          "focus-card.tsx:159, section-nav.tsx:77, story-ribbon.tsx:58, path-journey.tsx:759",
        node: (
          <span className="flex items-center gap-3">
            <Diamond cls="size-2 bg-ink" />
            <Diamond cls="size-2.5 border border-ink" />
            <Diamond cls="size-1.5 bg-ink-muted" />
          </span>
        ),
      },
    ],
    keep: [
      {
        label: "TierDiamonds, one component, one METAL table (lib/tiers.ts)",
        node: (
          <span className="flex items-center gap-4">
            <TierDiamonds n={1} />
            <TierDiamonds n={2} />
            <TierDiamonds n={3} />
          </span>
        ),
      },
    ],
    change:
      "lib/tiers.ts holds the tier type and metal colours; TierDiamonds draws them everywhere. The passport's WaxSeal is renamed, and the award pieces live code uses move out of src/app/design into src/components.",
    done: "Partly done (998bf31e): one Tier type and diamond count in lib/tiers.ts; passport code moved to src/components/passport; WaxSeal renamed PassportSeal. The metal colours wait on Rob: they disagree from file to file. The bar diamonds stay drawn with the bar.",
  },
  {
    id: "small",
    title: "Small things: links, draft badges, loading",
    count:
      "Text link typed 74 times; 7 draft badges; 4 loading lines in 4 wordings",
    rating:
      "Quietly inconsistent: noticed only side by side, which is the point of this page.",
    today: [
      {
        label: "Text links",
        where: "74 places; glossary/[key]:80 differs",
        node: (
          <span className="flex gap-4 font-ui text-sm">
            <span className={LINK}>offset 4</span>
            <span className="font-medium underline decoration-rule-strong underline-offset-2">
              offset 2, medium
            </span>
          </span>
        ),
      },
      {
        label: "Draft badges",
        where:
          "read/page.tsx:51, generated-art:654, roadmap:114, more-numbers:31, eras:166",
        node: (
          <span className="flex flex-wrap items-center gap-2 font-ui text-xs">
            <span className="rounded-sm border border-dashed border-rule-strong px-1">
              draft
            </span>
            <span className="rounded-full border border-rule px-2">Draft</span>
            <span className="rounded-full border border-rule-strong px-2">
              Draft
            </span>
            <span>(draft)</span>
          </span>
        ),
      },
      {
        label: "Loading",
        where:
          "book-test.tsx:126, review-flow.tsx:171, journey-view.tsx:186, look-it-up.tsx:118",
        node: (
          <span className="flex flex-col font-ui text-sm text-ink-muted">
            <span>Loading your progress…</span>
            <span>Loading your cards…</span>
            <span>Loading…</span>
          </span>
        ),
      },
    ],
    keep: [
      {
        label: "TextLink",
        node: (
          <span className={cn(LINK, "font-ui text-sm")}>
            Why the Bible tells hard stories
          </span>
        ),
      },
      {
        label: "DraftBadge",
        node: (
          <span className="rounded-full border border-rule px-2 font-ui text-xs text-ink-muted">
            Draft
          </span>
        ),
      },
      {
        label: "Loading skeletons (one per page type)",
        node: (
          <span className="font-ui text-sm text-ink-muted">
            Skeleton, then ArticleSkeleton, IndexSkeleton, ChapterSkeleton,
            FlowSkeleton, MapSkeleton, JourneySkeleton
          </span>
        ),
      },
    ],
    change:
      "Three tiny components. Loading keeps the space its page will fill, so nothing jumps, which today four pages each solve alone.",
    done: "Done: link-underline (a utility in globals.css, so tailwind-merge leaves it alone), DraftBadge. Loading gave way to the skeletons (2026-12-13): every client wait and every route's loading.tsx draws its page type's skeleton from src/components/myrtle/skeletons.tsx; a new page type gets one, or reuses one, in the same commit.",
  },
];

export default function ConsolidationPage() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  return (
    <main
      data-theme="parchment"
      className="mx-auto max-w-6xl bg-page px-6 py-10"
    >
      <h1 className="font-reading text-4xl font-medium">
        Design review: one recipe per job
      </h1>
      <p className="mt-2 max-w-3xl font-ui text-sm text-ink-muted">
        Draft, 2026-12-13. Today on the left, rebuilt from each file&rsquo;s
        classes as they were before the review; the recommended one on the
        right. Each group says what has landed since.
      </p>
      <div className="mt-10 space-y-12">
        {GROUPS.map((g) => (
          <section
            key={g.id}
            id={g.id}
            data-shot={g.id}
            className="rounded-2xl border border-rule bg-page p-6"
          >
            <h2 className="font-reading text-2xl font-medium">{g.title}</h2>
            <p className="mt-1 font-ui text-sm text-ink-muted">{g.count}</p>
            <p className="mt-1 max-w-3xl font-ui text-sm">{g.rating}</p>
            <div className="mt-5 grid gap-6 md:grid-cols-[3fr_2fr]">
              <div>
                <p className="mb-3 type-kicker text-ink-muted">Today</p>
                <ul className="space-y-4">
                  {g.today.map((t) => (
                    <li
                      key={t.label}
                      className="grid gap-2 sm:grid-cols-[11rem_1fr] sm:items-center"
                    >
                      <div className="font-ui text-xs">
                        <p className="font-semibold">{t.label}</p>
                        <p className="text-ink-muted">{t.where}</p>
                      </div>
                      <div>{t.node}</div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-surface-sunken p-4">
                <p className="mb-3 type-kicker">Keep</p>
                <ul className="space-y-4">
                  {g.keep.map((k) => (
                    <li key={k.label}>
                      <p className="mb-1.5 font-ui text-xs font-semibold">
                        {k.label}
                      </p>
                      {k.node}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-5 max-w-3xl border-t border-rule pt-3 font-ui text-sm">
              <span className="font-semibold">The change: </span>
              {g.change}
            </p>
            {g.done && (
              <p className="mt-2 max-w-3xl font-ui text-sm text-ink">
                <span className="font-semibold">Landed: </span>
                {g.done}
              </p>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
