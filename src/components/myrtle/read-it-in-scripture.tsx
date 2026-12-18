import { BookOpen } from "lucide-react";
import Link from "@/components/myrtle/link";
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
  const links = refs.flatMap((r) => {
    const to = passageLink(r);
    return to ? [{ ref: r, ...to }] : [];
  });
  const [first, ...more] = links;
  if (!first) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-(--space-5) gap-y-(--space-3)">
      <ButtonLink href={first.href} variant={onPath ? "primary" : "secondary"}>
        <BookOpen aria-hidden className="size-4" />
        Read it in Scripture
      </ButtonLink>
      <p className="font-ui text-sm text-ink-muted">
        Open {first.book} in the reader, at this passage.
        {onPath && " Your place on the Path waits for you."}
      </p>
      {more.length > 0 && (
        <ul className="flex w-full flex-wrap gap-2 font-ui text-sm">
          {more.map((l) => (
            <li key={l.ref}>
              <Link
                href={l.href}
                className="inline-flex min-h-11 items-center rounded-full border border-rule px-3 hover:border-ink focus-visible:outline-2 focus-visible:outline-focus"
              >
                {l.ref}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
