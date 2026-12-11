import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { MapLink } from "@/components/bible/map-link";
import { KIND_LABEL } from "@/lib/entity-kind";
import type { MentionView } from "./mention-chip";
import { HoverFacts } from "./hover-facts";
import { PlaceMap } from "./place-map";
import { Portrait } from "./portrait";
import { OriginalName, SayName } from "./say-name";

/** Books past this many fold under "more". */
const BOOKS_SHOWN = 8;

const heading = "type-ui-heading text-ink";
const link =
  "font-medium text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink";

/**
 * The place as it looks today, in Google Maps (Rob, 2026-12-08: "a street
 * view or link to google maps ... to see what that area is like today where
 * feasible"): the satellite view and Street View at the point. Plain links
 * with Google's public URL scheme, no key and nothing sent until the reader
 * clicks; only where the spot is certain or likely, never for a guess.
 */
export const todayLinks = (lat: number, lon: number) => {
  const at = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  return [
    {
      label: "Satellite view",
      href: `https://www.google.com/maps/@?api=1&map_action=map&center=${at}&zoom=15&basemap=satellite`,
    },
    {
      label: "Street View",
      href: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${at}`,
    },
  ];
};

/**
 * A name's entry in the reader's side panel (Rob, 2026-12-07: "a brief
 * summary and ... a set of links 'elsewhere in genesis' and 'elsewhere in the
 * bible' (list the books) and then if there are deep dives or paths include
 * those as well"). Server-rendered with the chapter; the panel shows it.
 */
export function MentionEntry({ view }: { view: MentionView }) {
  const where = view.where;
  const more = where ? where.books.length - BOOKS_SHOWN : 0;
  const book = (b: NonNullable<typeof where>["books"][number]) => (
    <li key={b.name} className="flex items-baseline justify-between gap-3">
      <Link href={b.href} className={link}>
        {b.name}
      </Link>
      <span className="type-ui-caption text-ink-muted tabular-nums">
        {b.chapters} {b.chapters === 1 ? "chapter" : "chapters"}
      </span>
    </li>
  );
  const deeper = [
    ...(view.dive
      ? [{ href: `/deep-dives/${view.dive}`, title: "Take the deep dive" }]
      : []),
    ...(view.featured ?? []),
  ];

  return (
    <article className="type-ui-body">
      <header className="flex items-start gap-3">
        <Portrait
          id={view.portrait ?? ""}
          alt={view.portrait ? "" : view.name}
          kind={view.kind}
          size={64}
          variant="bust"
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-reading text-xl leading-tight text-ink">
            <span className="sr-only">
              {view.label ?? KIND_LABEL[view.kind]}:{" "}
            </span>
            {view.name}
          </h3>
          {view.say && (
            <SayName name={view.name} say={view.say} className="mt-0.5" />
          )}
        </div>
      </header>
      {view.summary && (
        <p className="mt-3 leading-snug text-ink-muted">{view.summary}</p>
      )}
      {view.original && (
        <OriginalName original={view.original} className="mt-2" />
      )}
      <HoverFacts facts={view.facts} className="mt-3" />
      {view.map?.spot && (
        <PlaceMap
          id={`entry-${view.key}`}
          name={view.name}
          spot={view.map.spot}
          className="mt-3"
        />
      )}
      {(view.glossary !== false || view.map) && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {view.glossary !== false && (
            <Link
              href={`/glossary/${view.key}`}
              className={`${link} inline-flex items-center gap-1`}
            >
              Read the full sheet
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          )}
          {view.map && (
            <MapLink
              href={view.map.href}
              focus={view.map.focus}
              className={`${link} inline-flex items-center gap-1`}
            >
              <MapPin aria-hidden className="size-3.5" />
              On the map
            </MapLink>
          )}
        </p>
      )}
      {view.map?.spot &&
        (view.map.spot.confidence === "certain" ||
          view.map.spot.confidence === "likely") && (
          <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
            <span className="text-ink-muted">Today:</span>
            {todayLinks(view.map.spot.lat, view.map.spot.lon).map((t) => (
              <a
                key={t.label}
                href={t.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${link} inline-flex items-center gap-1`}
              >
                {t.label}
                <ArrowUpRight aria-hidden className="size-3.5" />
                <span className="sr-only"> (opens Google Maps)</span>
              </a>
            ))}
          </p>
        )}

      {where && where.here.length > 0 && (
        <section className="mt-(--space-4)">
          <h4 className={heading}>Elsewhere in {where.book}</h4>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {where.here.map((c) => (
              <li key={c.n}>
                <Link
                  href={c.href}
                  aria-label={`${where.book} ${c.n}`}
                  className="inline-grid h-8 min-w-8 place-items-center rounded-full border border-rule-strong px-2 type-ui-caption text-ink tabular-nums hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus"
                >
                  {c.n}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {where && where.books.length > 0 && (
        <section className="mt-(--space-4)">
          <h4 className={heading}>Elsewhere in the Bible</h4>
          <ul className="mt-1.5 space-y-1">
            {where.books.slice(0, BOOKS_SHOWN).map(book)}
          </ul>
          {more > 0 && (
            <details className="mt-1">
              <summary className="cursor-pointer type-ui-caption text-ink-muted hover:text-ink">
                {more} more {more === 1 ? "book" : "books"}
              </summary>
              <ul className="mt-1 space-y-1">
                {where.books.slice(BOOKS_SHOWN).map(book)}
              </ul>
            </details>
          )}
        </section>
      )}

      {deeper.length > 0 && (
        <section className="mt-(--space-4)">
          <h4 className={heading}>Go deeper</h4>
          <ul className="mt-1.5 space-y-2">
            {deeper.map((d) => (
              <li key={d.href}>
                <Link href={d.href} className={link}>
                  {d.title}
                </Link>
                {"note" in d && (
                  <span className="block type-ui-caption text-ink-muted">
                    {d.note}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
