import Link from "@/components/myrtle/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { FOUR_GOSPELS_HREF } from "@/lib/content/four-gospels";
import { PANEL_RAISED } from "@/lib/ui";

/**
 * A card to "Four Gospels, one life" (MVP goal 14), shown on the Jesus era's
 * front door and on the four Gospels' book pages. Shaped like the book page's
 * "Go deeper" cards.
 */
export function FourGospelsLink({
  teaser,
  kicker = "Go deeper · Side by side",
  className,
}: {
  teaser: { title: string; dek: string; topics: string[] };
  kicker?: string;
  className?: string;
}) {
  return (
    <Link
      href={FOUR_GOSPELS_HREF}
      className={cn(
        cn(
          PANEL_RAISED,
          "group flex items-center gap-(--space-4) p-(--space-4) transition-colors hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        ),
        className,
      )}
    >
      <span
        aria-hidden
        className="grid shrink-0 grid-cols-2 gap-1 font-read text-read--1 leading-none text-ink-muted"
      >
        {["Mt", "Mk", "Lk", "Jn"].map((g) => (
          <span
            key={g}
            className="grid size-7 place-items-center rounded-md border border-rule-strong bg-page"
          >
            {g}
          </span>
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="type-kicker text-ink">{kicker}</span>
        <span className="mt-0.5 block font-read text-read-0 leading-read-tight font-medium">
          {teaser.title}
        </span>
        <span className="mt-1 block font-read text-read--1 leading-snug text-ink-muted">
          {teaser.dek}
        </span>
        <span className="mt-1 block type-ui-caption text-ink-muted">
          {teaser.topics.join(" · ")}
        </span>
      </span>
      <ArrowRight
        aria-hidden
        className="size-5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}
