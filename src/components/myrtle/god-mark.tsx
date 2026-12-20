import Image from "@/components/myrtle/media-image";
import { cn } from "@/lib/cn";
import { DivineSeal, divineRing } from "@/components/myrtle/divine-seal";

/**
 * God's mark where a person would have a portrait (Rob, 2026-12-07: "a
 * little nicer than the sun"): a hand reaching out of the clouds, as early
 * Jewish and Christian art showed God without showing a face (the
 * Dura-Europos synagogue, about AD 245), after the reaching hand of
 * Michelangelo's Creation of Adam. Never a face or a figure. Ringed in the
 * gold of God's words, with the myrtle flower (divine-seal.tsx).
 */
export function GodMark({
  size,
  className,
}: {
  /** Pixels across. */
  size: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("relative block shrink-0 rounded-full", className)}
      style={{
        width: size,
        height: size,
        boxShadow: `0 0 0 ${divineRing(size)}px var(--speech)`,
      }}
    >
      <span className="absolute inset-0 overflow-hidden rounded-full bg-surface-sunken">
        <Image
          src="/art/marks/god-hand.webp"
          alt=""
          fill
          sizes={`${size}px`}
          className="object-cover"
        />
      </span>
      <DivineSeal size={size} />
    </span>
  );
}
