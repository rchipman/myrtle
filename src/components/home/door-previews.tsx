import Image from "next/image";
import type { CSSProperties } from "react";
import { getScene, sceneSrc } from "@/lib/scenes";

/**
 * Small previews for the four doors on the home page. All decorative
 * (aria-hidden): the card's own label says where it goes.
 */

const tone = (pct: number): CSSProperties => ({
  background: `color-mix(in oklab, var(--ink) ${pct}%, var(--surface-sunken))`,
  color: pct >= 50 ? "var(--page)" : "var(--ink)",
});

// [name, height %, tone %]
const SHELF: Array<[string, number, number]> = [
  ["Genesis", 92, 72],
  ["Exodus", 84, 44],
  ["Ruth", 66, 24],
  ["1 Samuel", 88, 58],
  ["Psalms", 96, 34],
  ["Isaiah", 90, 80],
  ["Mark", 72, 50],
  ["John", 82, 28],
  ["Acts", 86, 64],
  ["Romans", 78, 40],
];

function Spines({ faint = false }: { faint?: boolean }) {
  return (
    <div className="flex h-full items-end gap-[3px] px-4 pt-3">
      {SHELF.map(([name, h, t]) => (
        <span
          key={name}
          style={{ height: `${h}%`, ...tone(faint ? t * 0.45 : t) }}
          className="flex flex-1 justify-center rounded-t-[3px] pt-2 font-reading text-[0.7rem] [writing-mode:vertical-rl]"
        >
          {faint ? "" : name}
        </span>
      ))}
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div
      aria-hidden
      className="relative h-32 overflow-hidden rounded-sm border border-rule bg-surface-sunken"
    >
      {children}
    </div>
  );
}

export function ReadPreview() {
  return (
    <Frame>
      <Spines />
      <span className="absolute inset-x-0 bottom-0 h-[5px] bg-rule-strong" />
    </Frame>
  );
}

/** A thread stitched across the shelf: one person or theme, book to book. */
export function ThreadsPreview() {
  return (
    <Frame>
      <Spines faint />
      <svg
        viewBox="0 0 100 50"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
      >
        <path
          d="M2 40 C 12 40, 14 18, 24 20 S 38 36, 48 30 S 62 10, 72 16 S 88 34, 98 22"
          fill="none"
          stroke="var(--ink)"
          strokeWidth={1.4}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {[
        [24, 40],
        [48, 60],
        [72, 32],
      ].map(([x, y]) => (
        <span
          key={x}
          style={{ left: `${x}%`, top: `${y}%` }}
          className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-ink bg-surface-raised"
        />
      ))}
    </Frame>
  );
}

/**
 * A sepia fragment of the southern Levant: the coast from Tyre to the Nile
 * delta, Galilee, the Jordan and the Dead Sea, with a route Nazareth →
 * Capernaum → Jericho → Jerusalem. Projected from real coordinates at small
 * scale; not a map to navigate by.
 */
export function AtlasPreview() {
  return (
    <Frame>
      <svg
        viewBox="84 8 92 68"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
        style={{ background: "var(--map-land)" }}
      >
        <path
          d="M0 0 H145.7 L138.3 16.8 L133.5 34.6 L129.6 40.7 L126.2 56 L119.6 79.4 L110.9 98.2 L106.6 106.9 L97.9 117 L78.3 125.6 L52.2 122 L13 118.7 L0 119 Z"
          fill="var(--map-water)"
          stroke="var(--map-coast)"
          strokeWidth={0.8}
          strokeLinejoin="round"
        />
        <ellipse
          cx={156.2}
          cy={39.7}
          rx={3}
          ry={5.5}
          fill="var(--map-water)"
          stroke="var(--map-coast)"
          strokeWidth={0.6}
        />
        <ellipse
          cx={152.6}
          cy={108}
          rx={4.2}
          ry={14}
          fill="var(--map-water)"
          stroke="var(--map-coast)"
          strokeWidth={0.6}
        />
        <path
          d="M156 45 C 154 52, 157 58, 154 64 S 155 78, 153 84 S 153 90, 152.8 94"
          fill="none"
          stroke="var(--map-coast)"
          strokeWidth={0.8}
        />
        <path
          d="M143.6 45.8 L155.3 36.6 L151.5 62 L149.6 87.1 L140.2 92.6"
          fill="none"
          stroke="var(--ink)"
          strokeWidth={1.1}
          strokeDasharray="2.2 1.8"
          strokeLinecap="round"
        />
        {[
          [143.6, 45.8],
          [155.3, 36.6],
          [149.6, 87.1],
          [140.2, 92.6],
        ].map(([x, y]) => (
          <circle
            key={x}
            cx={x}
            cy={y}
            r={1.9}
            fill="var(--surface-raised)"
            stroke="var(--ink)"
            strokeWidth={1}
          />
        ))}
      </svg>
    </Frame>
  );
}

/** A wide crop of a painted scene: the world beyond the text. */
export function BeyondPreview({ scene = "scene-paul-voyage" }) {
  const s = getScene(scene);
  if (!s) return <Frame>{null}</Frame>;
  const [fx, fy] = s.focus;
  return (
    <Frame>
      <Image
        src={sceneSrc(s.id)}
        alt=""
        fill
        sizes="(min-width: 64rem) 16rem, (min-width: 40rem) 50vw, 100vw"
        style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
        className="scale-[1.35] object-cover"
      />
    </Frame>
  );
}

export const BEYOND_SCENE_TITLE = getScene("scene-paul-voyage")?.title;
