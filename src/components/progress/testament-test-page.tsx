import { bookSketchSrc } from "@/components/myrtle/era-sketch";
import { TestBackdrop } from "@/components/progress/test-parts";
import { FocusBar } from "@/components/shell/focus-bar";
import { bookSlug, type Testament } from "@/lib/bible/books";
import { TESTAMENT_NAME, testamentBooks } from "@/lib/progress/testament-test";
import { TestamentTest } from "./testament-test";

/**
 * A testament's test page: the same for every reader. Whether it is open, the
 * draw and the score come from their own progress, in the browser.
 */
export function TestamentTestPage({ testament }: { testament: Testament }) {
  return (
    <div className="relative isolate pb-16">
      {/* the book the testament opens with */}
      <TestBackdrop
        src={bookSketchSrc(bookSlug(testamentBooks(testament)[0]))}
      />
      <FocusBar
        leaveHref="/journey/awards"
        leaveLabel="Leave the test: back to your awards"
      >
        <p className="truncate type-ui-caption text-ink-muted">
          The {TESTAMENT_NAME[testament]} test
        </p>
      </FocusBar>
      <div className="mx-auto max-w-2xl">
        <TestamentTest testament={testament} />
      </div>
    </div>
  );
}
