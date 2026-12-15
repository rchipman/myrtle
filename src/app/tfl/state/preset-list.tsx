import Link from "@/components/myrtle/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { REVIEW_PRESETS, reviewStateHref } from "@/lib/dev/review-presets";
import { pageName, presetTitle } from "@/lib/dev/review-names";
import { CARD } from "@/lib/ui";

/**
 * Every review preset as a row, like Ready for you on /journey: the name,
 * what it shows and the page it opens, the whole row a link that opens that
 * page in the state.
 */
export function PresetList() {
  return (
    <ul className={cn(CARD, "divide-y divide-rule p-0")}>
      {REVIEW_PRESETS.map((p) => (
        <li key={p.name}>
          <Link
            href={reviewStateHref([p.name], p.path)}
            className="flex min-h-16 items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:px-6"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-reading text-xl leading-tight text-ink">
                {presetTitle(p)}
                <span className="ml-2 font-ui type-ui-caption text-ink-muted">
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
  );
}
