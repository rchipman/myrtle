"use client";

import Link from "@/components/myrtle/link";

/** What a "On the map" link asks for: a place (index id) or a key event. */
export type MapAsk = {
  focus?: string;
  /** Asked by the read-along, not the reader: not if the reader closed the map. */
  auto?: boolean;
};
export const MAP_EVENT = "myrtle:map";
/** Wide enough for the mini-map beside the text; narrower goes to the Atlas. */
const WIDE = "(min-width: 1024px)";

/**
 * A link to see a place or event on the map. On a wide screen in the reader
 * it opens the mini-map beside the text (Rob, 2026-12-07: "in the bottom
 * right corner (on desktop) like a mini-map"); elsewhere it goes to the Atlas.
 */
export function MapLink({
  href,
  focus,
  className,
  children,
}: {
  href: string;
  focus?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      data-map-link
      className={className}
      onClick={(e) => {
        if (!matchMedia(WIDE).matches) return;
        const ask = new CustomEvent<MapAsk>(MAP_EVENT, {
          detail: { focus },
          cancelable: true,
        });
        // the mini-map takes it (and cancels) when it's on the page
        if (!window.dispatchEvent(ask)) e.preventDefault();
      }}
    >
      {children}
    </Link>
  );
}
