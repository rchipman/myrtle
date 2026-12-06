import type { Metadata } from "next";
import Link from "next/link";
import { DraftTag } from "@/components/myrtle/draft-tag";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { groupByGenre } from "@/lib/content/read";
import { visibleBooks, visibleIdeas } from "@/lib/content/site-content";

export const metadata: Metadata = {
  title: "Read",
  description:
    "Every book of the Bible, its arcs and its big ideas, boiled down.",
};

export default function Page() {
  const groups = groupByGenre(visibleBooks());
  return (
    <div className="pb-16">
      <header className="max-w-2xl py-6">
        <h1 className="font-serif text-4xl font-medium">Read</h1>
        <p className="mt-3 font-serif text-xl text-fg-muted">
          Each book in a few big ideas, with the passages behind them. Pick a
          book to begin.
        </p>
      </header>

      {groups.length === 0 ? (
        <p className="font-sans text-fg-muted">
          No books are published yet. Check back soon.
        </p>
      ) : (
        <div className="space-y-12">
          {groups.map((g) => (
            <section key={g.genre} aria-labelledby={`genre-${g.genre}`}>
              <h2
                id={`genre-${g.genre}`}
                className="mb-4 border-b border-rule pb-2 font-sans text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase"
              >
                {g.label}
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {g.books.map((b) => {
                  const ideaCount = visibleIdeas(b.id).length;
                  return (
                    <li key={b.id}>
                      <Link
                        href={`/read/${b.id}`}
                        className="flex h-full flex-col rounded-2xl border border-rule bg-surface-raised p-6 shadow-card transition-colors hover:border-fg-muted"
                      >
                        <ReadingSurface className="flex h-full flex-col">
                          <span className="flex items-baseline gap-2">
                            <span className="font-read text-read-2 leading-read-tight font-medium">
                              {b.title}
                            </span>
                            {b.status === "draft" && <DraftTag />}
                          </span>
                          <span className="mt-2 font-read text-read-0 leading-snug text-fg-muted">
                            {b.bigIdea}
                          </span>
                          <span className="mt-auto pt-4 font-sans text-sm text-fg-muted">
                            {b.readingMinutes} min read
                            {ideaCount > 0 &&
                              ` · ${ideaCount} ${ideaCount === 1 ? "idea" : "ideas"}`}
                          </span>
                        </ReadingSurface>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
