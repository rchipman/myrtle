/**
 * One letter of the glossary (seo-glossary-split, Rob's pick A, 2026-12-28).
 * /glossary shows A, /glossary/b to z the rest; both draw this.
 */
import Link from "@/components/myrtle/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/myrtle/button";
import { GlossaryBrowser } from "@/components/myrtle/glossary-browser";
import { GLOSSARY_GROUPS, glossaryCards } from "@/lib/glossary";
import { letterHref, letterOf } from "@/lib/glossary-letters";

export function GlossaryLetterPage({ letter }: { letter: string }) {
  const all = glossaryCards();
  const letters = [...new Set(all.map((e) => letterOf(e.name)))].sort();
  const next = letters[letters.indexOf(letter) + 1];
  const terms = all.filter((e) => e.more?.startsWith("/reference/")).length;
  return (
    <div className="pb-16">
      <header className="max-w-2xl py-6">
        <h1 className="type-headline-l">Glossary</h1>
        <p className="mt-3 type-lead text-ink-muted">
          The people, places and things in the stories, the big ideas that run
          through them, and the old measures, money, hours and customs, with
          where to read about each.
        </p>
        <p className="mt-3 type-ui-caption text-ink-muted">
          Measures, money, customs and words also have their own index:{" "}
          <Link href="/reference" className="text-ink link-underline">
            Then and now, all {terms}
          </Link>
        </p>
      </header>
      {/* keyed, so a search or filter never carries over to the next letter */}
      <GlossaryBrowser
        key={letter}
        entries={all.filter((e) => letterOf(e.name) === letter)}
        groups={GLOSSARY_GROUPS}
        by={{ kind: "letter", letter, letters, total: all.length }}
        foot={
          <>
            <p className="type-ui-caption text-ink-muted">End of {letter}</p>
            {next && (
              <ButtonLink href={letterHref(next)}>
                Next letter: {next}
                <ArrowRight aria-hidden className="size-4" />
              </ButtonLink>
            )}
          </>
        }
      />
    </div>
  );
}
