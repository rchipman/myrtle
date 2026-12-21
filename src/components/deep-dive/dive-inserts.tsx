import type { ReactNode } from "react";
import type { DiveInsert, Source } from "@/lib/content/schema";
import { DiveArtCredit, DiveArtFigure } from "@/components/deep-dive/dive-art";
import { DiveDating, DiveTree } from "@/components/deep-dive/dive-interactive";
import { cn } from "@/lib/cn";
import { PANEL_RAISED } from "@/lib/ui";

/**
 * One thing set among a section's paragraphs. Pictures run wide or sit beside
 * the text; a Did you know goes to the margin on desktop and inline on a
 * phone; a pull quote and a primary-source block interrupt the column.
 */
export function DiveInsertView({
  insert,
  sources,
}: {
  insert: DiveInsert;
  sources: Map<string, Source>;
}): ReactNode {
  const titles = (ids: string[]) =>
    ids.map((id) => sources.get(id)?.title ?? id).join(" · ");
  switch (insert.kind) {
    case "figure":
      return (
        <figure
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
          <figcaption className="pt-2 type-ui-caption text-ink-muted">
            {insert.caption} <DiveArtCredit art={insert.art} />
          </figcaption>
        </figure>
      );
    case "pull":
      return (
        <blockquote className="my-10 border-y border-rule py-6 text-center">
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
      return (
        <aside
          className={cn(
            PANEL_RAISED,
            "my-8 p-4 font-ui lg:float-right lg:mt-1 lg:mb-4 lg:-mr-56 lg:ml-6 lg:w-52",
          )}
        >
          <p className="type-kicker text-ink">Did you know? {insert.title}</p>
          <p className="mt-2 text-sm leading-relaxed">{insert.text}</p>
          <p className="mt-2 border-t border-rule pt-2 text-xs text-ink-muted">
            {titles(insert.sources)}
          </p>
        </aside>
      );
    case "primary":
      return (
        <figure className="my-8 rounded-md border border-rule-strong bg-surface-sunken p-4 sm:p-5">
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
        <DiveDating
          insert={insert}
          sourceTitles={Object.fromEntries(
            insert.positions
              .flatMap((p) => p.sources)
              .map((id) => [id, sources.get(id)?.title ?? id]),
          )}
        />
      );
    case "tree":
      return <DiveTree insert={insert} />;
    case "gallery":
      return (
        <div className="my-8 font-ui">
          <p className="type-kicker text-ink">{insert.title}</p>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2">
            {insert.items.map((it, i) => (
              <li key={i}>
                <DiveArtFigure
                  art={it.art}
                  shape="card"
                  className="[&_figcaption]:hidden"
                />
                <p className="mt-2 text-xs text-ink-muted tabular-nums">
                  {it.year}
                </p>
                <p className="text-sm leading-relaxed">{it.caption}</p>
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
