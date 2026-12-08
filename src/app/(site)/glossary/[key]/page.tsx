import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { todayLinks } from "@/components/myrtle/mention-entry";
import { PlaceMap } from "@/components/myrtle/place-map";
import { Portrait } from "@/components/myrtle/portrait";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { OriginalName, SayName } from "@/components/myrtle/say-name";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { getPortrait } from "@/lib/art";
import { atlasPowers } from "@/lib/atlas";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { isVisible } from "@/lib/content/load";
import { eraLines, sheetView } from "@/lib/content/one-sheet-view";
import { claimSourceIds } from "@/lib/content/read";
import type { Entity } from "@/lib/content/schema";
import {
  diveFor,
  getContent,
  sourcesById,
  visibleBooks,
  visibleIdeas,
} from "@/lib/content/site-content";
import { glossaryKey } from "@/lib/glossary";

/**
 * An entry's one sheet (docs/plans/one-sheets.md, Rob, 2026-12-08: "a glossary
 * entry detail page one sheet template for each entity type"): the same top
 * on every sheet, then the filled sections of its outline in order, then
 * where it shows up, what it connects to, and its sources. Sections with
 * nothing written are left out. /glossary/person-abraham.
 */

const visible = () => getContent().entities.filter(isVisible);
const byKey = (key: string) =>
  visible().find((e) => glossaryKey(e.kind, e.id) === key);

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visible().map((e) => ({ key: glossaryKey(e.kind, e.id) }));
  return params.length > 0 ? params : [{ key: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/glossary/[key]">): Promise<Metadata> {
  const e = byKey((await params).key);
  return e ? { title: e.name, description: e.summary } : {};
}

/** The page depends wholly on the URL; opting out lets `notFound()` return a real 404. */
export const instant = false;

const HEADING =
  "mb-3 font-sans text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase";
const LINK =
  "font-medium text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink";

/** The entries it is tagged with, as links to their own sheets. */
function connected(e: Entity) {
  const all = new Map(visible().map((x) => [`${x.kind}:${x.id}`, x]));
  const groups = [
    ["People", "person", e.tags.people],
    ["Places", "place", e.tags.places],
    ["Objects", "object", e.tags.objects],
    ["Themes", "theme", e.tags.themes],
  ] as const;
  return groups
    .map(([title, kind, ids]) => ({
      title,
      items: ids.flatMap((id) => {
        const x = all.get(`${kind}:${id}`);
        return x
          ? [{ href: `/glossary/${glossaryKey(kind, id)}`, name: x.name }]
          : [];
      }),
    }))
    .filter((g) => g.items.length > 0);
}

/**
 * Where it is on the Atlas (Rob, 2026-12-08: "powers and locations should
 * always have a link to that place on the map (if available)"): a place we
 * can pin opens focused on it; a power opens with its realm shown.
 */
function atlasHref(e: Entity, type: string): string | undefined {
  if (type === "power") {
    const names = [e.name, ...e.aliases].map((n) => n.toLowerCase());
    const power = Object.keys(atlasPowers()).find((n) =>
      names.includes(n.toLowerCase()),
    );
    if (power) return `/atlas?power=${encodeURIComponent(power)}`;
  }
  if (e.kind === "place" && e.location && e.location.confidence !== "unknown")
    return `/atlas?focus=${e.id}`;
  return undefined;
}

/** The ideas that tag it, in book then reading order. */
function readIn(e: Entity) {
  const tag = (
    {
      person: "people",
      place: "places",
      object: "objects",
      theme: "themes",
    } as const
  )[e.kind];
  return visibleBooks().flatMap((b) =>
    visibleIdeas(b.id)
      .filter((i) => i.tags[tag].includes(e.id))
      .map((i) => ({
        href: `/read/${b.id}/${i.id}`,
        title: i.title,
        book: b.title,
      })),
  );
}

export default async function Page({ params }: PageProps<"/glossary/[key]">) {
  const e = byKey((await params).key);
  if (!e) notFound();

  const sheet = sheetView(e);
  const sources = sourcesById(claimSourceIds(e.claims));
  const dive = diveFor(e.kind, e.id);
  const links = connected(e);
  const ideas = readIn(e);
  const portrait = getPortrait(e.portrait) ? e.portrait : undefined;
  const short = sheet.sections.find((s) => s.key === "short");
  const rest = sheet.sections.filter((s) => s.key !== "short");
  const spot = e.kind === "place" ? e.location : undefined;
  const eras = eraLines(e);
  const atlas = atlasHref(e, sheet.type);

  return (
    <div className="pb-16">
      <Breadcrumb
        items={[
          { label: "Glossary", href: `/glossary#${glossaryKey(e.kind, e.id)}` },
          { label: e.name },
        ]}
      />

      <article className="mt-6 max-w-3xl">
        <ReadingSurface>
          <header className="flex items-start gap-5">
            <Portrait
              id={portrait ?? ""}
              alt={portrait ? "" : e.name}
              kind={e.kind}
              size={112}
            />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-xs font-medium tracking-[0.14em] text-ink-muted uppercase">
                <span>{sheet.label}</span>
                {e.status === "draft" && (
                  <span className="rounded-sm border border-dashed border-ink-muted px-1 tracking-normal normal-case">
                    draft
                  </span>
                )}
              </p>
              <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
                {e.name}
              </h1>
              {e.say && <SayName name={e.name} say={e.say} className="mt-1" />}
              {e.original && (
                <OriginalName original={e.original} className="mt-2" />
              )}
              {e.aliases.length > 0 && (
                <p className="mt-2 font-sans text-sm text-ink-muted">
                  Also called {e.aliases.join(", ")}
                </p>
              )}
            </div>
          </header>

          <section aria-labelledby="short" className="mt-6">
            <h2 id="short" className={HEADING}>
              In short
            </h2>
            <div className="prose-myrtle">
              {(short?.paragraphs.length ? short.paragraphs : [e.summary]).map(
                (p, i) => (
                  <p key={i}>{p}</p>
                ),
              )}
            </div>
          </section>

          {atlas && !spot && (
            <p className="mt-6 font-sans text-sm">
              <Link
                href={atlas}
                className={`${LINK} inline-flex items-center gap-1`}
              >
                <MapPin aria-hidden className="size-3.5" />
                Open in the Atlas
              </Link>
            </p>
          )}

          {spot && (
            <div className="mt-6">
              <div className="max-w-sm">
                <PlaceMap id={`sheet-${e.id}`} name={e.name} spot={spot} />
              </div>
              {atlas && (
                <p className="mt-2 font-sans text-sm">
                  <Link
                    href={atlas}
                    className={`${LINK} inline-flex items-center gap-1`}
                  >
                    <MapPin aria-hidden className="size-3.5" />
                    Open in the Atlas
                  </Link>
                </p>
              )}
              {(spot.confidence === "certain" ||
                spot.confidence === "likely") && (
                <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1.5 font-sans text-sm">
                  <span className="text-ink-muted">See it today:</span>
                  {todayLinks(spot.lat, spot.lon).map((t) => (
                    <a
                      key={t.label}
                      href={t.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${LINK} inline-flex items-center gap-1`}
                    >
                      {t.label}
                      <ArrowUpRight aria-hidden className="size-3.5" />
                      <span className="sr-only"> (opens Google Maps)</span>
                    </a>
                  ))}
                </p>
              )}
            </div>
          )}

          {eras.length > 0 && (
            <section aria-labelledby="eras" className="mt-8">
              <h2 id="eras" className={HEADING}>
                Through the story
              </h2>
              <dl className="space-y-1.5 font-sans text-sm">
                {eras.map((x) => (
                  <div key={x.era} className="flex gap-3">
                    <dt className="w-36 shrink-0 text-ink-muted">{x.label}</dt>
                    <dd>{x.text}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {rest.map((s) => (
            <section
              key={s.key}
              aria-labelledby={`s-${s.key}`}
              className="mt-8"
            >
              <h2 id={`s-${s.key}`} className={HEADING}>
                {s.title}
              </h2>
              {s.paragraphs.length > 0 && (
                <div className="prose-myrtle">
                  {s.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              )}
              {s.claims.length > 0 && (
                <div className="mt-3 space-y-4">
                  {s.claims.map((c) => (
                    <ClaimLine key={c.text} claim={c} />
                  ))}
                </div>
              )}
            </section>
          ))}
        </ReadingSurface>

        {sheet.loose.length > 0 && (
          <section aria-labelledby="known" className="mt-10">
            <h2 id="known" className={HEADING}>
              {rest.length > 0 ? "More we know" : "What we know"}
            </h2>
            <div className="space-y-4">
              {sheet.loose.map((c) => (
                <ClaimLine key={c.text} claim={c} />
              ))}
            </div>
          </section>
        )}

        {(e.tags.passages.length > 0 || ideas.length > 0) && (
          <section aria-labelledby="shows-up" className="mt-10">
            <h2 id="shows-up" className={HEADING}>
              Where it shows up
            </h2>
            {e.tags.passages.length > 0 && (
              <ul className="flex flex-wrap gap-x-4 gap-y-1 font-sans text-sm">
                {e.tags.passages.map((r) => (
                  <li key={r}>{isValidRef(r) ? formatRef(r) : r}</li>
                ))}
              </ul>
            )}
            {ideas.length > 0 && (
              <ul className="mt-3 space-y-1 font-sans text-sm">
                {ideas.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} className={LINK}>
                      {i.title}
                    </Link>{" "}
                    <span className="text-ink-muted">· {i.book}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {dive && (
          <p className="mt-10 font-sans">
            <Link
              href={`/deep-dives/${dive.id}`}
              className={`${LINK} inline-flex items-center gap-1`}
            >
              Take the deep dive
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </p>
        )}

        {links.length > 0 && (
          <section aria-labelledby="connected" className="mt-10">
            <h2 id="connected" className={HEADING}>
              Connected
            </h2>
            <dl className="space-y-2 font-sans text-sm">
              {links.map((g) => (
                <div key={g.title} className="flex flex-wrap gap-x-3 gap-y-1">
                  <dt className="text-ink-muted">{g.title}</dt>
                  {g.items.map((x) => (
                    <dd key={x.href}>
                      <Link href={x.href} className={LINK}>
                        {x.name}
                      </Link>
                    </dd>
                  ))}
                </div>
              ))}
            </dl>
          </section>
        )}

        {sources.length > 0 && (
          <section className="mt-10 border-t border-rule pt-4">
            <SourcesList sources={sources} />
          </section>
        )}
      </article>
    </div>
  );
}
