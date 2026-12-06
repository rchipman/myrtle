import type { Metadata } from "next";
import Link from "next/link";
import { Bookshelf } from "@/components/myrtle/bookshelf";
import { shelfGroups } from "@/lib/content/shelf";

export const metadata: Metadata = {
  title: "Read",
  description:
    "Every book of the Bible, its arcs and its big ideas, boiled down.",
};

export default function Page() {
  return (
    <div className="pb-16">
      <header className="max-w-2xl py-6">
        <h1 className="type-headline-l">Read</h1>
        <p className="mt-3 type-lead text-ink-muted">
          The whole Bible on one shelf. Take a book down, then choose how to
          dive in: its key ideas one at a time, or the Bible text itself.
        </p>
        <p className="mt-3 type-ui-body text-ink-muted">
          Looking for a name or a word?{" "}
          <Link
            href="/glossary"
            className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            The glossary
          </Link>{" "}
          has everyone and everything, A to Z. Or read{" "}
          <Link
            href="/bible"
            className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            the Bible itself
          </Link>
          , chapter by chapter.
        </p>
      </header>
      <Bookshelf groups={shelfGroups()} />
    </div>
  );
}
