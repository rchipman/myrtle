import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Feather,
  Landmark,
  Music,
  ScrollText,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { verseHref } from "@/lib/bible/bible-href";
import { cn } from "@/lib/cn";
import { Portrait } from "./portrait";

/**
 * What a quote is, so each kind reads as such at a glance. Scripture always
 * has the open book and nothing else does (Rob, 2026-12-06): a reader never
 * mistakes another writer's words for the Bible's.
 *  - bible: a verse cut out of the Bible
 *  - person: a named person's own words, spoken or written (Josephus, Luther): their
 *    medallion when they have a portrait, else a person
 *  - writing: a work whose writer is unnamed or beside the point (a preface, a letter of the church)
 *  - creed: a creed, council or church statement, said by many together
 *  - hymn: a hymn, psalm setting or poem
 *  - record: an inscription, chronicle or document of record (a scribe's note, a decree)
 */
export const QUOTE_KINDS = [
  "bible",
  "person",
  "writing",
  "creed",
  "hymn",
  "record",
] as const;
export type QuoteKind = (typeof QUOTE_KINDS)[number];

export const QUOTE_ICONS: Record<QuoteKind, LucideIcon> = {
  bible: BookOpen,
  person: UserRound,
  writing: Feather,
  creed: Landmark,
  hymn: Music,
  record: ScrollText,
};

/**
 * The rule over a quote, broken in the middle by its kind's icon: an open
 * book for Scripture, a quill for a writer, and so on (QUOTE_ICONS). The
 * rule for every quoted verse (not whole passages or chapters). Place it in
 * a `relative` box: it sits on that box's top edge.
 */
export function VerseRule({
  small = false,
  fluid = false,
  kind = "bible",
  portrait,
}: {
  small?: boolean;
  /** Size the icon and gap in em, so it scales with a card whose type
   * scales with its width (CardFace). */
  fluid?: boolean;
  kind?: QuoteKind;
  /** A person's quote: their portrait id, shown as a medallion in place of
   * the icon. */
  portrait?: string;
}) {
  const Icon = QUOTE_ICONS[kind];
  return (
    <span
      aria-hidden
      className={cn(
        "absolute inset-x-0 top-0 flex -translate-y-1/2 items-center",
        fluid ? "gap-[0.6em]" : "gap-3",
      )}
    >
      <span className="h-px flex-1 bg-rule" />
      {portrait && kind === "person" ? (
        <Portrait id={portrait} size={small ? 28 : 36} variant="bust" />
      ) : (
        <Icon
          className={cn(
            "text-ink-muted",
            fluid ? "size-[0.8em]" : small ? "size-4" : "size-5",
          )}
          strokeWidth={1.5}
        />
      )}
      <span className="h-px flex-1 bg-rule" />
    </span>
  );
}

/**
 * Beside a verse's reference: "Go to Genesis →", opening the reader on that
 * chapter at the verse, so the words can be read in their context.
 */
export function VerseLink({
  reference,
  className,
}: {
  /** The reference as shown ("Genesis 1:31") or as stored ("Gen 1:31"). */
  reference: string;
  className?: string;
}) {
  const to = verseHref(reference);
  if (!to) return null;
  return (
    <Link
      href={to.href}
      className={cn(
        "inline-flex items-center gap-1 font-ui text-xs text-ink-muted underline decoration-rule-strong underline-offset-4 not-italic hover:text-ink hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        className,
      )}
    >
      Go to {to.book}
      <ArrowRight aria-hidden className="size-3" />
    </Link>
  );
}
