import type { CardFaceDisplay } from "@/lib/card-faces";
import { DeckCard } from "./deck-card";

/**
 * A collectible card (docs/plans/card-collection.md): the one key-idea card
 * (DeckCard), face up once collected, face down until then. Kept under this
 * name for the places that show it: My Journey, the review, the path steps
 * and the end of an idea.
 */
export function CollectibleCard({
  face,
  collected,
  strength,
  practice,
  explorer,
  captioned,
  turnsUp,
  heading = "h3",
  width = 240,
  link,
  className,
}: {
  face: CardFaceDisplay;
  collected: boolean;
  strength?: number;
  practice?: boolean;
  /** Earned by reading, its questions not all answered. */
  explorer?: boolean;
  /** Off where the page around it says how its diamond turns gold. */
  captioned?: boolean;
  /** Just earned: starts face down and turns up by itself. */
  turnsUp?: boolean;
  heading?: "h2" | "h3" | "h4";
  /** 180 small, 240 in a grid, 300 alone. */
  width?: number;
  /** Off where the card is shown inside its own deck. */
  link?: boolean;
  className?: string;
}) {
  return (
    <DeckCard
      face={face}
      collected={collected}
      strength={strength}
      practice={practice}
      explorer={explorer}
      captioned={captioned}
      turnsUp={turnsUp}
      heading={heading}
      width={width}
      link={link}
      className={className}
    />
  );
}
