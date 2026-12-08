import {
  Anchor,
  Apple,
  Compass,
  Crown,
  DoorOpen,
  Footprints,
  Gift,
  Globe,
  Heart,
  HeartHandshake,
  KeyRound,
  Link2,
  Mountain,
  Rainbow,
  Scale,
  Scroll,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Sunrise,
  Target,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Each theme's emblem: a plain sign of the idea, never a figure of God.
 * Sin is a target, for the Bible's word "missing the mark".
 */
const EMBLEM: Record<string, LucideIcon> = {
  blessing: Sparkles,
  covenant: Rainbow,
  creation: Sprout,
  discipleship: Footprints,
  faith: Mountain,
  forgiveness: HeartHandshake,
  grace: Gift,
  hope: Anchor,
  "image-of-god": UserRound,
  "jews-and-gentiles": Users,
  "kingdom-of-god": Crown,
  law: Scroll,
  love: Heart,
  loyalty: Link2,
  messiah: Star,
  nations: Globe,
  passover: DoorOpen,
  promise: Sunrise,
  providence: Compass,
  redemption: KeyRound,
  resurrection: Sun,
  righteousness: Scale,
  sin: Target,
  "the-fall": Apple,
};

/**
 * A theme's medallion, the size of a person's portrait beside it (Rob,
 * 2026-12-08): a gilt ring around the theme's emblem. Unknown themes get
 * the myrtle sparkle.
 */
export function ThemeMedallion({
  id,
  size = 44,
  className,
}: {
  id: string;
  size?: number;
  className?: string;
}) {
  return (
    <Medallion
      icon={EMBLEM[id] ?? Sparkles}
      size={size}
      className={className}
    />
  );
}

/** A gilt-ringed round emblem around any icon. */
export function Medallion({
  icon: Icon,
  size = 44,
  className,
}: {
  icon: LucideIcon;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full border-2 border-gilt bg-surface-sunken text-ink shadow-[inset_0_0_0_3px_var(--surface-raised)]",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Icon
        style={{ width: size * 0.45, height: size * 0.45 }}
        strokeWidth={1.5}
      />
    </span>
  );
}
