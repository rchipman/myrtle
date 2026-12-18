import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { PathChoiceCard, pathAward } from "@/components/path/path-choice-card";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { KICKER } from "@/lib/ui";
import { visiblePaths, type VisiblePath } from "@/lib/content/paths";
import { journeyAwards } from "@/lib/content/site-content";

export const metadata: Metadata = {
  title: "Bible reading paths: the whole story and more",
  ...canonical("/paths"),
  description:
    "Guided paths through the Bible: the whole story, shorter paths on one theme, and paths that follow one person, place or thing, each with its own award.",
};

/**
 * Every path to walk: The Whole Story first, then the shorter paths on one
 * theme, then (in a section of their own) the paths that follow one person,
 * place or thing through the Bible. Each card leads with its painting (or a
 * slot for one), says how long it is and what walking it earns, and shows the
 * reader's progress.
 */
export default function Page() {
  const paths = visiblePaths();
  const awards = journeyAwards();
  const stories = paths.filter((p) => p.kind !== "entity");
  const entities = paths.filter((p) => p.kind === "entity");
  const count = (list: VisiblePath[]) =>
    `${list.length} ${list.length === 1 ? "path" : "paths"}`;
  const grid = (list: VisiblePath[]) => (
    <ul className="grid grid-cols-1 gap-(--space-5) md:grid-cols-2">
      {list.map((p, i) => (
        <li
          key={p.id}
          className={
            // a lone last card is centred, never left half a row
            list.length % 2 === 1 && i === list.length - 1
              ? "md:col-span-2 md:mx-auto md:w-[calc(50%-var(--space-5)/2)]"
              : undefined
          }
        >
          <PathChoiceCard path={p} award={pathAward(awards, p.id)} />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="max-w-5xl space-y-(--space-6) py-6">
      <header className="max-w-2xl">
        <h1 className="font-reading text-4xl font-medium">Paths</h1>
        <p className="mt-4 font-reading text-xl text-ink-muted">
          Guided steps, a few minutes each. The Whole Story walks the Bible from
          beginning to end; the shorter paths follow one thread through it.
          Everything you read on one counts on every other.
        </p>
      </header>
      {paths.length === 0 ? (
        <p className="type-lead text-ink-muted">
          The first paths open soon. Until then, every book is open to{" "}
          <Link href="/read" className="text-ink link-underline">
            read
          </Link>
          .
        </p>
      ) : entities.length === 0 ? (
        grid(stories)
      ) : (
        <>
          <section aria-labelledby="stories" className="space-y-(--space-4)">
            <div>
              <p className={KICKER}>{count(stories)}</p>
              <SectionHeading id="stories" title="Stories and themes" />
            </div>
            <p className="max-w-2xl font-reading text-lg text-ink-muted">
              The Bible’s story in order, or one theme carried across many of
              its books.
            </p>
            {grid(stories)}
          </section>
          <section
            aria-labelledby="follow-one"
            className="space-y-(--space-4) pt-(--space-4)"
          >
            <div>
              <p className={KICKER}>{count(entities)}</p>
              <SectionHeading
                id="follow-one"
                title="Follow one person, place or thing"
              />
            </div>
            <p className="max-w-2xl font-reading text-lg text-ink-muted">
              A prophet, a river, a gold-covered chest: each path follows one of
              them from its first page in the Bible to its last.
            </p>
            {grid(entities)}
          </section>
        </>
      )}
    </div>
  );
}
