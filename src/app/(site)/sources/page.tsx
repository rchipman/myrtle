import type { Metadata } from "next";
import Link from "next/link";
import { SourcesBrowser } from "@/components/myrtle/sources-browser";
import {
  SOURCE_KINDS,
  SOURCE_KIND_LABEL,
  sourceEntries,
} from "@/lib/sources-index";

export const metadata: Metadata = {
  title: "Sources",
  description:
    "Every book, article, museum page and ancient text Myrtle cites, with the pages that cite it.",
};

/**
 * The sources index: every source Myrtle cites, by kind, searchable and
 * filterable by where it is cited. Each source lists the pages that cite it.
 */
export default function Page() {
  const { entries, wheres } = sourceEntries();
  return (
    <div className="pb-16">
      <header className="max-w-2xl py-6">
        <h1 className="type-headline-l">Sources</h1>
        <p className="mt-3 type-lead text-ink-muted">
          Everything we cite, from ancient texts to museum pages, with the pages
          that use each one. Pick a book to see what stands behind it.
        </p>
        <p className="mt-3 type-ui-caption text-ink-muted">
          How we choose and label sources is on{" "}
          <Link
            href="/about/sources"
            className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            About our sources
          </Link>
          .
        </p>
      </header>
      <SourcesBrowser
        entries={entries}
        wheres={wheres}
        kinds={SOURCE_KINDS.map((type) => ({
          type,
          label: SOURCE_KIND_LABEL[type],
        }))}
      />
    </div>
  );
}
