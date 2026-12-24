import type { Source, TraditionView } from "@/lib/content/schema";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";

/** How each tradition reads the subject, side by side, each with its source. */
export function DiveViews({
  views,
  sources,
  said,
}: {
  views: TraditionView[];
  sources: Map<string, Source>;
  /** The section's key, to mark each view read aloud (dive-narration-player). */
  said?: string;
}) {
  return (
    <div className="mt-8">
      <p className="type-kicker text-ink">How traditions read it</p>
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {views.map((v, i) => (
          <li
            key={v.tradition}
            data-said={said && `dive:${said}/view-${i + 1}`}
            className={cn(PANEL_RAISED, "flex flex-col p-4 font-ui")}
          >
            <p className="font-read text-xl leading-tight font-medium">
              {v.tradition}
            </p>
            <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed">
              {v.text}
            </p>
            <p className="mt-3 border-t border-rule pt-2 text-xs text-ink-muted">
              {v.sources
                .flatMap((id) => sources.get(id)?.title ?? [])
                .join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
