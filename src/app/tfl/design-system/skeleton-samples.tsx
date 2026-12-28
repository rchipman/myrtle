"use client";

import type { ReactNode } from "react";
import {
  SkBlock,
  SkCard,
  SkChoices,
  SkCircle,
  SkHeading,
  SkLine,
  SkParagraph,
  SkPicture,
  SkPill,
  SkRow,
  SkVerses,
} from "@/components/myrtle/skeleton";
import {
  ArticleSkeleton,
  BoardSkeleton,
  ChapterSkeleton,
  FlowSkeleton,
  HomeSkeleton,
  IdeaSkeleton,
  IndexSkeleton,
  JourneySkeleton,
  MapSkeleton,
  StopSkeleton,
} from "@/components/myrtle/skeletons";
import { JourneyDataProvider } from "@/components/shell/journey-badge";
import { States } from "./kit";

const THEMES = ["parchment", "ink"] as const;

function Pair({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-rule bg-rule xl:grid-cols-2">
      {THEMES.map((t) => (
        <div key={t} data-theme={t} className="min-w-0 p-6 sm:p-8">
          <p className="mb-5 font-ui text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-muted uppercase">
            {t === "parchment" ? "Parchment" : "Ink"}
          </p>
          {children}
        </div>
      ))}
    </div>
  );
}

/** A full-screen skeleton cut to a screen's height, as the page frames it. */
function FullScreen({ children }: { children: ReactNode }) {
  return (
    <div className="h-[52rem] overflow-hidden px-6">
      <JourneyDataProvider>{children}</JourneyDataProvider>
    </div>
  );
}

function Named({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 font-ui text-xs text-ink-muted">{name}</p>
      {children}
    </div>
  );
}

/** The skeleton section of /tfl/design-system: atoms, molecules, then each organism. */
export function SkeletonSamples() {
  return (
    <div className="space-y-8">
      <Pair>
        <div className="grid gap-6 sm:grid-cols-2">
          <Named name="SkLine: kicker, title, heading, body, ui, caption">
            <SkLine size="kicker" w="1/4" />
            <SkLine size="title" w="2/3" />
            <SkLine size="heading" w="1/2" />
            <SkLine size="body" />
            <SkLine size="ui" w="3/4" />
            <SkLine size="caption" w="1/3" />
          </Named>
          <Named name="SkBlock, SkCircle, SkPill (sm, md)">
            <SkBlock aspect="16/9" />
            <div className="mt-3 flex items-center gap-3">
              <SkCircle size={32} />
              <SkCircle size={56} />
              <SkPill size="sm" w="w-16" />
              <SkPill w="w-28" />
            </div>
          </Named>
          <Named name="SkPicture (in a picture's own frame, until it loads)">
            <div className="relative aspect-[2/1] w-full overflow-hidden rounded-lg bg-surface-sunken">
              <SkPicture />
            </div>
          </Named>
          <Named name="SkHeading, SkParagraph">
            <SkHeading w="2/3" />
            <SkParagraph className="mt-2" />
          </Named>
          <Named name="SkCard, SkRow">
            <div className="grid grid-cols-2 gap-4">
              <SkCard />
              <div className="space-y-3">
                <SkRow />
                <SkRow />
              </div>
            </div>
          </Named>
          <Named name="SkVerses">
            <SkVerses verses={3} />
          </Named>
          <Named name="SkChoices">
            <SkChoices n={3} />
          </Named>
        </div>
      </Pair>
      <States
        label="Skeleton"
        states={[
          {
            id: "article",
            label: "Article",
            node: (
              <Pair>
                <ArticleSkeleton />
              </Pair>
            ),
          },
          {
            id: "grid",
            label: "Index (grid)",
            node: (
              <Pair>
                <IndexSkeleton />
              </Pair>
            ),
          },
          {
            id: "list",
            label: "Index (list)",
            node: (
              <Pair>
                <IndexSkeleton variant="list" count={4} />
              </Pair>
            ),
          },
          {
            id: "chapter",
            label: "Chapter",
            node: (
              <Pair>
                <ChapterSkeleton title="Ruth 1" />
              </Pair>
            ),
          },
          {
            id: "flow",
            label: "Flow",
            node: (
              <Pair>
                <FlowSkeleton />
              </Pair>
            ),
          },
          {
            id: "map",
            label: "Map",
            node: (
              <Pair>
                <MapSkeleton />
              </Pair>
            ),
          },
          {
            id: "road",
            label: "Journey road",
            node: (
              <Pair>
                <JourneySkeleton />
              </Pair>
            ),
          },
          {
            id: "shelf",
            label: "Shelf",
            node: (
              <Pair>
                <JourneySkeleton variant="shelf" />
              </Pair>
            ),
          },
          {
            id: "deck",
            label: "Deck",
            node: (
              <Pair>
                <JourneySkeleton variant="deck" />
              </Pair>
            ),
          },
          {
            id: "marks",
            label: "Marks",
            node: (
              <Pair>
                <JourneySkeleton variant="marks" />
              </Pair>
            ),
          },
          {
            id: "stop",
            label: "Path stop",
            node: (
              <Pair>
                <FullScreen>
                  <StopSkeleton />
                </FullScreen>
              </Pair>
            ),
          },
          {
            id: "idea",
            label: "Key idea",
            node: (
              <Pair>
                <FullScreen>
                  <IdeaSkeleton />
                </FullScreen>
              </Pair>
            ),
          },
          {
            id: "board",
            label: "Path board",
            node: (
              <Pair>
                <FullScreen>
                  <BoardSkeleton />
                </FullScreen>
              </Pair>
            ),
          },
          {
            id: "home",
            label: "Home",
            node: (
              <Pair>
                <HomeSkeleton />
              </Pair>
            ),
          },
        ]}
      />
    </div>
  );
}
