import { MapPin, type LocationConfidence } from "@/components/myrtle/map-pin";

const PINS: Array<{
  name: string;
  portrait?: string;
  confidence: LocationConfidence;
  x: number;
  y: number;
}> = [
  {
    name: "Jerusalem",
    portrait: "jerusalem",
    confidence: "certain",
    x: 56,
    y: 58,
  },
  { name: "Ruth (Moab)", portrait: "ruth", confidence: "likely", x: 74, y: 70 },
  {
    name: "Peter (Capernaum)",
    portrait: "peter",
    confidence: "certain",
    x: 62,
    y: 20,
  },
  {
    name: "Mount Sinai",
    portrait: "moses",
    confidence: "uncertain",
    x: 28,
    y: 86,
  },
];

/**
 * Stand-in for the M3 Atlas: a monochrome basemap from the map tokens, with
 * portrait pins. The only color on it comes from the subjects themselves.
 */
export function MockMap() {
  return (
    <figure>
      <div
        className="relative aspect-[16/10] overflow-hidden rounded-xl border border-rule"
        style={{ background: "var(--map-water)" }}
      >
        <svg
          aria-hidden
          viewBox="0 0 160 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          <path
            d="M0 0 H160 V100 H70 C66 90 60 84 58 76 C55 66 50 60 46 50 C42 40 40 30 36 22 C30 12 18 8 0 10 Z"
            fill="var(--map-land)"
            stroke="var(--map-coast)"
            strokeWidth={0.6}
          />
          <path
            d="M103 18 C105 22 104 27 101 29 C98 27 98 22 103 18 Z"
            fill="var(--map-water)"
            stroke="var(--map-coast)"
            strokeWidth={0.5}
          />
          <path
            d="M101 29 C102 40 100 52 101 62"
            fill="none"
            stroke="var(--map-coast)"
            strokeWidth={0.5}
          />
          <path
            d="M100 62 C104 64 105 74 101 80 C97 76 97 66 100 62 Z"
            fill="var(--map-water)"
            stroke="var(--map-coast)"
            strokeWidth={0.5}
          />
          <path
            d="M44 92 C58 80 76 74 88 58 C92 52 94 42 98 32"
            fill="none"
            stroke="var(--ink-muted)"
            strokeWidth={0.6}
            strokeDasharray="2 1.5"
          />
        </svg>
        <span
          className="absolute top-[45%] left-[8%] font-reading text-sm tracking-[0.3em] uppercase italic"
          style={{ color: "var(--map-label)" }}
        >
          Great Sea
        </span>
        {PINS.map((p) => (
          <span
            key={p.name}
            className="absolute -translate-x-1/2 -translate-y-[calc(100%-1.75rem)]"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          >
            <MapPin
              name={p.name}
              portrait={p.portrait}
              confidence={p.confidence}
              size={36}
            />
          </span>
        ))}
      </div>
      <figcaption className="mt-2 font-ui text-xs text-ink-muted">
        Ring style shows location certainty: solid = certain, dashed = likely,
        dotted = uncertain. Dashed route = traditional path.
      </figcaption>
    </figure>
  );
}
