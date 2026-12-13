import { Flower } from "@/components/myrtle/brand";

/**
 * The marks of God and of Jesus on their medallions, wherever those are
 * drawn (Rob, 2026-12-08: "gods medallion should have the gold border and
 * myrtle flower, always, same with jesus"): a ring in the gold of their
 * words, and the gilt myrtle flower set at its top centre, on the ring.
 */
export const DIVINE_IDS = new Set(["jesus", "god-mark"]);

/** The gold ring's width for a medallion `size` across. */
export function divineRing(size: number) {
  return Math.max(2, Math.round(size * 0.045));
}

/** Below the flower's heart, in its own units (brand.tsx Flower, 46
 * across): where the middle petals (72° and 288°) part from the bottom ones
 * (144° and 216°), about a third of the way out along the petals. */
const GAP = 4.5;

export function DivineSeal({ size }: { size: number }) {
  const s = Math.max(12, Math.round(size * 0.36));
  return (
    <svg
      aria-hidden
      viewBox="-23 -23 46 46"
      className="pointer-events-none absolute"
      style={{
        width: s,
        height: s,
        // top centre, the ring running through the gap between the two
        // middle petals and the two bottom ones (Rob, 2026-12-08: "up a
        // bit more so the border flows between the two bottom petals and
        // the middle two petals"): the flower's heart sits GAP above the
        // ring's middle line
        left: "50%",
        top: -divineRing(size) / 2 - (GAP * s) / 46 - s / 2,
        translate: "-50% 0",
        filter: "drop-shadow(0 1px 1.5px oklch(0 0 0 / 0.35))",
      }}
    >
      {/* the flower alone, no disc behind it (Rob, 2026-12-08) */}
      <Flower detail={size >= 48} />
    </svg>
  );
}
