import type { Metadata } from "next";
import Link from "next/link";
import { BOOKS, type Testament } from "@/lib/bible/books";
import { bibleHref } from "@/lib/bible/bible-href";

export const metadata: Metadata = {
  title: "The Bible",
  description:
    "Read the whole Bible chapter by chapter, with every person and place named in the text explained.",
};

const TESTAMENTS: Array<{ id: Testament; title: string }> = [
  { id: "OT", title: "Old Testament" },
  { id: "NT", title: "New Testament" },
];

/** Every book, each with its chapters as a grid of numbers. */
export default function Page() {
  return (
    <div className="pb-16">
      <header className="max-w-2xl py-6">
        <h1 className="type-headline-l">The Bible</h1>
        <p className="mt-3 type-lead text-ink-muted">
          Read it start to finish, or open any chapter. Every person and place
          the text names is underlined: tap a name to see who or where it is.
        </p>
      </header>
      {TESTAMENTS.map((t) => (
        <section key={t.id} aria-labelledby={`t-${t.id}`} className="mt-8">
          <h2 id={`t-${t.id}`} className="type-headline-s">
            {t.title}
          </h2>
          <ul className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {BOOKS.filter((b) => b.testament === t.id).map((b) => (
              <li key={b.osis} id={`book-${b.osis.toLowerCase()}`}>
                <Link
                  href={bibleHref(b.osis, 1)}
                  className="type-ui-body font-medium text-ink underline decoration-transparent underline-offset-4 hover:decoration-ink"
                >
                  {b.name}
                </Link>
                {b.chapters > 1 && (
                  <ol
                    aria-label={`${b.name} chapters`}
                    className="mt-1.5 flex flex-wrap gap-1"
                  >
                    {Array.from({ length: b.chapters }, (_, i) => (
                      <li key={i}>
                        <Link
                          href={bibleHref(b.osis, i + 1)}
                          aria-label={`${b.name} ${i + 1}`}
                          className="inline-flex size-7 items-center justify-center rounded-sm font-sans text-xs text-ink-muted tabular-nums hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
                        >
                          {i + 1}
                        </Link>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-12 max-w-2xl font-sans text-xs text-ink-muted">
        Scripture from the Berean Standard Bible (public domain) and the King
        James Version. Names and the verses they appear in from STEPBible.org
        (Tyndale House, Cambridge), CC BY 4.0.
      </p>
    </div>
  );
}
