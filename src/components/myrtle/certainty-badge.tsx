import {
  BookOpen,
  CircleDashed,
  Landmark,
  ScrollText,
  Scale,
} from "lucide-react";
import { CERTAINTY } from "@/lib/content/certainty";
import type { Certainty } from "@/lib/content/schema";
import { cn } from "@/lib/cn";

const ICONS = {
  scripture: BookOpen,
  consensus: Landmark,
  debated: Scale,
  tradition: ScrollText,
  speculative: CircleDashed,
} satisfies Record<Certainty, unknown>;

/** Monochrome certainty badge: a distinct icon + label + border style per level. */
export function CertaintyBadge({
  level,
  compact = false,
  className,
}: {
  level: Certainty;
  compact?: boolean;
  className?: string;
}) {
  const meta = CERTAINTY[level];
  const Icon = ICONS[level];
  return (
    <span
      data-tip={meta.description}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border-ink-muted bg-surface-raised align-middle font-ui font-medium whitespace-nowrap text-ink",
        level === "scripture" ? "border-[3px]" : "border",
        compact ? "px-1.5 py-px text-[0.6875rem]" : "px-2 py-0.5 text-xs",
        className,
      )}
      style={{ borderStyle: meta.border }}
    >
      <Icon
        aria-hidden
        className={compact ? "size-3" : "size-3.5"}
        strokeWidth={2}
      />
      <span>{compact ? meta.short : meta.label}</span>
    </span>
  );
}
