import {
  Castle,
  Crown,
  Feather,
  Gem,
  Landmark,
  Map as MapIcon,
  MapPin,
  Mountain,
  Sparkle,
  Tent,
  UserRound,
} from "lucide-react";
import type { MarkKind } from "@/lib/marks";

const ICON = {
  person: UserRound,
  group: Tent,
  power: Crown,
  town: Castle,
  land: MapIcon,
  landmark: Mountain,
  place: MapPin,
  spirit: Feather,
  "other-god": Landmark,
  object: Gem,
  theme: Sparkle,
} satisfies Record<MarkKind, unknown>;

/** A marked name's glyph (lib/marks.ts), sized and set like the Then & Now one. */
export function MarkGlyph({ mark }: { mark?: MarkKind }) {
  if (!mark) return null;
  const Icon = ICON[mark];
  return <Icon aria-hidden className="mention-glyph" strokeWidth={1.75} />;
}
