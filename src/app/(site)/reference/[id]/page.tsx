import type { Metadata } from "next";
import { breadcrumbs, canonical, describe, referenceTitle } from "@/lib/seo";
import { glossed } from "@/components/myrtle/glossed";
import { notFound } from "next/navigation";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { Cited } from "@/components/myrtle/footnote";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SheetSection } from "@/components/myrtle/sheet-extras";
import { SheetRail } from "@/components/myrtle/sheet-rail";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { claimSourceIds } from "@/lib/content/read";
import { citedIds, numberNotes } from "@/lib/content/footnotes";
import { sheetView } from "@/lib/content/one-sheet-view";
import { termSheetType } from "@/lib/one-sheet";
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
  // the breadcrumb names it as the title does: "Baptism", not "baptism"
  const name = entry.term.charAt(0).toUpperCase() + entry.term.slice(1);
  // A term with a full sheet (full-sheets) reads like a glossary sheet: In
  // short, then its outline's sections, footnoted; without one, its body.
  const sheet = entry.sheet ? sheetView(entry, termSheetType(entry)) : null;
  const short = sheet?.sections.find((s) => s.key === "short");
  const rest = sheet?.sections.filter((s) => s.key !== "short") ?? [];
  const known = sheet ? sheet.loose : entry.claims;
  const cited = [
    ...(sheet?.sections ?? []).flatMap((s) => [
      ...s.stats.map((x) => x.source),
      ...s.paragraphs.flatMap(citedIds),
      ...citedIds(s.callout?.text ?? ""),
      ...claimSourceIds(s.claims),
    ]),
    ...claimSourceIds(known),
  ];
  const byId = new Map(sourcesById(cited).map((s) => [s.id, s]));
  const notes = numberNotes(cited, (id) => byId.get(id));
  const sources = sourcesById(Object.keys(notes));

  // Every run of prose together, so each name is marked once, at its first
  // appearance: the summary, In short, then each section and its callout.
  const shortParas = short?.paragraphs.length ? short.paragraphs : entry.body;
  const [summary, ...prose] = glossed(
    [
      entry.summary,
      ...shortParas,
      ...(short?.callout ? [short.callout.text] : []),
      ...rest.flatMap((s) => [
        ...s.paragraphs,
        ...(s.callout ? [s.callout.text] : []),
      ]),
    ],
    `ref-${entry.id}`,
    {
      selfTerm: entry.id,
      text: (t, k) => <Cited key={k} text={t} notes={notes} />,
    },
  );
  let at = 0;
  const para = () => prose[at++];

  const toc = sheet
    ? [
        { id: "short", title: "In short" },
        ...rest.map((s) => ({ id: `s-${s.key}`, title: s.title })),
        ...(known.length > 0
          ? [{ id: "how-we-know", title: "How we know" }]
          : []),
        ...(entry.refs.length > 0
          ? [{ id: "passages", title: "Where it comes up" }]
          : []),
        ...(sources.length > 0 ? [{ id: "sources", title: "Sources" }] : []),
      ]
    : [];

  return (
    <div className="pb-16">
      <script
        {...breadcrumbs([
          ["Then & Now", "/reference"],
          [name, `/reference/${entry.id}`],
        ])}
      />
      <Breadcrumb
        items={[{ label: "Then & Now", href: "/reference" }, { label: name }]}
      />

      <div className="mt-6 xl:grid xl:grid-cols-[minmax(0,48rem)_14rem] xl:gap-16">
        <article className="min-w-0 max-w-3xl">
          <ReadingSurface>
            <header>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-kicker text-ink">
                <span>Then &amp; Now · {THEN_NOW_KIND_LABEL[entry.kind]}</span>
                {sheet && entry.status === "draft" && <DraftBadge />}
              </p>
              <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance first-letter:uppercase">
                {entry.term}
              </h1>
              <p className="mt-3 font-sans text-base text-ink-muted">
                {summary}
              </p>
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

            {sheet ? (
              // In short keeps its own facts, callout, claims and figure
              <SheetSection
                s={{
                  key: "short",
                  stats: [],
                  claims: [],
                  ...short,
                  title: "In short",
                  paragraphs: shortParas,
                }}
                notes={notes}
                para={para}
                heading={HEADING}
                id="short"
                className="mt-6"
              />
            ) : (
              <div className="prose-myrtle mt-6">
                {shortParas.map((_, i) => (
                  <p key={i}>{para()}</p>
                ))}
              </div>
            )}

            {rest.map((s) => (
              <SheetSection
                key={s.key}
                s={s}
                notes={notes}
                para={para}
                heading={HEADING}
              />
            ))}
          </ReadingSurface>

          {known.length > 0 && (
            <section aria-labelledby="how-we-know" className="mt-10">
              <h2 id="how-we-know" className={HEADING}>
                How we know
              </h2>
              <div className="space-y-4">
                {known.map((c) => (
                  <ClaimLine
                    key={c.text}
                    claim={c}
                    notes={sheet ? notes : undefined}
                  />
                ))}
              </div>
              {!sheet && sources.length > 0 && (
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

          {sheet && sources.length > 0 && (
            <section
              id="sources"
              className="mt-10 scroll-mt-24 border-t border-rule pt-4"
            >
              <SourcesList sources={sources} numbered />
            </section>
          )}
        </article>
        {toc.length > 2 && (
          <aside className="hidden xl:block">
            <SheetRail toc={toc} related={[]} />
          </aside>
        )}
      </div>
    </div>
  );
}
