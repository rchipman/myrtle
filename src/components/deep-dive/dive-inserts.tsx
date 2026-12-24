import type { ReactNode } from "react";
import type { DiveInsert, Source } from "@/lib/content/schema";
import { DiveArtCredit, DiveArtFigure } from "@/components/deep-dive/dive-art";
import { DiveDating, DiveTree } from "@/components/deep-dive/dive-interactive";
import { cn } from "@/lib/cn";
import { treeFaces } from "@/lib/content/dive-tree";
import { PANEL_RAISED } from "@/lib/ui";

/**
 * One thing set among a section's paragraphs. Pictures run wide or sit beside
 * the text; a Did you know goes to the margin at 1280 and up (out of the flow)
 * and inline below that; a pull quote and a primary-source block interrupt the column.
 */
export function DiveInsertView({
  insert,
  sources,
  said,
}: {
  insert: DiveInsert;
  sources: Map<string, Source>;
  /** The insert's clip key, `<section>/insert-<n>`, to mark what is read
   * aloud (dive-narration-player). */
  said?: string;
}): ReactNode {
  const mark = (part = "") => (said ? `dive:${said}${part}` : undefined);
  const titles = (ids: string[]) =>
    ids.map((id) => sources.get(id)?.title ?? id).join(" · ");
  switch (insert.kind) {
    case "figure":
      return (
        <figure
          data-said={mark()}
          className={cn(
            "my-8",
            insert.layout === "side" &&
              "sm:float-right sm:mt-1 sm:mb-4 sm:ml-6 sm:w-[46%]",
          )}
        >
          <DiveArtFigure
            art={insert.art}
            shape="banner"
            className="[&_figcaption]:hidden"
          />
          <figcaption
            data-said={mark("-caption")}
            className="pt-2 type-ui-caption text-ink-muted"
          >
            {insert.caption} <DiveArtCredit art={insert.art} />
          </figcaption>
        </figure>
      );
    case "pull":
      return (
        <blockquote
          data-said={mark()}
          className="my-10 border-y border-rule py-6 text-center"
        >
          <p className="font-read text-read-2 leading-read-tight font-medium text-balance">
            {insert.text}
          </p>
          {insert.by && (
            <footer className="mt-3 type-kicker text-ink-muted">
              {insert.by}
            </footer>
          )}
        </blockquote>
      );
    case "fact":
      // From 1280 (xl) the note sits in the margin out of the flow: a zero-height
      // anchor where it was holds its place beside the paragraph after it,
      // so a note longer than its text never makes the column taller and
      // pushes what follows down (dive-quote-spacing, Rob 2026-12-21). It
      // may run on beside what follows; MarginNotes keeps two from meeting.
      // Narrower, inline (at 1024 the margin is too narrow: it ran off screen).
      return (
        <div className="xl:relative xl:h-0">
          <aside
            data-margin-note
            data-said={mark()}
            className={cn(
              PANEL_RAISED,
              "my-8 p-4 font-ui xl:absolute xl:top-1 xl:left-full xl:my-0 xl:ml-8 xl:w-52",
            )}
          >
            <p className="type-kicker text-ink">Did you know? {insert.title}</p>
            <p className="mt-2 text-sm leading-relaxed">{insert.text}</p>
            <p className="mt-2 border-t border-rule pt-2 text-xs text-ink-muted">
              {titles(insert.sources)}
            </p>
          </aside>
        </div>
      );
    case "primary":
      return (
        <figure
          data-said={mark()}
          className="my-8 rounded-md border border-rule-strong bg-surface-sunken p-4 sm:p-5"
        >
          <p className="type-kicker text-ink">In their own words</p>
          <blockquote className="mt-2 font-read text-read-1 leading-read italic">
            {insert.text}
          </blockquote>
          <figcaption className="mt-3 font-ui text-sm text-ink-muted">
            <span className="text-ink">{insert.cite}</span> · {insert.edition}
          </figcaption>
          {insert.note && (
            <p className="mt-2 border-t border-rule pt-2 font-ui text-sm">
              {insert.note}
            </p>
          )}
          <p className="mt-2 font-ui text-xs text-ink-muted">
            {titles(insert.sources)}
          </p>
        </figure>
      );
    case "dating":
      return (
        <div data-said={mark()}>
          <DiveDating
            insert={insert}
            sourceTitles={Object.fromEntries(
              insert.positions
                .flatMap((p) => p.sources)
                .map((id) => [id, sources.get(id)?.title ?? id]),
            )}
          />
        </div>
      );
    case "tree":
      return (
        <div data-said={mark()}>
          <DiveTree insert={insert} faces={treeFaces(insert)} />
        </div>
      );
    case "gallery":
      return (
        <div data-said={mark()} className="my-8 font-ui">
          <p className="type-kicker text-ink">{insert.title}</p>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2">
            {insert.items.map((it, i) => (
              <li key={i}>
                <DiveArtFigure
                  art={it.art}
                  shape="card"
                  className="[&_figcaption]:hidden"
                />
                <div data-said={mark(`-item-${i + 1}`)}>
                  <p className="mt-2 text-xs text-ink-muted tabular-nums">
                    {it.year}
                  </p>
                  <p className="text-sm leading-relaxed">{it.caption}</p>
                </div>
                {it.art.image && (
                  <p className="mt-1 type-ui-caption text-ink-muted">
                    <DiveArtCredit art={it.art} />
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      );
  }
}
