"use client";

import { useId } from "react";
import { useCardPages } from "./card-pages";
import { ChipHoverCard } from "./chip-hover-card";
import { anchorOf, citeParts, type Notes } from "@/lib/content/footnotes";

/**
 * One superscript number, linked to its row in the Sources list. With a
 * pointer, hovering it (or focusing it from the keyboard) shows the source
 * in a hover card (Rob, 2026-12-08: "lets put the source as a hovercard on
 * the superscript link as well"); pressing it still jumps to the list. In
 * the card reader, where the list is a page of its own, it turns to that
 * page.
 */
export function Footnote({ id, notes }: { id: string; notes: Notes }) {
  const card = useId();
  const pages = useCardPages();
  const note = notes[id];
  if (!note) return null;
  const s = note.source;
  const anchor = anchorOf(id, notes);
  return (
    <sup className="ml-px font-ui text-[0.7em] leading-none">
      <a
        href={`#${anchor}`}
        onClick={
          pages?.sources !== undefined
            ? (e) => {
                e.preventDefault();
                pages.go(pages.sources!, anchor);
              }
            : undefined
        }
        data-hover-card={card}
        aria-label={s ? `Source ${note.n}: ${s.title}` : `Source ${note.n}`}
        className="px-px font-semibold text-cite no-underline hover:underline"
      >
        {note.n}
      </a>
      {s && (
        <ChipHoverCard popId={card}>
          <span className="block max-w-72 leading-snug">
            <span className="block text-xs text-ink-muted">
              Source {note.n}
            </span>
            <span className="mt-0.5 block font-medium">{s.title}</span>
            <span className="mt-0.5 block text-ink-muted">
              {s.author}
              {s.year ? `, ${s.year}` : ""}
              {s.publisher && s.publisher !== s.author
                ? ` · ${s.publisher}`
                : ""}
            </span>
          </span>
        </ChipHoverCard>
      )}
    </sup>
  );
}

/** Footnotes for a list of sources, as one run of superscripts. */
export function Footnotes({ ids, notes }: { ids: string[]; notes: Notes }) {
  return (
    <>
      {[...new Set(ids)]
        .filter((id) => notes[id])
        .sort((a, b) => notes[a].n - notes[b].n)
        .map((id, i) => (
          <span key={id}>
            {i > 0 && <sup className="font-ui text-[0.7em] text-cite">,</sup>}
            <Footnote id={id} notes={notes} />
          </span>
        ))}
    </>
  );
}

/** A paragraph of sheet prose with its `[^id]` citations as superscripts. */
export function Cited({ text, notes }: { text: string; notes: Notes }) {
  return (
    <>
      {citeParts(text).map((p, i, all) =>
        typeof p === "string" ? (
          p
        ) : (
          <span key={i}>
            {/* two sources side by side read "1,3", not "13" */}
            {i > 0 && typeof all[i - 1] !== "string" && (
              <sup className="font-ui text-[0.7em] text-cite">,</sup>
            )}
            <Footnote id={p.id} notes={notes} />
          </span>
        ),
      )}
    </>
  );
}
