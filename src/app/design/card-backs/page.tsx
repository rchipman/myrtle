import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { Flower } from "@/components/myrtle/brand";

/**
 * Mock: the Genesis deck's card back (Rob chose the full-scene back, with the
 * myrtle flower centred in a diamond like a playing-card back). This page
 * compares fills for the diamond. Dev only.
 */
const SCENE = "/art/books/genesis/hero.webp";
const CAST = [
  ["Noah", "/art/portraits/sketch-noah-medallion-sm.webp"],
  ["Abraham", "/art/portraits/sketch-abraham-medallion-sm.webp"],
  ["Jacob", "/art/portraits/stage-jacob-young-medallion-sm.webp"],
  ["Joseph", "/art/portraits/sketch-joseph-medallion-sm.webp"],
] as const;

const CARD =
  "relative aspect-[5/7] w-56 overflow-hidden rounded-md border border-rule bg-surface-raised shadow-raised";

type Fill = "cream" | "ink" | "outline" | "glass" | "gilt";

const DIAMOND: Record<Fill, CSSProperties> = {
  cream: {
    background: "color-mix(in srgb, var(--surface-raised) 90%, transparent)",
  },
  ink: { background: "rgba(29, 21, 16, 0.82)" },
  outline: {
    background: "transparent",
    border: "1.5px solid var(--gilt)",
    filter: "drop-shadow(0 0 6px rgba(0,0,0,.45))",
  },
  glass: {
    background: "rgba(255,255,255,0.12)",
    backdropFilter: "blur(6px) saturate(1.2)",
    WebkitBackdropFilter: "blur(6px) saturate(1.2)",
  },
  gilt: {
    background: "linear-gradient(135deg, #d4b068, #a8843c 55%, #86662a)",
  },
};

const DEEP = {
  "--flower-line": "#3a2a14",
  "--flower-heart": "#3a2a14",
} as CSSProperties;

/** Flower colours per fill: on dark or busy grounds the outline goes deep brown. */
const FLOWER: Partial<Record<Fill, CSSProperties>> = {
  ink: DEEP,
  outline: DEEP,
  glass: DEEP,
  gilt: {
    "--gilt": "#f3ecdd",
    "--flower-line": "#5a4220",
    "--flower-heart": "#5a4220",
  } as CSSProperties,
};

function Medallion({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={34}
      height={34}
      className="rounded-full object-cover ring-2 ring-surface-raised"
      style={{ outline: "1px solid var(--gilt)", outlineOffset: 2 }}
    />
  );
}

function Back({ fill }: { fill: Fill }) {
  return (
    <div className={CARD}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SCENE}
        alt=""
        className="absolute inset-0 size-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
      <div
        className="absolute inset-3 rounded-sm"
        style={{
          border: "1px solid color-mix(in srgb, var(--gilt) 80%, transparent)",
        }}
      />
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2">
        <div
          className="flex size-14 rotate-45 items-center justify-center"
          style={{
            ...DIAMOND[fill],
            outline: fill === "outline" ? undefined : "1px solid var(--gilt)",
            outlineOffset: 3,
          }}
        >
          <svg
            viewBox="-26 -26 52 52"
            width={34}
            height={34}
            aria-hidden
            className="-rotate-45"
            style={FLOWER[fill]}
          >
            <Flower />
          </svg>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-5 flex flex-col items-center gap-2">
        <div className="flex -space-x-2">
          {CAST.map(([n, s]) => (
            <Medallion key={n} src={s} />
          ))}
        </div>
        <p className="type-ui-overline tracking-[0.2em] text-on-ink">Genesis</p>
      </div>
    </div>
  );
}

function Option({
  label,
  note,
  children,
}: {
  label: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <figure className="flex flex-col items-center gap-3">
      {children}
      <figcaption className="max-w-56 text-center">
        <span className="type-ui-label">{label}</span>
        <span className="mt-1 block type-ui-caption text-ink-muted">
          {note}
        </span>
      </figcaption>
    </figure>
  );
}

const OPTIONS: Array<[string, Fill, string]> = [
  ["Cream (before)", "cream", "The parchment diamond."],
  ["Ink", "ink", "A dark diamond; the gold flower glows on it."],
  ["Outline", "outline", "No fill: a gilt line, the flower on the painting."],
  ["Glass", "glass", "The painting blurred behind it, like frosted glass."],
  ["Gold", "gilt", "Solid gold with a pale flower, like a seal."],
];

export default function CardBacksMock() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <h1 className="type-headline-m">Card backs: Genesis deck (mock)</h1>
      <p className="mt-2 max-w-2xl font-reading text-lg text-ink-muted">
        The full-scene back with the myrtle flower in a centred diamond. Five
        fills for the diamond.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-8">
        {OPTIONS.map(([label, fill, note]) => (
          <Option key={fill} label={label} note={note}>
            <Back fill={fill} />
          </Option>
        ))}
      </div>
    </main>
  );
}
