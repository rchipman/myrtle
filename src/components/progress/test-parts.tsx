import Image from "@/components/myrtle/media-image";
import { cn } from "@/lib/cn";
import { TIER_LABEL, TIERS, type BookmarkTier } from "@/lib/progress/chapters";
import { PANEL_RAISED } from "@/lib/ui";
import { TIER_DIAMONDS } from "@/lib/tiers";

/*
 * The pieces the book test and the path test share (Rob, 2026-12-13: "not
 * super flashy, just up to the standards of the rest of Myrtle"): the faint
 * sketch behind them, a tally of the sitting so far, and the three tiers as
 * the diamonds a won book carries on its bar.
 */

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** The book's or path's sketch, faint across the top and fading out, as on a
 * book's page. Put it first in a `relative isolate` page; gone with AI art off. */
export function TestBackdrop({ src }: { src?: string }) {
  if (!src) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[28rem] w-screen -translate-x-1/2 opacity-25 mask-b-from-30% mask-b-to-100% dark:opacity-10 [html[data-ai-art=off]_&]:hidden"
    >
      <Image
        src={src}
        alt=""
        fill
        sizes="max(100vw, 64rem)"
        preload
        fetchPriority="high"
        className="object-cover object-[center_35%]"
      />
    </div>
  );
}

/**
 * The sitting so far, one mark a question: solid for right, a hollow mark for
 * a miss, the current one ringed. Also the test's progress bar.
 */
export function TestTally({
  results,
  current,
  className,
}: {
  /** Per question: true right, false missed, undefined not yet answered. */
  results: (boolean | undefined)[];
  /** The question showing now; none on the result screen. */
  current?: number;
  className?: string;
}) {
  const done = results.filter((r) => r !== undefined).length;
  const right = results.filter(Boolean).length;
  return (
    <div
      role="progressbar"
      aria-label="Test progress"
      aria-valuemin={0}
      aria-valuemax={results.length}
      aria-valuenow={done}
      aria-valuetext={`${done} of ${results.length} answered, ${right} right`}
      className={cn("flex gap-1", className)}
    >
      {results.map((r, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 min-w-1 flex-1 rounded-full transition-colors duration-300",
            r === true && "tally-in bg-ink",
            r === false &&
              "bg-transparent shadow-[inset_0_0_0_1px_var(--color-ink-muted)]",
            r === undefined && "bg-rule",
            i === current &&
              r === undefined &&
              "bg-rule-strong outline-1 outline-offset-1 outline-ink-muted",
          )}
        />
      ))}
    </div>
  );
}

/** One tier's diamonds, as many as a won book's bar carries: 1, 2 or 3. */
function Diamonds({
  tier,
  won,
  fresh,
}: {
  tier: BookmarkTier;
  won: boolean;
  fresh: boolean;
}) {
  const n = TIER_DIAMONDS[tier];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${n * 12} 12`}
      className="h-4 shrink-0"
      style={{ width: `${n}rem` }}
    >
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          d={`M${i * 12 + 6} 1.5L${i * 12 + 10.5} 6L${i * 12 + 6} 10.5L${i * 12 + 1.5} 6Z`}
          className={cn(
            won ? "fill-ink stroke-ink" : "fill-none stroke-ink-faint",
            fresh && "tier-fresh",
          )}
          style={fresh ? { animationDelay: `${200 + i * 120}ms` } : undefined}
          strokeWidth={1.2}
          strokeLinejoin="miter"
        />
      ))}
    </svg>
  );
}

/**
 * Where the reader stands: the three tiers as diamonds, the ones won in ink,
 * and the two scores that both have to reach a tier.
 */
export function TierStanding({
  tier,
  fresh = false,
  questions,
  questionsLabel,
  best,
  award,
}: {
  tier: BookmarkTier | null;
  /** Won in the sitting just finished: the new diamonds set in. */
  fresh?: boolean;
  questions: { right: number; total: number };
  /** "Chapter questions" or "Card questions". */
  questionsLabel: string;
  best: { share: number; right: number; total: number } | null | undefined;
  /** "seal", for the sentence under the diamonds. */
  award: string;
}) {
  const rank = (t: BookmarkTier) => TIERS.findIndex((x) => x.tier === t);
  const won = (t: BookmarkTier) => tier !== null && rank(t) >= rank(tier);
  return (
    <div className={cn(PANEL_RAISED, "mt-5 p-4 font-ui")}>
      <ul className="grid grid-cols-3 gap-2 text-center">
        {[...TIERS].reverse().map((t) => (
          <li
            key={t.tier}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-lg px-2 py-2.5",
              tier === t.tier && "bg-surface-raised",
            )}
          >
            <Diamonds
              tier={t.tier}
              won={won(t.tier)}
              fresh={fresh && tier === t.tier}
            />
            <span
              className={cn(
                "text-sm",
                won(t.tier) ? "font-semibold" : "text-ink-muted",
              )}
            >
              {TIER_LABEL[t.tier]}
              <span className="sr-only">
                {won(t.tier) ? ", won" : ", not yet"}
              </span>
            </span>
            <span className="text-xs text-ink-muted tabular-nums">
              {pct(t.share)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 border-t border-rule pt-3 text-sm">
        <div>
          <dt className="text-ink-muted">{questionsLabel}</dt>
          <dd className="font-semibold tabular-nums">
            {pct(questions.right / Math.max(1, questions.total))}{" "}
            <span className="font-normal text-ink-muted">
              ({questions.right} of {questions.total})
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">Best test</dt>
          <dd className="font-semibold tabular-nums">
            {best ? (
              <>
                {pct(best.share)}{" "}
                <span className="font-normal text-ink-muted">
                  ({best.right} of {best.total})
                </span>
              </>
            ) : (
              <span className="font-normal text-ink-muted">Not taken yet</span>
            )}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-ink-muted">
        The {award} takes the lower of the two.
      </p>
    </div>
  );
}

/** A question missed in the sitting, for "Worth another look". */
export type MissedQuestion = { prompt: string; answer: string };
