import { ERAS, type EraId } from "@/lib/story";
import { cn } from "@/lib/cn";

/**
 * Thin breadcrumb of the grand story, on every page. M1 is static; in M3 each
 * era links to that moment in the Atlas.
 */
export function StoryRibbon({ current }: { current?: EraId }) {
  return (
    <nav
      aria-label="Where this sits in the story"
      className="border-b border-rule bg-surface"
    >
      <ol className="mx-auto flex max-w-6xl items-center gap-0 overflow-x-auto px-5 py-1.5 font-sans text-[0.6875rem] tracking-wide whitespace-nowrap text-fg-muted sm:px-8 [scrollbar-width:none]">
        {ERAS.map((e, i) => (
          <li key={e.id} className="flex items-center">
            {i > 0 && (
              <span aria-hidden className="mx-2 h-px w-3 bg-rule-strong" />
            )}
            <span
              aria-current={current === e.id ? "step" : undefined}
              className={cn(current === e.id && "font-semibold text-fg")}
            >
              {e.label}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
