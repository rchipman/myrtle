import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { GlossaryBrowser } from "@/components/myrtle/glossary-browser";
import { GLOSSARY_GROUPS, glossaryCards } from "@/lib/glossary";
import { canonical } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Bible measures, money, customs and words",
  ...canonical("/reference"),
  description:
    "What a cubit, a talent or a centurion was: the old measures, money, hours, roles, customs and words of the Bible, each set beside what it means today.",
};

/**
 * Every Then & Now term in one list, by kind (seo-glossary-split, Rob's pick
 * A, 2026-12-28): the glossary's search, filters and cards.
 */
export default function Page() {
  return (
    <div className="pb-16">
      <header className="max-w-2xl py-6">
        <h1 className="type-headline-l">Then &amp; Now</h1>
        <p className="mt-3 type-lead text-ink-muted">
          The old measures, money, hours, roles, customs and words in the
          stories, each set beside what it means today.
        </p>
        <p className="mt-3 type-ui-caption text-ink-muted">
          Each one is also in the{" "}
          <Link href="/glossary" className="text-ink link-underline">
            Glossary
          </Link>{" "}
          under its letter.
        </p>
      </header>
      <GlossaryBrowser
        entries={glossaryCards().filter((e) =>
          e.more?.startsWith("/reference/"),
        )}
        groups={GLOSSARY_GROUPS}
        by={{ kind: "group" }}
        foot={
          <p className="type-ui-caption text-ink-muted">
            People, places and ideas are in the{" "}
            <Link href="/glossary" className="text-ink link-underline">
              Glossary, A to Z
            </Link>
            .
          </p>
        }
      />
    </div>
  );
}
