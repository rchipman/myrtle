import Link from "@/components/myrtle/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { REVIEW_PRESETS, reviewStateHref } from "@/lib/dev/review-presets";
import { pageName, presetTitle } from "@/lib/dev/review-names";
import type { ReviewPreset } from "@/lib/dev/review-state";
import { CARD } from "@/lib/ui";

/** The presets under their group headings, in the file's order; a preset with no group goes under Other. */
export function presetGroups(list: ReviewPreset[]) {
  const groups = new Map<string, ReviewPreset[]>();
  for (const p of list) {
    const g = p.group ?? "Other";
    groups.set(g, [...(groups.get(g) ?? []), p]);
  }
  return [...groups];
}

/**
 * Every review preset as a row, like Ready for you on /journey, under its
 * group (reader stages, awards, settings): the name, what it shows and the
 * page it opens, the whole row a link that opens that page in the state.
 */
export function PresetList() {
  return (
    <div className="space-y-8">
      {presetGroups(REVIEW_PRESETS).map(([group, presets], i) => (
        <section key={group} aria-labelledby={`group-${i}`}>
          <h2 id={`group-${i}`} className="type-kicker text-ink">
            {group}
          </h2>
          <ul className={cn(CARD, "mt-2 divide-y divide-rule p-0")}>
            {presets.map((p) => (
              <li key={p.name}>
                <Link
                  href={reviewStateHref([p.name], p.path)}
                  className="flex min-h-16 items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:px-6"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2 font-reading text-xl leading-tight text-ink">
                      <span>{presetTitle(p)}</span>
                      <span className="font-ui whitespace-nowrap type-ui-caption text-ink-muted">
                        {p.name}
                      </span>
                    </span>
                    <span className="mt-0.5 block type-ui-caption text-ink-muted">
                      {p.shows}. Opens {pageName(p.path)}.
                    </span>
                  </span>
                  <ChevronRight
                    aria-hidden
                    className="size-5 shrink-0 text-ink-muted"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
