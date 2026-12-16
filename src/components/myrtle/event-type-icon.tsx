import {
  CloudLightning,
  Crown,
  Feather,
  Gavel,
  Gem,
  Landmark,
  Pyramid,
  Sailboat,
  Swords,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { EVENT_TYPE_LABEL, type EventType } from "@/lib/event-types";

/** One icon per event type, the same on every surface (RULES.md). */
export const EVENT_TYPE_ICON: Record<EventType, LucideIcon> = {
  war: Swords,
  law: Gavel,
  building: Pyramid,
  ruler: Crown,
  disaster: CloudLightning,
  writing: Feather,
  trade: Sailboat,
  faith: Landmark,
  culture: Gem,
};

/** A world event's type icon, named for a screen reader unless `decorative`. */
export function EventTypeIcon({
  type,
  className,
  decorative = false,
}: {
  type: EventType;
  className?: string;
  decorative?: boolean;
}) {
  const Icon = EVENT_TYPE_ICON[type];
  return (
    <Icon
      className={className}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : EVENT_TYPE_LABEL[type]}
      role={decorative ? undefined : "img"}
    />
  );
}

/** Each mark size in px, for a map marker's offset; MARK_SIZE matches. */
export const EVENT_MARK_PX = { xs: 22, sm: 26, md: 30 } as const;

const MARK_SIZE = {
  xs: "size-[22px]",
  sm: "size-[26px]",
  md: "size-[30px]",
} as const;

/**
 * A world event's mark, the same on every surface (RULES.md): its type icon
 * alone, with a thin halo of map colour (Rob, 12-16: no diamond); in a
 * circle, as place pins are, when the Bible names it; in an ink diamond
 * when chosen; a small plain ink diamond for a power (a kingdom or
 * empire). Ink when chosen. `count` badges a pin that stands for several
 * events at one spot. Decorative unless given a `label`.
 */
export function EventMark({
  type,
  bible,
  power,
  chosen = false,
  count,
  size = "sm",
  label,
  className,
}: {
  type: EventType;
  bible?: string;
  power?: boolean;
  chosen?: boolean;
  count?: number;
  size?: keyof typeof MARK_SIZE;
  /** Named for a screen reader: the type, said by the caller. */
  label?: string;
  className?: string;
}) {
  const Icon = EVENT_TYPE_ICON[type];
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        "relative inline-grid shrink-0 place-items-center",
        MARK_SIZE[size],
        chosen ? "text-page" : "text-ink",
        className,
      )}
    >
      {(power || bible || chosen) && (
        <span
          className={cn(
            "absolute border-[1.5px]",
            power
              ? "inset-[32%] rotate-45 rounded-none border-current bg-current"
              : bible
                ? "inset-[6%] rounded-full"
                : "inset-[17%] rotate-45 rounded-none",
            !power && (chosen ? "border-ink bg-ink" : "border-ink bg-map-land"),
          )}
        />
      )}
      {!power && !bible && !chosen && (
        // icon only: a thin halo of map colour keeps it clear of coasts
        // and borders
        <Icon
          className="absolute size-[62%] text-map-land"
          strokeWidth={6}
          aria-hidden
        />
      )}
      {!power && (
        <Icon
          className={cn(
            "relative",
            bible || chosen ? "size-[46%]" : "size-[62%]",
          )}
          strokeWidth={2.25}
          aria-hidden
        />
      )}
      {count !== undefined && count > 1 && (
        <span className="absolute -top-1 -right-1.5 h-4 min-w-4 rounded-full bg-ink px-1 text-center font-ui text-xs leading-4 font-bold text-page tabular-nums ring-2 ring-page">
          {count}
        </span>
      )}
    </span>
  );
}
