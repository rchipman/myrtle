import type { DiveTimeline, Source } from "@/lib/content/schema";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { cn } from "@/lib/cn";

/**
 * The subject through time, as a vertical line of dated moments. It ends at
 * a solid "Today" mark, or, for a subject lost to history, the line fades
 * out into dashes after the last trace.
 */
export function DiveTimelineView({
  timeline,
  sources,
}: {
  timeline: DiveTimeline;
  sources: Map<string, Source>;
}) {
  const { events, ends } = timeline;
  return (
    <div className="mt-8 font-ui">
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden
            className="size-2.5 rounded-full border-2 border-ink bg-page"
          />
          From the Bible
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-full bg-ink-muted" />
          From history
        </span>
      </p>
      <ol className="relative mt-5">
        {events.map((e, i) => {
          const last = i === events.length - 1;
          const now = last && ends === "today";
          const cite = [
            ...e.refs.map((r) => (isValidRef(r) ? formatRef(r) : r)),
            ...e.sources.flatMap((id) => sources.get(id)?.title ?? []),
          ];
          return (
            <li
              key={i}
              className="grid grid-cols-[5.5rem_1.5rem_1fr] gap-x-2 sm:grid-cols-[8rem_2rem_1fr]"
            >
              <p className="pt-0.5 text-right text-sm leading-snug font-medium text-ink-muted">
                {e.when}
              </p>
              <div className="relative flex justify-center" aria-hidden>
                <span
                  className={cn(
                    "absolute top-0 w-px",
                    last ? "h-3" : "h-full",
                    "bg-rule-strong",
                  )}
                />
                {/* the dot sits on the middle of the title's first line
                    (text-lg, leading-snug), whatever its size (Rob,
                    2026-12-20: "slightly off vertical centering") */}
                <span className="relative flex h-[calc(1.125rem*1.375)] items-center">
                  <span
                    className={cn(
                      "rounded-full",
                      now
                        ? "size-3.5 bg-ink ring-4 ring-surface-raised"
                        : e.certainty === "scripture"
                          ? "size-2.5 border-2 border-ink bg-page"
                          : "size-2.5 bg-ink-muted",
                    )}
                  />
                </span>
              </div>
              <div className={cn("min-w-0", last ? "pb-2" : "pb-7")}>
                <p className="font-read text-lg leading-snug font-medium">
                  {e.title}
                </p>
                <p className="mt-1 text-[0.9375rem] leading-relaxed">
                  {e.text}
                </p>
                {cite.length > 0 && (
                  <p className="mt-1 text-xs text-ink-muted">
                    {cite.join(" · ")}
                  </p>
                )}
              </div>
            </li>
          );
        })}
        {ends === "lost" && (
          <li className="grid grid-cols-[5.5rem_1.5rem_1fr] gap-x-2 sm:grid-cols-[8rem_2rem_1fr]">
            <span />
            <span className="flex justify-center" aria-hidden>
              <span className="h-10 border-l border-dashed border-rule-strong" />
            </span>
            <p className="self-end text-sm text-ink-muted italic">
              After this, the trail goes cold. It is lost to history.
            </p>
          </li>
        )}
      </ol>
    </div>
  );
}
