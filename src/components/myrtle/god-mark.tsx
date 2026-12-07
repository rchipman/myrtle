import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * God's mark where a person would have a portrait (Rob, 2026-12-07: "a
 * little nicer than the sun"): a hand reaching out of the clouds, as early
 * Jewish and Christian art showed God without showing a face (the
 * Dura-Europos synagogue, about AD 245), after the reaching hand of
 * Michelangelo's Creation of Adam. Never a face or a figure. Ringed in the
 * gold of God's words.
 */
export function GodMark({
  size,
  ring = true,
  className,
}: {
  /** Pixels across. */
  size: number;
  ring?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-full bg-surface-sunken",
        ring && "ring-1 ring-(--speech)/60",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Image
        src="/art/marks/god-hand.webp"
        alt=""
        fill
        sizes={`${size}px`}
        className="object-cover"
      />
    </span>
  );
}
