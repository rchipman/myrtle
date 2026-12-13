import Link from "@/components/myrtle/link";
import { NAV } from "@/lib/story";
import { CARD_LINK } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { DoorPreview } from "./door-previews";

/** The four doors, each with a preview of what is behind it. */
export function DoorCards() {
  return (
    <ul className="grid grid-cols-1 gap-(--space-5) sm:grid-cols-2 lg:grid-cols-4">
      {NAV.map((n) => {
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              className={cn(CARD_LINK, "group flex h-full flex-col")}
            >
              <DoorPreview href={n.href} />
              <span className="mt-(--space-4) type-headline-s">{n.label}</span>
              <span className="mt-(--space-1) type-ui-caption text-ink-muted">
                {n.blurb}
              </span>
              <span className="mt-auto pt-(--space-4) type-ui-label">
                Open{" "}
                <span
                  aria-hidden
                  className="inline-block transition-transform motion-safe:group-hover:translate-x-1"
                >
                  →
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
