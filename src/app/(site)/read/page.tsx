import type { Metadata } from "next";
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
          The whole Bible on one shelf. Take a book down to see who wrote it,
          when and where, the oldest copies we have, and its big ideas.
        </p>
      </header>
      <Bookshelf groups={shelfGroups()} />
    </div>
  );
}
