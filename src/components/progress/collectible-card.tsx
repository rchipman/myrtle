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
  heading = "h3",
  width = 240,
  className,
}: {
  face: CardFaceDisplay;
  collected: boolean;
  strength?: number;
  practice?: boolean;
  heading?: "h2" | "h3" | "h4";
  /** 180 small, 240 in a grid, 300 alone. */
  width?: number;
  className?: string;
}) {
  return (
    <DeckCard
      face={face}
      collected={collected}
      strength={strength}
      practice={practice}
      heading={heading}
      width={width}
      className={className}
    />
  );
}
