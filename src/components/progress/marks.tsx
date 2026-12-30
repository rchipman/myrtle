/**
 * The small marks the reading pages share with My Journey: a card's corner
 * diamond and a book's round emblem. Kept apart from journey-row so a
 * chapter or session page doesn't load the covers and the passport with them.
 */
import { EraMark } from "@/components/myrtle/era-marks";
import { COVER_TONE, spineArt } from "@/lib/spine-sketch";
import type { EraId } from "@/lib/story";

export const GILT = "#e9c86a";

/** The foil on a book's leather. */
export const COVER_FOIL = "#cfae62";

/** What a book cover needs: its name, its kind of book, and its era. */
export type CoverBook = {
  osis: string;
  name: string;
  era?: EraId;
  genre?: string;
};

/**
 * A collected card's corner mark (Rob, 2026-12-12): a gold diamond once its
 * questions are all answered right, an open one while it is only earned by
 * reading (Rob, 2026-12-29). Answering later fills it in.
 */
export function CardMark({ scholar }: { scholar: boolean }) {
  return (
    <svg
      aria-label={scholar ? "Answered" : "Earned by reading"}
      className="absolute top-1.5 right-1.5 drop-shadow-[0_0_1px_rgba(40,30,10,.5)]"
      width={12}
      height={12}
      viewBox="-6 -6 12 12"
    >
      <path
        d="M0 -4.6 L4.6 0 L0 4.6 L-4.6 0 Z"
        fill={scholar ? GILT : "none"}
        stroke={scholar ? "#c9a24a" : "#9da3a8"}
        strokeWidth={scholar ? 0.8 : 1.3}
      />
    </svg>
  );
}

/**
 * A book at list size: just its cover's era emblem in foil, on a round of its
 * own leather, the size of the medallions beside it. A whole cover can't be
 * read this small (Rob, 2026-12-13).
 */
export function BookEmblem({ s, size = 32 }: { s: CoverBook; size?: number }) {
  const tone = COVER_TONE[spineArt(s.osis, true)] ?? COVER_TONE["dark-1"];
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(120% 120% at 35% 25%, ${tone[0]} 0%, ${tone[1]} 55%, ${tone[2]} 100%)`,
        boxShadow: `inset 0 0 0 1.5px ${COVER_FOIL}66, 0 1px 2px rgba(40,30,10,.25)`,
      }}
    >
      {s.era && (
        <svg
          viewBox="-26 -26 52 52"
          width={size * 0.6}
          height={size * 0.6}
          style={{ ["--mark" as string]: COVER_FOIL }}
        >
          <EraMark era={s.era} />
        </svg>
      )}
    </span>
  );
}
