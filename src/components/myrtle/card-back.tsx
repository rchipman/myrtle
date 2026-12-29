import Image from "@/components/myrtle/media-image";
import type { CSSProperties } from "react";
import { Flower } from "@/components/myrtle/brand";
import { Sprig } from "@/components/myrtle/ornament";
import {
  EraMark,
  eraFrame,
  type FrameStyle,
} from "@/components/myrtle/era-marks";
import type { CardBackView } from "@/lib/content/card-back";
import { cn } from "@/lib/cn";

/** On the glass the flower's lines go deep brown to read over any painting. */
const DEEP = {
  "--flower-line": "#3a2a14",
  "--flower-heart": "#3a2a14",
} as CSSProperties;

const GILT = "color-mix(in srgb, var(--gilt) 85%, transparent)";

const GLASS: Record<"smoke" | "frost", CSSProperties> = {
  smoke: {
    background: "rgba(24, 17, 12, 0.49)",
    backdropFilter: "blur(8px) saturate(1.1)",
    WebkitBackdropFilter: "blur(8px) saturate(1.1)",
  },
  frost: {
    background: "rgba(250, 245, 236, 0.53)",
    backdropFilter: "blur(10px) saturate(1.2)",
    WebkitBackdropFilter: "blur(10px) saturate(1.2)",
  },
};

/** How wide the gap in the frame's foot is, where the sprig breaks the line. */
const GAP = "4.4em";

/**
 * The inset gilt frame in the era's style. Its bottom line is drawn as two
 * runs with a gap in the middle, so the myrtle sprig breaks the line.
 */
function Frame({ style: f }: { style: FrameStyle }) {
  const box = (inset: string, border: string) => (
    <span key={inset}>
      <span
        className="absolute"
        style={{ inset, border, borderBottom: "none" }}
      />
      {(["left", "right"] as const).map((side) => (
        <span
          key={side}
          className="absolute"
          style={{
            bottom: inset,
            [side]: inset,
            width: `calc(50% - ${inset} - ${GAP} / 2)`,
            borderTop: border,
          }}
        />
      ))}
    </span>
  );
  if (f === "double") return box("0.65em", `3px double ${GILT}`);
  if (f === "twin")
    return (
      <>
        {box("0.6em", `1px solid ${GILT}`)}
        {box("0.9em", `1px solid ${GILT}`)}
      </>
    );
  return box("0.75em", `${f === "dotted" ? 1.5 : 1}px ${f} ${GILT}`);
}

/**
 * A key-idea card seen from the back (Rob, 2026-12-10, mock at
 * /tfl/mocks/card-backs): the book's painting full-bleed, a thin gilt frame
 * inset, the era's mark in a glass diamond, and the myrtle sprig breaking the
 * frame's bottom line. No cast or name at any size (Rob, 2026-12-15: it looks
 * better small, no reason to change it large). Uncollected cards lie face down
 * on it; `faded` greys it, for a card still to earn.
 *
 * Everything is sized in em off the card's width, so one back serves a shelf
 * card and a thumbnail.
 */
export function CardBack({
  back,
  width = 224,
  faded = false,
  mark = "era",
  glass: glassProp,
  sizes = `${width}px`,
  scrim = true,
  className,
}: {
  back: CardBackView;
  width?: number;
  faded?: boolean;
  /** The centrepiece: the book's era mark (mock), or the myrtle flower. */
  mark?: "era" | "flower";
  /** Overrides the book's picked glass (dark smoke with gilt lines, or frost with brown). */
  glass?: "smoke" | "frost";
  /** The painting's width for the browser to fetch, wider than the card when
   * a landscape painting must stay sharp once cropped. */
  sizes?: string;
  /** The shading over the painting; off on the smallest cards. */
  scrim?: boolean;
  className?: string;
}) {
  const frame = eraFrame(mark === "era" ? back.era : undefined);
  const glass = glassProp ?? back.glass;
  const pane = GLASS[glass];
  return (
    <span
      aria-hidden
      className={cn(
        "relative block aspect-[5/7] shrink-0 overflow-hidden rounded-md border border-rule bg-ink shadow-raised",
        faded && "opacity-75 grayscale-[0.7]",
        className,
      )}
      style={{ width, fontSize: width / 16 }}
    >
      {back.painting && (
        <Image
          src={back.painting.src}
          alt=""
          fill
          sizes={sizes}
          className="absolute inset-0 size-full object-cover"
          style={{
            objectPosition: `${back.painting.focus[0]}% ${back.painting.focus[1]}%`,
          }}
        />
      )}
      {scrim && (
        <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
      )}
      <Frame style={frame} />
      <span
        className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ top: "50%" }}
      >
        <span
          className="flex rotate-45 items-center justify-center"
          style={{
            width: "3.5em",
            height: "3.5em",
            ...pane,
            // the double rule on every diamond (Rob, 2026-12-10); the frame varies
            outline: `3px double ${GILT}`,
            outlineOffset: "0.18em",
          }}
        >
          <svg
            viewBox="-26 -26 52 52"
            aria-hidden
            className="-rotate-45"
            style={
              {
                ...DEEP,
                "--mark": glass === "smoke" ? "var(--gilt)" : "#3a2a14",
                width: "2.6em",
                height: "2.6em",
              } as CSSProperties
            }
          >
            {mark === "era" && back.era ? (
              <EraMark era={back.era} />
            ) : (
              <Flower />
            )}
          </svg>
        </span>
      </span>
      <span
        className="absolute left-1/2 flex -translate-x-1/2 translate-y-1/2 justify-center"
        style={{
          bottom: "0.75em",
          width: GAP,
        }}
      >
        <Sprig className="h-[1.3em] w-[3.6em] text-gilt" />
      </span>
    </span>
  );
}
