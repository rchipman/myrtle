/**
 * Hide artworks with nudity (Rob, 2026-12-08). Historical art shows as it is
 * by default. A picture tagged `nudity: true` carries a `swap` (usually the
 * same work cropped so the nudity is out of frame), and the reader can turn
 * on "Hide artworks with nudity" in Settings.
 *
 * <ArtSwap> renders a picture through a render function: once when it has no
 * swap, or twice when it has one, the artwork wrapped in [data-art-nude] and
 * its swap in [data-art-swap]. The wrappers are display: contents, so both
 * sit in the same frame with the same crop and sizing, and globals.css
 * ("Hide artworks with nudity") shows exactly one, keyed on
 * <html data-nudity="hide">. Use it for the caption too, so the title,
 * credit and alt text follow the picture that shows.
 *
 * When `paired` is true the render function must not preload or eager-load:
 * a lazy image under display: none is never fetched, so the hidden copy
 * costs nothing.
 *
 * Works in server and client components. Client code that needs the one
 * picture showing (a lightbox, say) uses shownPicture with useHideNudity.
 */
import type { ReactNode } from "react";

/** The fields a swap replaces. */
export type SwapFields = {
  src: string;
  alt: string;
  title?: string;
  credit?: string;
  sourceUrl?: string;
  focus?: readonly [number, number];
};

/** Any picture record that may carry a nudity swap. */
export type Swappable = SwapFields & {
  nudity?: true;
  swap?: SwapFields;
};

/** The picture as its swap: the swap's fields over the original's, with no nudity or swap left. */
export function asSwap<T extends Swappable>(img: T): T {
  const s = img.swap;
  if (!s) return img;
  return {
    ...img,
    src: s.src,
    alt: s.alt,
    title: s.title ?? img.title,
    credit: s.credit ?? img.credit,
    sourceUrl: s.sourceUrl ?? img.sourceUrl,
    focus: s.focus,
    nudity: undefined,
    swap: undefined,
  } as T;
}

/**
 * The nudity tag and swap of a picture record, trimmed to the fields a page
 * needs, for mappers that copy a picture field by field (spread it in).
 */
export function swapPart(img: { nudity?: true; swap?: SwapFields }): {
  nudity?: true;
  swap?: SwapFields;
} {
  const s = img.swap;
  if (!s) return {};
  return {
    nudity: true,
    swap: {
      src: s.src,
      alt: s.alt,
      title: s.title,
      credit: s.credit,
      sourceUrl: s.sourceUrl,
      ...(s.focus && { focus: s.focus }),
    },
  };
}

/**
 * A picture faint behind a focus card (focus-card.tsx): a src, or an
 * artwork with nudity and its swap's src, picked by the reader's setting.
 */
/** A backdrop: a picture, or one with its nudity swap and/or the AI sketch
 * shown in its place while AI art is on (a step's sketch; Rob, 2026-12-13). */
export type Backdrop = string | { src: string; swap?: string; ai?: string };

export function backdropOf(
  img: { src: string; swap?: { src: string } } | undefined,
): Backdrop | undefined {
  if (!img) return undefined;
  return img.swap ? { src: img.src, swap: img.swap.src } : img.src;
}

/** The picture that shows for this reader: the swap when they hide nudity and there is one. */
export function shownPicture<T extends Swappable>(
  img: T,
  hideNudity: boolean,
): T {
  return hideNudity && img.swap ? asSwap(img) : img;
}

export function ArtSwap<T extends Swappable>({
  img,
  children,
}: {
  img: T;
  /** Draws one picture; `paired` means two are in the frame, so load lazily and never preload. */
  children: (pic: T, paired: boolean) => ReactNode;
}) {
  if (!img.swap) return <>{children(img, false)}</>;
  return (
    <>
      {/* relative only for next/image's fill check, which looks at the img's
          parent: a display: contents element has no box, so the picture is
          still placed in the frame around it */}
      <span data-art-nude="" className="relative contents">
        {children(img, true)}
      </span>
      <span data-art-swap="" className="relative contents">
        {children(asSwap(img), true)}
      </span>
    </>
  );
}
