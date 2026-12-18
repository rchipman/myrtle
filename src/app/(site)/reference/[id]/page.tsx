import type { Metadata } from "next";
import { breadcrumbs, canonical, describe, referenceTitle } from "@/lib/seo";
import { glossed } from "@/components/myrtle/glossed";
import { notFound } from "next/navigation";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { claimSourceIds } from "@/lib/content/read";
import {
  sourcesById,
  visibleReference,
  visibleReferenceEntry,
} from "@/lib/content/site-content";
import {
  describeModern,
  rangeSentence,
  THEN_NOW_KIND_LABEL,
} from "@/lib/then-now";
import { prerenderFew } from "@/lib/prerender";
import { PANEL_RAISED, PANEL_HEADING } from "@/lib/ui";
import { cn } from "@/lib/cn";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visibleReference().map((t) => ({ id: t.id }));
  return params.length > 0 ? prerenderFew(params) : [{ id: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/reference/[id]">): Promise<Metadata> {
  const entry = visibleReferenceEntry((await params).id);
  return entry
    ? {
        title: referenceTitle(entry.term),
        description: describe(entry.summary),
        ...canonical(`/reference/${entry.id}`),
      }
    : {};
}

/** The page depends wholly on the URL; opting out lets `notFound()` return a real 404. */
export const instant = false;

const HEADING = `mb-3 ${PANEL_HEADING}`;

export default async function Page({ params }: PageProps<"/reference/[id]">) {
  const entry = visibleReferenceEntry((await params).id);
  if (!entry) notFound();

  const modern = entry.modern && describeModern(entry.modern);
  const sources = sourcesById(claimSourceIds(entry.claims));
  const [summary, ...body] = glossed(
    [entry.summary, ...entry.body],
    `ref-${entry.id}`,
    { selfTerm: entry.id },
  );

  return (
    <div className="pb-16">
      <script
        {...breadcrumbs([
          ["Then & Now", "/glossary"],
          [entry.term, `/reference/${entry.id}`],
        ])}
      />
      <Breadcrumb items={[{ label: "Then & Now" }, { label: entry.term }]} />

      <article className="mt-6 max-w-3xl">
        <ReadingSurface>
          <header>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-kicker text-ink">
              <span>Then &amp; Now · {THEN_NOW_KIND_LABEL[entry.kind]}</span>
            </p>
            <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance first-letter:uppercase">
              {entry.term}
            </h1>
            <p className="mt-3 font-sans text-base text-ink-muted">{summary}</p>
          </header>

          {modern && (
            <dl className={cn(PANEL_RAISED, "mt-6 p-4 font-sans")}>
              <dt className="type-ui-label-s text-ink-muted">Today, about</dt>
              <dd className="mt-1 font-read text-2xl leading-snug">
                {modern.assumed}
              </dd>
              {modern.range && (
                <dd className="mt-1 text-sm text-ink-muted">
                  {rangeSentence(modern.range)}
                </dd>
              )}
            </dl>
          )}

          <div className="prose-myrtle mt-6">
            {body.map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </div>
        </ReadingSurface>

        {entry.claims.length > 0 && (
          <section aria-labelledby="how-we-know" className="mt-10">
            <h2 id="how-we-know" className={HEADING}>
              How we know
            </h2>
            <div className="space-y-4">
              {entry.claims.map((c) => (
                <ClaimLine key={c.text} claim={c} />
              ))}
            </div>
            {sources.length > 0 && (
              <div className="mt-5 border-t border-rule pt-4">
                <SourcesList sources={sources} />
              </div>
            )}
          </section>
        )}

        {entry.refs.length > 0 && (
          <section aria-labelledby="passages" className="mt-10">
            <h2 id="passages" className={HEADING}>
              Where it comes up
            </h2>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 font-sans text-sm">
              {entry.refs.map((r) => (
                <li key={r}>{isValidRef(r) ? formatRef(r) : r}</li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}
