"use client";

import { Fragment, useId } from "react";
import { useCardPages } from "./card-pages";
import { ChipHoverCard } from "./chip-hover-card";
import {
  anchorOf,
  citeParts,
  citeRuns,
  type Notes,
} from "@/lib/content/footnotes";

// Rows a run of cites lit up, cleared when the next one is followed.
let marked: Element[] = [];

/**
 * Light up these Sources rows (by id) the way a jump to one row lights it
 * (:target), so a run of cites shows all its rows together; the last ones
 * lit go dark. Returns the first row, to scroll to.
 */
export function markRows(ids: string[]): Element | null {
  for (const el of marked) el.removeAttribute("data-current");
  marked = ids.flatMap((id) => document.getElementById(id) ?? []);
  for (const el of marked) {
    el.setAttribute("data-current", "");
    // a row folded away under "Show N more sources" opens to be seen
    const fold = el.closest("details");
    if (fold) fold.open = true;
  }
  return marked[0] ?? null;
}

const SUP = "ml-px font-ui text-[0.7em] leading-none";
// The number stays small, but a tap lands on a 24px-tall area around it
// (design review of inline-sources-phone-fixes: tap targets 24px at least).
const LINK =
  "relative px-px font-semibold text-cite no-underline hover:underline before:absolute before:-inset-x-1 before:-inset-y-2 before:content-['']";

/**
 * One superscript number, or one for a run of three or more (7-12), linked
 * to its rows in the Sources list. With a pointer, hovering it (or focusing
 * it from the keyboard) shows the sources in a hover card (Rob, 2026-12-08:
 * "lets put the source as a hovercard on the superscript link as well");
 * pressing it still jumps to the list, lighting every row of a run. In the
 * card reader, where the list is a page of its own, it turns to that page.
 */
function Cite({ ids, notes }: { ids: string[]; notes: Notes }) {
  const card = useId();
  const pages = useCardPages();
  const first = notes[ids[0]];
  const last = notes[ids.at(-1)!];
  if (!first) return null;
  const anchors = ids.map((id) => anchorOf(id, notes));
  const run = ids.length > 1;
  const label = run ? `${first.n}–${last.n}` : `${first.n}`;
  const sources = ids.flatMap((id) => notes[id].source ?? []);
  return (
    <sup className={SUP}>
      <a
        href={`#${anchors[0]}`}
        onClick={
          pages?.sources !== undefined
            ? (e) => {
                e.preventDefault();
                pages.go(pages.sources!, run ? anchors : anchors[0]);
              }
            : () => markRows(anchors)
        }
        data-hover-card={card}
        aria-label={
          run
            ? `Sources ${first.n} to ${last.n}`
            : first.source
              ? `Source ${first.n}: ${first.source.title}`
              : `Source ${first.n}`
        }
        className={LINK}
      >
        {label}
      </a>
      {sources.length > 0 && (
        <ChipHoverCard popId={card}>
          <span className="block max-w-72 leading-snug">
            <span className="block text-xs text-ink-muted">
              {run ? "Sources" : "Source"} {label}
            </span>
            {run ? (
              <span className="mt-0.5 block space-y-0.5">
                {ids.map((id) => (
                  <span key={id} className="block">
                    <span className="text-ink-muted tabular-nums">
                      {notes[id].n}.
                    </span>{" "}
                    {notes[id].source?.title}
                  </span>
                ))}
              </span>
            ) : (
              <>
                <span className="mt-0.5 block font-medium">
                  {sources[0].title}
                </span>
                <span className="mt-0.5 block text-ink-muted">
                  {sources[0].author}
                  {sources[0].year ? `, ${sources[0].year}` : ""}
                  {sources[0].publisher &&
                  sources[0].publisher !== sources[0].author
                    ? ` · ${sources[0].publisher}`
                    : ""}
                </span>
              </>
            )}
          </span>
        </ChipHoverCard>
      )}
    </sup>
  );
}

/** One superscript number, linked to its row in the Sources list. */
export function Footnote({ id, notes }: { id: string; notes: Notes }) {
  return <Cite ids={[id]} notes={notes} />;
}

/**
 * Footnotes for a list of sources, as one run of superscripts: "1,3", and
 * three or more numbers in a row as one "7–12".
 */
export function Footnotes({ ids, notes }: { ids: string[]; notes: Notes }) {
  return (
    <>
      {citeRuns(ids, notes).map((run, i) => (
        <span key={run[0]}>
          {/* two sources side by side read "1,3", not "13" */}
          {i > 0 && <sup className="font-ui text-[0.7em] text-cite">,</sup>}
          <Cite ids={run} notes={notes} />
        </span>
      ))}
    </>
  );
}

/** A paragraph of sheet prose with its `[^id]` citations as superscripts. */
export function Cited({ text, notes }: { text: string; notes: Notes }) {
  // cites side by side go together, so a run of them reads as one 7-12
  const groups: (string | string[])[] = [];
  for (const p of citeParts(text)) {
    const last = groups.at(-1);
    if (typeof p === "string") groups.push(p);
    else if (Array.isArray(last)) last.push(p.id);
    else groups.push([p.id]);
  }
  return (
    <>
      {groups.map((g, i) =>
        typeof g === "string" ? (
          <Fragment key={i}>{g}</Fragment>
        ) : (
          <Footnotes key={i} ids={g} notes={notes} />
        ),
      )}
    </>
  );
}
