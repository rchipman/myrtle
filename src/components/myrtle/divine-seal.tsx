import { Flower } from "@/components/myrtle/brand";

/**
 * The marks of God and of Jesus on their medallions, wherever those are
 * drawn (Rob, 2026-12-08: "gods medallion should have the gold border and
 * myrtle flower, always, same with jesus"): a ring in the gold of their
 * words, and the gilt myrtle flower set at its top centre, on the ring.
 */
export const DIVINE_IDS = new Set(["jesus"]);

/** The gold ring's width for a medallion `size` across. */
export function divineRing(size: number) {
  return Math.max(2, Math.round(size * 0.045));
}

export function DivineSeal({ size }: { size: number }) {
  const s = Math.max(12, Math.round(size * 0.36));
  return (
    <svg
      aria-hidden
      viewBox="-26 -26 52 52"
      className="pointer-events-none absolute"
      style={{
        width: s,
        height: s,
        // top centre, sitting on the ring (Rob, 2026-12-08)
        left: "50%",
        top: -s * 0.45,
        translate: "-50% 0",
        filter: "drop-shadow(0 1px 1.5px oklch(0 0 0 / 0.35))",
      }}
    >
      <circle r={25} fill="var(--medallion-canvas, var(--surface-raised))" />
      <circle r={25} fill="none" stroke="var(--speech)" strokeWidth={2.5} />
      <Flower detail={size >= 48} />
    </svg>
  );
}
