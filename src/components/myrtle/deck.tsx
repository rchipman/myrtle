import { BookAward, type SealTier } from "./book-stamp";
import { artBg } from "@/lib/art-bg";
import { cn } from "@/lib/cn";

type Art = { src: string; focus: number };

/** A deck back's painting, with what stands in for it when it is AI art. */
export type DeckArt = Art & {
  /** The book's era sketch, shown over an AI back while the sketches show. */
  sketch?: string;
  /** An openly licensed painting of the book, shown with AI art off. */
  cc?: Art;
};

/** Where the site keeps AI art (globals.css, "AI art off"). */
const AI_ART = /\/art\/(portraits|scenes|marks|covers)\/(?!sketch\/)/;

/**
 * A book's award: its deck of key-idea cards, seen from the back, with a back
 * of the book's own. The cards come into colour one by one as the book's key
 * ideas are read, and the whole deck is in colour once every one is. Reading
 * the whole book sets its stamp (or, for a tested book, its wax seal) on the
 * deck's corner: the award, enhanced. Once the book is begun a faint stamp
 * shows there, to show what is there to earn.
 *
 * Until each book has its own painted back, a back shows a painting already
 * tied to the book (its bookmark's scene, else one of its cards), or the
 * book's name set as a monogram.
 */
export function Deck({
  name,
  art,
  share,
  bookmark,
  className,
}: {
  name: string;
  art?: DeckArt;
  /** Share of the deck earned, 0–1; undefined while the book has no cards yet. */
  share?: number;
  /** Chapters read (0–1), whether the stamp or seal is earned, and the seal's tier. */
  bookmark?: {
    fill: number;
    earned: boolean;
    tier?: SealTier | null;
    tested?: boolean;
  };
  className?: string;
}) {
  const lit = share === undefined ? 0 : share >= 1 ? 3 : Math.floor(share * 3);
  const stamp = bookmark && (bookmark.earned || bookmark.fill > 0);
  return (
    <span
      aria-hidden
      className={cn(
        "relative block h-[7.75rem] w-[5.5rem] shrink-0",
        className,
      )}
    >
      {[-8, 5, 0].map((turn, i) => (
        <span
          key={i}
          className={cn(
            "absolute top-3.5 left-1 flex h-26 w-[4.5rem] origin-bottom rounded-md border bg-surface-raised p-1",
            share === undefined
              ? "border-dashed border-rule-strong"
              : "border-rule shadow-raised",
          )}
          style={{ transform: `rotate(${turn}deg)` }}
        >
          <Back name={name} art={art} lit={i < lit} />
        </span>
      ))}
      {stamp && (
        <span className="absolute -right-3 -bottom-2 grid size-[60px] place-items-center">
          <BookAward
            book={name}
            earned={bookmark.earned}
            tier={bookmark.tier}
            tested={bookmark.tested}
            size={52}
          />
        </span>
      )}
    </span>
  );
}

function Back({
  name,
  art,
  lit,
}: {
  name: string;
  art?: DeckArt;
  lit: boolean;
}) {
  const ai = art && AI_ART.test(art.src);
  const layer = (a: Art, mode: "on" | "off") => (
    <span
      data-deck-standin={mode}
      className={cn(
        "absolute inset-0 z-[1] bg-cover",
        !lit && "opacity-45 grayscale",
      )}
      style={{
        backgroundImage: artBg(a.src, 160),
        backgroundPosition: `${a.focus}% 50%`,
      }}
    />
  );
  return (
    <span className="relative flex flex-1 items-center justify-center overflow-hidden rounded-sm border border-double border-rule-strong">
      {ai && art.sketch && layer({ src: art.sketch, focus: 50 }, "on")}
      {ai && art.cc && layer(art.cc, "off")}
      {art ? (
        <span
          className={cn(
            "absolute inset-0 bg-cover",
            !lit && "opacity-45 grayscale",
          )}
          style={{
            backgroundImage: artBg(art.src, 160),
            backgroundPosition: `${art.focus}% 50%`,
          }}
        />
      ) : (
        <span
          className={cn(
            "px-1 text-center font-reading text-sm leading-tight",
            lit ? "text-ink" : "text-ink-muted",
          )}
        >
          {name}
        </span>
      )}
    </span>
  );
}
