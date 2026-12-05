import { Lock } from "lucide-react";
import { Portrait, PortraitPlaceholder } from "./portrait";
import { cn } from "@/lib/cn";

/**
 * A station on the great journey. Locked stations sit in the theme's monochrome
 * (sepia on Parchment, grey on Ink); unlocking reveals full color with a short
 * transition (instant under reduced motion).
 */
export function JourneyStation({
  number,
  place,
  title,
  portrait,
  locked,
  current = false,
  size = 92,
}: {
  number: number;
  place: string;
  title: string;
  portrait?: string;
  locked: boolean;
  current?: boolean;
  size?: number;
}) {
  return (
    <figure className="flex w-32 flex-col items-center text-center">
      <span
        className={cn(
          "relative rounded-full",
          current && "ring-2 ring-fg ring-offset-4 ring-offset-bg",
        )}
      >
        {portrait ? (
          <Portrait
            id={portrait}
            size={size}
            variant="medallion"
            locked={locked}
            alt=""
          />
        ) : (
          <PortraitPlaceholder size={size} label={place} />
        )}
        {locked && (
          <span className="absolute -right-0.5 -bottom-0.5 inline-flex size-7 items-center justify-center rounded-full border border-rule-strong bg-surface-raised text-fg-muted">
            <Lock aria-hidden className="size-3.5" />
          </span>
        )}
      </span>
      <figcaption className="mt-3 font-sans">
        <span className="block text-[0.6875rem] tracking-[0.14em] text-fg-muted uppercase">
          Station {number}
        </span>
        <span
          className={cn(
            "block font-serif text-lg leading-tight",
            locked ? "text-fg-muted" : "text-fg",
          )}
        >
          {place}
        </span>
        <span className="mt-0.5 block text-xs text-fg-muted">
          {locked ? "Not yet reached" : title}
        </span>
      </figcaption>
    </figure>
  );
}
