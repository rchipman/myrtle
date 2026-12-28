import { BookOpen } from "lucide-react";
import Link from "@/components/myrtle/link";
import { ButtonLink } from "./button";
import { passageLink } from "@/lib/bible/verse-link";

/**
 * The Read it in Scripture pilot (Ruth): the passage itself is read in the
 * Bible reader, with its chapter around it, Listen and notes. The link lands
 * with the passage marked; a Path keeps the way back to its step (the step's
 * own link capture), and reading the chapter through there counts as reading
 * it. Continuing is the Path's own button.
 */
const linksOf = (refs: string[]) =>
  refs.flatMap((r) => {
    const to = passageLink(r);
    return to ? [{ ref: r, ...to }] : [];
  });

/**
 * An idea page's Read the passage (idea-one-page): the button names the
 * chapter it opens ("Read Genesis 22"), any other passages are links after
 * it, and a line says the reader brings them back (ReturnFrame, ReturnBar).
 */
export function ReadItInScripture({
  refs,
  chapter,
}: {
  refs: string[];
  /** The first passage's chapter, as the button names it. */
  chapter: string;
}) {
  const [first, ...more] = linksOf(refs);
  if (!first) return null;
  return (
    <div className="space-y-(--space-3)">
      <div className="flex flex-wrap items-center gap-x-(--space-4) gap-y-(--space-3)">
        <ButtonLink href={first.href}>
          <BookOpen aria-hidden className="size-4" />
          {/* one of them is a psalm */}
          Read {chapter.replace(/^Psalms (?=\d+$)/, "Psalm ")}
        </ButtonLink>
        {more.map((l) => (
          <Link
            key={l.ref}
            href={l.href}
            className="inline-flex min-h-11 items-center type-ui-label focus-visible:outline-2 focus-visible:outline-focus"
          >
            <span className="link-underline">{l.ref}</span>
          </Link>
        ))}
      </div>
      <p className="type-ui-caption text-ink-muted">
        A bar in the reader brings you back to this page.
      </p>
    </div>
  );
}

/**
 * On a Path stop, the button in the footer's centre (Rob, 2026-12-18: the
 * end of Go further's scroll was too far down for most readers to reach).
 * `data-side-action` leaves Back and Continue their arrows on a phone.
 */
export function ReadItInScriptureButton({ refs }: { refs: string[] }) {
  const [first] = linksOf(refs);
  if (!first) return null;
  return (
    <ButtonLink
      href={first.href}
      variant="secondary"
      data-side-action
      className="whitespace-nowrap max-sm:px-4"
      aria-label={`Read it in Scripture: open ${first.ref} in the reader`}
    >
      <BookOpen aria-hidden className="size-4" />
      Read it in Scripture
    </ButtonLink>
  );
}

/** The passages after the first, as reader links (the footer opens the first). */
export function OtherPassages({ refs }: { refs: string[] }) {
  return <PassageLinks links={linksOf(refs).slice(1)} />;
}

function PassageLinks({ links }: { links: ReturnType<typeof linksOf> }) {
  if (links.length === 0) return null;
  return (
    <ul className="flex w-full flex-wrap gap-2 font-ui text-sm">
      {links.map((l) => (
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
  );
}
