/**
 * Each theme's emblem: a plain sign of the idea, never a figure of God.
 * Sin is a target, for the Bible's word "missing the mark". Shown on its own
 * until a theme has its sketch, and in place of the sketch when the reader
 * hides AI art.
 */
import {
  BookCopy,
  BookOpenText,
  Ear,
  Feather,
  Languages,
  Library,
  Printer,
  Search,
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

/** The Read page timeline's steps (placeholder-canon-<step>), for when AI art is off. */
const CANON: Record<string, LucideIcon> = {
  "told-aloud": Ear,
  "written-down": Feather,
  greek: Languages,
  canon: Library,
  masoretes: BookCopy,
  printed: Printer,
  kjv: Crown,
  scrolls: Search,
  today: BookOpenText,
};

export function canonEmblem(step: string): LucideIcon | undefined {
  return CANON[step];
}
