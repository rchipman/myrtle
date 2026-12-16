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
