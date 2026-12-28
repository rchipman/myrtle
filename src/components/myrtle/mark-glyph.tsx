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
import type { ReactNode } from "react";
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

/**
 * A marked word with its glyph held to its last word: a glyph is a picture to
 * the browser, so the line could otherwise break before it and leave it, with
 * the comma after it, at the start of the next line.
 */
export function HeldGlyph({ text, glyph }: { text: string; glyph: ReactNode }) {
  const cut = text.search(/\S+\s*$/);
  return (
    <>
      {text.slice(0, Math.max(cut, 0))}
      <span className="whitespace-nowrap">
        {text.slice(Math.max(cut, 0))}
        {glyph}
      </span>
    </>
  );
}

/**
 * A chip with the comma, full stop or closing quote after it, so a line never
 * starts with the mark. Only the join is held: the chip's own words still
 * wrap, and so do its cards (.held-chip, globals.css).
 */
export function HeldChip({ chip, tail }: { chip: ReactNode; tail: ReactNode }) {
  return (
    <span className="held-chip">
      {chip}
      {tail}
    </span>
  );
}

/** A marked name's glyph (lib/marks.ts), sized and set like the Then & Now one. */
export function MarkGlyph({ mark }: { mark?: MarkKind }) {
  if (!mark) return null;
  const Icon = ICON[mark];
  return <Icon aria-hidden className="mention-glyph" strokeWidth={1.75} />;
}
