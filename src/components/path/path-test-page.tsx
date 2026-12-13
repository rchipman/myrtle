import { notFound } from "next/navigation";
import { FocusBar } from "@/components/shell/focus-bar";
import { pathTestContent } from "@/lib/content/path-test-content";
import { pathHref } from "@/lib/path-href";
import { PathTest } from "./path-test";
import { TestBackdrop } from "@/components/progress/test-parts";
import { visiblePath } from "@/lib/content/paths";

/**
 * A path's test page: the same for every reader. Whether it is open, the
 * draw and the score come from their own progress, in the browser.
 */
export function PathTestPage({ id }: { id: string }) {
  const found = pathTestContent(id);
  if (!found) notFound();
  const { path, quizzes } = found;
  // The path's last sketch, from the stop it ends at.
  const sketch = visiblePath(id)
    ?.sessions.map((s) => s.sketch?.src)
    .filter(Boolean)
    .at(-1);
  return (
    <div className="relative isolate pb-16">
      <TestBackdrop src={sketch} />
      <FocusBar
        leaveHref={pathHref(id)}
        leaveLabel={`Leave the test: back to ${path.title}`}
      >
        <p className="truncate type-ui-caption text-ink-muted">
          {path.title} test
        </p>
      </FocusBar>
      <div className="mx-auto max-w-2xl">
        <PathTest path={path} quizzes={quizzes} />
      </div>
    </div>
  );
}
