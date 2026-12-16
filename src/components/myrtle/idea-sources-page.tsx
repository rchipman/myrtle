import { Library } from "lucide-react";
import Link from "@/components/myrtle/link";
import type { Notes } from "@/lib/content/footnotes";
import type { Source } from "@/lib/content/schema";
import { PagePill } from "./card-pages";
import { IdeaPage } from "./idea-page-parts";
import { SourcesList } from "./sources-list";

/** The most the card reader lists; the idea's page has the rest. */
const SHOWN = 7;

/**
 * The card reader's closing page before the questions (idea-inline-sources,
 * mock A): the idea's sources, numbered as its pages' blue superscripts
 * are, each with pills back to the pages that cite it ("On page 4") or, when
 * only the Evidence cites it, "In the Evidence". Words only, like the other
 * reading pages.
 */
export function IdeaSourcesPage({
  sources,
  notes,
  pages,
  ideaHref,
}: {
  sources: Source[];
  notes: Notes;
  /** Source id → the pages that cite it (`citedPages`). */
  pages: Map<string, number[]>;
  /** The idea's front page, which lists every source with its evidence. */
  ideaHref: string;
}) {
  const shown = sources.slice(0, SHOWN);
  const more = sources.length - shown.length;
  const inProse = pages.size > 0;
  return (
    <IdeaPage>
      <p className="flex items-center gap-1.5 type-kicker text-ink">
        <Library aria-hidden className="size-4" />
        Sources
      </p>
      <h3 className="mt-1 type-headline-m text-balance">
        Where this idea’s facts come from
      </h3>
      <p className="mt-2 max-w-(--read-measure) font-ui text-sm leading-relaxed text-ink-muted">
        {inProse ? (
          <>
            The small blue numbers in the pages
            <sup className="ml-px font-semibold text-cite">1</sup> point here.
          </>
        ) : (
          "What this idea says beyond the Bible rests on these."
        )}{" "}
        A title opens what we know about the source; Website goes to the source
        itself.
      </p>
      <div className="mt-4 max-w-2xl">
        <SourcesList
          sources={shown}
          notes={notes}
          heading={null}
          brief
          extra={(s) => {
            const on = pages.get(s.id);
            return on ? (
              <span className="flex flex-wrap items-center gap-1.5">
                On
                {on.map((p) => (
                  <PagePill key={p} page={p} />
                ))}
              </span>
            ) : (
              <span>In the Evidence</span>
            );
          }}
        />
        <p className="mt-2 border-t border-rule pt-3 font-ui text-xs text-ink-muted">
          {more > 0 && (
            <>
              {more} more on the{" "}
              <Link href={ideaHref} className="link-underline hover:text-ink">
                idea’s page, with its evidence
              </Link>{" "}
              ·{" "}
            </>
          )}
          How we choose them:{" "}
          <Link href="/sources" className="link-underline hover:text-ink">
            Our sources
          </Link>
        </p>
      </div>
    </IdeaPage>
  );
}
