import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { BOOKS } from "@/lib/bible/books";
import { INDEX_TYPES, statusIndex } from "@/lib/content/status-index";
import { StatusFinder } from "./status-finder";

export const metadata: Metadata = {
  title: "Everything built",
  robots: { index: false },
};

/**
 * Everything built, searchable by type, book and what it has, each with a
 * link (Rob, 2026-12-09). The /tfl/status matrix and goals link here with the
 * filters set (?type=chapter&book=Gen&has=narrated). Not linked from the site.
 */
export default function Page() {
  return (
    <div className="space-y-(--space-5) py-10">
      <header className="max-w-3xl space-y-2">
        <p className="text-sm">
          <Link href="/tfl/status" className="text-ink-muted hover:underline">
            ← MVP status
          </Link>
        </p>
        <h1 className="font-reading text-4xl font-medium">Everything built</h1>
        <p className="text-ink-muted">
          Every book, key idea, chapter, glossary entry, path and page built so
          far, with a link to each. Search by name or by what it has, for
          example <em>full sheet</em>, <em>narrated</em>, <em>music</em> or{" "}
          <em>scene summaries</em>.
        </p>
      </header>
      <StatusFinder
        items={statusIndex()}
        types={INDEX_TYPES.map((t) => ({ id: t.id, label: t.label }))}
        books={BOOKS.map((b) => ({ osis: b.osis, name: b.name }))}
      />
    </div>
  );
}
