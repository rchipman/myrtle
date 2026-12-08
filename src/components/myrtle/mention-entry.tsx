import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { MapLink } from "@/components/bible/map-link";
import { KIND_LABEL } from "@/lib/entity-kind";
import type { MentionView } from "./mention-chip";
import { PlaceMap } from "./place-map";
import { Portrait } from "./portrait";
import { OriginalName, SayName } from "./say-name";

/** Books past this many fold under "more". */
const BOOKS_SHOWN = 8;

const heading = "type-ui-overline text-ink-muted";
const link =
  "font-medium text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink";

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
          <p className={heading}>{view.label ?? KIND_LABEL[view.kind]}</p>
          <h3 className="mt-0.5 font-reading text-xl leading-tight text-ink">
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
              href={`/glossary#${view.key}`}
              className={`${link} inline-flex items-center gap-1`}
            >
              In the glossary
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
