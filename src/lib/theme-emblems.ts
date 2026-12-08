/**
 * Each theme's emblem: a plain sign of the idea, never a figure of God.
 * Sin is a target, for the Bible's word "missing the mark". Shown on its own
 * until a theme has its sketch, and in place of the sketch when the reader
 * hides AI art.
 */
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

export function themeEmblem(id: string): LucideIcon {
  return EMBLEM[id] ?? Sparkles;
}
