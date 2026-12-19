import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { FocusBar } from "@/components/shell/focus-bar";
import { visiblePath } from "@/lib/content/paths";
import { PathBoard } from "@/components/path/path-board";

/** No product words in a search title (seo-titles-round-2). */
export function generateMetadata(): Metadata {
  const steps = visiblePath()?.sessions.length;
  return {
    title: steps
      ? `The whole story of the Bible, in ${steps} steps`
      : "The whole story of the Bible",
    ...canonical("/path"),
  };
}

/**
 * The guided path's front door, full screen like a game board: every session
 * is a stop on a winding road over the antique chart (PathJourney), with the
 * reader's level, title and XP in the corner (the shared My Journey badge). A stop opens at 80% of
 * the cards of the one before; the sessions themselves stay reachable by
 * link, so nothing read is locked away.
 */
export default function Page() {
  const path = visiblePath();
  if (!path)
    return (
      <>
        <FocusBar leaveHref="/" leaveLabel="Leave the Path: back home" />
        <section className="mx-auto max-w-2xl py-16">
          <h1 className="type-headline-l">The Path</h1>
          <p className="mt-(--space-3) type-lead text-ink-muted">
            Guided sessions through the whole story open soon. Until then, every
            book is open to read.
          </p>
          <p className="mt-(--space-5) type-ui-label">
            <Link href="/read" className="link-underline">
              Open the books
            </Link>
          </p>
        </section>
      </>
    );

  return <PathBoard path={path} />;
}
