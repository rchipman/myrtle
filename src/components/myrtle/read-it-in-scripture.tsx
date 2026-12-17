import { BookOpen } from "lucide-react";
import { ButtonLink } from "./button";
import { passageLink } from "@/lib/bible/verse-link";

/**
 * Go further's last part on the Read it in Scripture pilot (Ruth): the
 * passage itself is read in the Bible reader, with its chapter around it,
 * Listen and notes. The link lands with the passage marked; a Path keeps the
 * way back to its step (the step's own link capture), and reading the chapter
 * through there counts as reading it. Continuing is the Path's own button.
 */
export function ReadItInScripture({
  refs,
  onPath = false,
}: {
  refs: string[];
  /** On a Path stop, where Back returns to the step. */
  onPath?: boolean;
}) {
  const first = refs.flatMap((r) => passageLink(r) ?? [])[0];
  if (!first) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-(--space-5) gap-y-(--space-3)">
      <ButtonLink href={first.href} variant={onPath ? "primary" : "secondary"}>
        <BookOpen aria-hidden className="size-4" />
        Read it in Scripture
      </ButtonLink>
      <p className="font-ui text-sm text-ink-muted">
        Open {first.book} in the reader, at this passage. Your place on the Path
        waits for you.
      </p>
    </div>
  );
}
