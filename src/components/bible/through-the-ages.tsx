import { glossed } from "@/components/myrtle/glossed";
import { Disclosure } from "@/components/myrtle/disclosure";
import { SourcesList } from "@/components/myrtle/sources-list";
import type { bookReception } from "@/lib/content/site-content";

const OVERLINE =
  "font-sans text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase";

/**
 * Through the ages (Rob, 2026-12-07: "how that book was viewed through the
 * ages, commentaries, prominent scholars"): the book's readers in time
 * order, each with what they made of it, their tradition, and their own
 * words where those are public domain. Attributed, never ruled on.
 */
export function ThroughTheAges({
  title,
  reception,
}: {
  title: string;
  reception: NonNullable<ReturnType<typeof bookReception>>;
}) {
  // Names and old words marked once across the intro and entries (glossed.tsx).
  const [intro, ...texts] = glossed(
    [reception.intro, ...reception.entries.map((e) => e.text)],
    "ages",
  );
  return (
    <section
      id="ages"
      aria-labelledby="ages-title"
      className="mt-(--space-7) scroll-mt-28 border-t border-rule pt-(--space-5)"
    >
      <h2 id="ages-title" className={OVERLINE}>
        {title} through the ages
        {reception.status === "draft" && (
          <span className="ml-2 rounded-sm border border-dashed border-ink-muted px-1 tracking-normal normal-case">
            draft
          </span>
        )}
      </h2>
      <p className="mt-(--space-2) max-w-2xl font-read text-read--1 leading-read text-ink-muted">
        {intro}
      </p>
      <ol className="mt-(--space-4) max-w-3xl">
        {reception.entries.map((e, i) => (
          <li
            key={e.id}
            className="relative grid grid-cols-1 gap-x-(--space-4) border-l border-rule pb-(--space-5) pl-(--space-4) last:pb-0 sm:grid-cols-[9rem_minmax(0,1fr)] sm:border-l-0 sm:pl-0"
          >
            <span
              aria-hidden
              className="absolute top-1.5 -left-[0.3125rem] size-2.5 rounded-full border-2 border-page bg-ink-muted sm:hidden"
            />
            <div className="font-sans text-sm sm:border-r sm:border-rule sm:pr-(--space-4) sm:text-right">
              <p className="font-semibold text-ink tabular-nums">{e.date}</p>
              <p className="text-ink-muted">{e.era}</p>
            </div>
            <div className="mt-1 sm:mt-0">
              <p className="flex flex-wrap items-baseline gap-x-2 font-read text-read-1 leading-read-tight font-medium">
                {e.glossary ? (
                  <a
                    href={`/glossary#${e.glossary}`}
                    className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                  >
                    {e.who}
                  </a>
                ) : (
                  e.who
                )}
                <span className="font-sans text-xs font-normal text-ink-muted">
                  {e.tradition}
                </span>
              </p>
              <p className="mt-1.5 font-read text-read--1 leading-read text-ink">
                {texts[i]}
              </p>
              {e.quote && (
                <figure className="mt-(--space-2) border-l-2 border-rule-strong pl-3">
                  <blockquote className="font-read text-read--1 leading-read text-ink italic">
                    “{e.quote.text}”
                  </blockquote>
                  <figcaption className="mt-1 font-sans text-xs text-ink-muted">
                    {e.quote.by ?? e.who}, {e.quote.where}
                  </figcaption>
                </figure>
              )}
            </div>
          </li>
        ))}
      </ol>
      {reception.sources.length > 0 && (
        <Disclosure title="How we know" className="mt-(--space-4) max-w-3xl">
          <div className="px-4 pb-4">
            <SourcesList sources={reception.sources} heading={null} />
          </div>
        </Disclosure>
      )}
    </section>
  );
}
