"use client";
/**
 * A deep dive's award, the folio (dive-folio-award, Rob picked mock C,
 * 2026-12-19: "sure, do C for the folio, we can always pivot"). A cream page
 * with the dive's own picture, the subject's name with a framed first letter
 * and the award's title under it. One vine border, drawn here in code and
 * shared by every dive: each finished sitting draws one side (top, right,
 * bottom, left) and the sides to come wait as a dotted line. Finishing every
 * sitting gilds the border, its corners and the letter's frame; the line and
 * diamond at the foot fills with gilt once every question is right, the
 * dive's journey award.
 *
 * Where the reader stands comes from folioStanding (lib/progress/folio.ts).
 */
import Image from "@/components/myrtle/media-image";
import { useId } from "react";
import type { FolioView } from "@/lib/content/dive-folio";
import { useProgress } from "@/lib/progress/hooks";
import { folioStanding, type FolioStanding } from "@/lib/progress/folio";
import { quizScore } from "@/lib/progress/rules";
import type { DiveSectionRef } from "@/components/deep-dive/dive-progress";
import { cn } from "@/lib/cn";

/** Where the reader stands on a dive's folio; null until progress loads. */
export function useFolioStanding(view: FolioView): FolioStanding | null {
  const progress = useProgress();
  return progress ? folioStanding(progress, view) : null;
}

/** The four sides of the vine, top, right, bottom, left, in a 300 × 400 box. */
const SIDES = [
  `M30 16q6 -5 12 0${"t12 0".repeat(19)}`,
  `M284 32q5 6 0 12${"t0 12".repeat(27)}`,
  `M270 384q-6 5 -12 0${"t-12 0".repeat(19)}`,
  `M16 368q-5 -6 0 -12${"t0 -12".repeat(27)}`,
];
const CORNERS = [
  [16, 16],
  [284, 16],
  [284, 384],
  [16, 384],
];
const LEAF = "M0 0C2.4 -2.4 6 -2.4 9 0C6 2.4 2.4 2.4 0 0Z";

