import Link from "next/link";
import { EraArt } from "@/components/atlas/atlas-timeline";
import { cn } from "@/lib/cn";
import type { EraId } from "@/lib/story";

type Near = { id: EraId; label: string; href: string };

/**
 * The Atlas's era medallions on an era's cover (Rob, 2026-12-08): this era
 * large in the middle, the one before and after either side, the line
 * fading out past them. The first and last eras show one side only; this
 * one stays in the middle.
 */
export function EraMedallions({
  era,
  label,
  prev,
  next,
  className,
}: {
  era: EraId;
  label: string;
  prev?: Near;
  next?: Near;
  className?: string;
}) {
  return (
    <nav
      aria-label="The eras either side"
      className={cn(
        "grid grid-cols-[1fr_auto_1fr] items-center sm:grid-cols-[13rem_auto_13rem]",
        className,
      )}
    >
      <span className="flex items-center justify-end">
        {prev && (
          <>
            <span
              aria-hidden
              className="h-px w-8 bg-linear-to-r from-transparent to-gilt sm:w-14"
            />
            <Side era={prev} side="before" />
            <span aria-hidden className="h-px w-5 bg-gilt sm:w-8" />
          </>
        )}
      </span>
      <span
        aria-current="page"
        aria-label={`This era: ${label}`}
        className="rounded-full"
      >
        <EraArt era={era} on px={60} />
      </span>
      <span className="flex items-center">
        {next && (
          <>
            <span aria-hidden className="h-px w-5 bg-gilt sm:w-8" />
            <Side era={next} side="after" />
            <span
              aria-hidden
              className="h-px w-8 bg-linear-to-l from-transparent to-gilt sm:w-14"
            />
          </>
        )}
      </span>
    </nav>
  );
}

function Side({ era, side }: { era: Near; side: "before" | "after" }) {
  return (
    <Link
      href={era.href}
      aria-label={`${side === "before" ? "Before" : "After"}: ${era.label}`}
      className={cn(
        "group flex items-center gap-2 rounded-full p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        side === "before" && "flex-row-reverse",
      )}
    >
      <EraArt era={era.id} on={false} px={36} />
      <span className="font-sans text-xs whitespace-nowrap text-ink-muted group-hover:text-ink max-sm:hidden">
        {era.label}
      </span>
    </Link>
  );
}
