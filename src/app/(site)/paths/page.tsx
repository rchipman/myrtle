import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { PathChoiceCard, pathAward } from "@/components/path/path-choice-card";
import { visiblePaths } from "@/lib/content/paths";
import { journeyAwards } from "@/lib/content/site-content";

export const metadata: Metadata = {
  title: "Paths",
  ...canonical("/paths"),
  description:
    "Guided paths through the Bible: the whole story, and shorter paths on one theme, each with its own award.",
};

/**
 * Every path to walk: The Whole Story first, then the shorter paths on one
 * theme. Each card leads with its painting (or a slot for one), says how long
 * it is and what walking it earns, and shows the reader's progress.
 */
export default function Page() {
  const paths = visiblePaths();
  const awards = journeyAwards();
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
      ) : (
        <ul className="grid grid-cols-1 gap-(--space-5) md:grid-cols-2">
          {paths.map((p) => (
            <li key={p.id}>
              <PathChoiceCard path={p} award={pathAward(awards, p.id)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