/** One folio page, drawn at the width its container gives it. */
export function DiveFolio({
  view,
  standing,
  sizes,
  small,
  className,
}: {
  view: FolioView;
  standing: FolioStanding | null;
  /** On a shelf: the award's title is left off, too small to read there. */
  small?: boolean;
  /** The picture's `sizes`, for the width the folio is drawn at. */
  sizes: string;
  className?: string;
}) {
  const leaf = `folio-leaf-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  const sides = standing?.sides ?? 0;
  const gilt = !!standing?.gilt;
  const [first, rest] = [view.name.slice(0, 1), view.name.slice(1)];
  const label = !standing
    ? `${view.name}'s folio, ${view.award}`
    : gilt
      ? `${view.name}'s folio, ${view.award}: finished${standing.diamond ? ", every question right" : ""}`
      : `${view.name}'s folio, ${view.award}: ${standing.done} of ${standing.total} sittings drawn`;
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "folio",
        gilt && "is-gilt",
        standing?.diamond && "is-diamond",
        className,
      )}
    >
      <svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden>
        <defs>
          <marker
            id={leaf}
            viewBox="-10 -10 20 20"
            markerWidth="20"
            markerHeight="20"
            markerUnits="userSpaceOnUse"
            orient="auto"
            overflow="visible"
          >
            <path d={LEAF} transform="rotate(-40)" className="fv-leaf" />
          </marker>
        </defs>
        <rect className="fv-base" x="16" y="16" width="268" height="368" />
        {SIDES.slice(0, sides).map((d) => (
          <path
            key={d}
            d={d}
            className="fv"
            markerMid={`url(#${leaf})`}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {CORNERS.map(([x, y]) => (
          <rect
            key={`${x}-${y}`}
            className="fv-corner"
            x={x - 4}
            y={y - 4}
            width="8"
            height="8"
            transform={`rotate(45 ${x} ${y})`}
          />
        ))}
      </svg>
      <div className="folio-body">
        {/* hatched until the picture arrives, never a blank page */}
        <div
          className="folio-pic art-placeholder"
          data-standin={view.cover ? undefined : "hatched"}
          data-standin-for={view.cover ? undefined : "folio cover"}
        >
          {view.cover ? (
            <Image
              src={view.cover.src}
              alt=""
              // Myrtle's own picture goes with AI art off, leaving the hatching
              data-ai-art-main={view.cover.ai ? "" : undefined}
              fill
              sizes={sizes}
              // small, and at the foot of a phone's page: load it at once
              // so the folio never shows its hatching to a fast scroll
              loading="eager"
              style={{
                objectPosition: `${view.cover.focus[0] * 100}% ${view.cover.focus[1] * 100}%`,
              }}
              className="object-cover"
            />
          ) : null}
        </div>
        <p className="folio-title">
          <span className="folio-cap">{first}</span>
          <span className="folio-word">{rest}</span>
        </p>
        {!small && <p className="folio-sub">{view.award}</p>}
        <p className="folio-tier">
          <i />
        </p>
      </div>
    </div>
  );
}

/** The dive's award beside its sittings: the kicker, the folio, one caption. */
export function DiveFolioPanel({
  view,
  sections,
  className,
}: {
  view: FolioView;
  /** The dive's sections, to link the ones with a miss once every sitting is drawn. */
  sections?: DiveSectionRef[];
  className?: string;
}) {
  const progress = useProgress();
  const standing = useFolioStanding(view);
  const missed =
    progress && standing?.gilt && !standing.diamond
      ? (sections ?? [])
          .map((s) => ({
            ...s,
            right: quizScore(progress, view.quiz, s.questions).correct,
          }))
          .filter((s) => s.right < s.questions.length)
      : [];
  const questions = view.sittings.reduce((n, s) => n + s.questions.length, 0);
  return (
    <aside
      aria-labelledby="dive-finish"
      className={cn("mx-auto w-full max-w-70 text-center", className)}
    >
      <p id="dive-finish" className="type-kicker text-ink">
        {standing?.diamond ? "Award earned" : "The award for going deeper"}
      </p>
      <DiveFolio
        view={view}
        standing={standing}
        sizes="224px"
        className="mt-3"
      />
      <p className="mt-3 min-h-10 font-ui text-sm text-ink-muted">
        {!standing
          ? null
          : standing.diamond
            ? "Every question right. It is on your Journey page with your other awards."
            : standing.gilt
              ? `Every sitting drawn. Get all ${questions} questions right for its diamond; the latest answer counts.`
              : `${standing.done} of ${standing.total} sittings drawn. It gilds when the last is done.`}
      </p>
      {missed.length > 0 && (
        <ul className="mt-2 space-y-1 font-ui text-sm">
          {missed.map((s) => (
            <li key={s.id}>
              <a href={s.href ?? `#${s.id}`} className="link-underline">
                {s.title}
              </a>
              <span className="text-ink-muted">
                {" "}
                · {s.right} of {s.questions.length} right
              </span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

/** The line under the dive's title: how the folio is drawn, and how far. */
export function FolioLine({ view }: { view: FolioView }) {
  const standing = useFolioStanding(view);
  const questions = view.sittings.reduce((n, s) => n + s.questions.length, 0);
  if (!standing) return <p className="mt-4 h-5" aria-hidden />;
  return (
    <p className="mt-4 font-ui text-sm text-ink-muted">
      {standing.diamond ? (
        <>
          Every question right. You earned{" "}
          <span className="font-semibold text-ink">{view.award}</span>.
        </>
      ) : (
        <>
          Each sitting you finish draws one side of your folio,{" "}
          <span className="font-semibold text-ink">
            {standing.done} of {standing.total}
          </span>{" "}
          so far. Get all {questions} questions right for its diamond.
        </>
      )}
    </p>
  );
}

/** "· Finished" in a sitting's caption line, once every question has an answer. */
export function SittingFinished({
  view,
  sitting,
}: {
  view: FolioView;
  sitting: string;
}) {
  const standing = useFolioStanding(view);
  const i = view.sittings.findIndex((s) => s.id === sitting);
  if (!standing?.finished[i]) return null;
  return (
    <>
      {" · "}
      <span className="font-semibold text-ink">Finished</span>
    </>
  );
}
