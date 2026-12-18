import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import { GlossaryBrowser } from "@/components/myrtle/glossary-browser";
import {
  GLOSSARY_GROUPS,
  GLOSSARY_SHOWN,
  glossaryEntries,
} from "@/lib/glossary";

export const metadata: Metadata = {
  title: "Bible glossary: people, places and terms",
  ...canonical("/glossary"),
  description:
    "Every person, place, object and idea in Myrtle, and the old measures, money, times and customs, from A to Z.",
};

/**
 * The glossary: everyone and everything Myrtle names, A to Z, searchable.
 * Mentions in the reading text and the entity sheets link here
 * (/glossary#person-adam).
 */
export default function Page() {
  // only the "Read in" links an entry shows travel to the browser: the full
  // lists were 454 KB of the page (the audit, 2026-12-09)
  const entries = glossaryEntries().map((e) => ({
    ...e,
    appears: e.appears.slice(0, GLOSSARY_SHOWN),
    appearsTotal: e.appears.length,
  }));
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
