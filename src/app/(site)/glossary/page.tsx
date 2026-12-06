import type { Metadata } from "next";
import { GlossaryBrowser } from "@/components/myrtle/glossary-browser";
import { GLOSSARY_GROUPS, glossaryEntries } from "@/lib/glossary";

export const metadata: Metadata = {
  title: "Glossary",
  description:
    "Every person, place, object and idea in Myrtle, and the old measures, money, times and customs, from A to Z.",
};

/**
 * The glossary: everyone and everything Myrtle names, A to Z, searchable.
 * Mentions in the reading text and the entity sheets link here
 * (/glossary#person-adam).
 */
export default function Page() {
  const entries = glossaryEntries();
  return (
    <div className="pb-16">
      <header className="max-w-2xl py-6">
        <h1 className="type-headline-l">Glossary</h1>
        <p className="mt-3 type-lead text-ink-muted">
          The people, places and things in the stories, the big ideas that run
          through them, and the old measures, money, hours and customs, with
          where to read about each.
        </p>
      </header>
      <div>
        <GlossaryBrowser entries={entries} groups={GLOSSARY_GROUPS} />
      </div>
    </div>
  );
}
