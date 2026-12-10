import type { Source, TraditionView } from "@/lib/content/schema";

/** How each tradition reads the subject, side by side, each with its source. */
export function DiveViews({
  views,
  sources,
}: {
  views: TraditionView[];
  sources: Map<string, Source>;
}) {
  return (
    <div className="mt-8">
      <p className="font-sans text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
        How traditions read it
      </p>
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {views.map((v) => (
          <li
            key={v.tradition}
            className="flex flex-col rounded-lg border border-rule bg-surface p-4 font-ui"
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
