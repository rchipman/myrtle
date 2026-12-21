"use client";

import { useEffect } from "react";

/** Space kept between two margin notes, in px. */
const GAP = 16;
/** Space kept between a note and the article's widest block, in px. */
const CLEAR = 16;

/**
 * Keeps a dive's margin notes (Did you know?, `data-margin-note`) from
 * meeting. From 1280 wide each sits in the margin out of the flow, beside the
 * paragraph it comes before (dive-inserts.tsx), so a long one may run on
 * past the next note's place: that next note moves down to start below it.
 * Nothing in the column moves. Narrower, the notes are inline and this
 * leaves them alone. Renders nothing.
 */
export function MarginNotes() {
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 80rem)");
    const place = () => {
      const notes = [
        ...document.querySelectorAll<HTMLElement>("[data-margin-note]"),
      ];
      for (const n of notes)
        Object.assign(n.style, { translate: "", left: "", marginLeft: "" });
      if (!wide.matches) return;
      let floor = -Infinity;
      for (const n of notes) {
        // clear of the article's widest block (quote stacks, views, the
        // timeline run wider than the text, and a narrow reading measure
        // makes the text narrower still), not only the paragraph
        const article = n.closest("article")?.getBoundingClientRect();
        const anchor = n.parentElement?.getBoundingClientRect();
        if (article && anchor)
          Object.assign(n.style, {
            left: `${Math.ceil(article.right - anchor.left + CLEAR)}px`,
            marginLeft: "0",
          });
        const r = n.getBoundingClientRect();
        const push = Math.max(0, floor + GAP - r.top);
        if (push) n.style.translate = `0 ${Math.ceil(push)}px`;
        floor = r.bottom + push;
      }
    };
    place();
    // text size, fonts and pictures arriving all move the paragraphs
    const seen = new ResizeObserver(place);
    seen.observe(document.body);
    wide.addEventListener("change", place);
    void document.fonts?.ready.then(place);
    return () => {
      seen.disconnect();
      wide.removeEventListener("change", place);
    };
  }, []);
  return null;
}
