"use client";

import { createContext, useContext, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { useJourney, type JourneyData } from "@/lib/progress/hooks";
import { JOURNEY } from "@/lib/story";
import { cn } from "@/lib/cn";

/**
 * My Journey in the header: the reader's station medallion, traveler title
 * level, with XP to the next level as a ring, on every page (Rob, 2026-12-06). Until progress has loaded from
 * the browser it shows the plain "My Journey" label at the same height.
 */
export function JourneyBadge({
  data,
  compact = false,
  className,
}: {
  data: JourneyData;
  /** Phones: the medallion alone, in the header's top row. */
  compact?: boolean;
  className?: string;
}) {
  const path = usePathname();
  const j = useJourney(data);
  const here = path === JOURNEY.href || path.startsWith(`${JOURNEY.href}/`);
  const s = j?.station?.current;
  const along = j?.station?.along ?? 0;
  const next = j?.station?.next;
  // Equal 2px bands inside the 42px pill (Rob, 2026-12-06): margin from the
  // pill's edge, the ring, the gap to the medallion. Phones the same.
  const band = 2;
  const ring = 42 - 2 * band;
  const stroke = band;
  const size = ring - 2 * (stroke + band);
  return (
    <Link
      href={JOURNEY.href}
      aria-current={here ? "page" : undefined}
      aria-label={
        s
          ? `${JOURNEY.label}: ${s.traveler}, level ${s.order}, ${j.xp.total} XP${next ? `, ${j.station!.toNext} XP to the next level` : ""}`
          : compact
            ? JOURNEY.label
            : undefined
      }
      className={cn(
        "inline-flex min-h-11 items-center gap-2.5 rounded-pill border border-rule bg-surface-raised text-ink transition-colors duration-200 hover:border-ink-muted motion-reduce:transition-none",
        here && "border-ink hover:border-ink",
        compact ? "size-11 justify-center" : "py-0.5 pr-5 pl-0.5",
        className,
      )}
    >
      <span
        aria-hidden
        className="relative flex shrink-0 items-center justify-center"
        style={{ width: ring, height: ring }}
      >
        {s ? <XpRing size={ring} stroke={stroke} along={along} /> : null}
        <span
          className="flex rounded-full"
          style={{ width: size, height: size }}
        >
          {s?.portrait ? (
            <Portrait
              id={s.portrait}
              size={size}
              variant="medallion"
              ring={false}
              alt=""
            />
          ) : (
            <PortraitPlaceholder size={size} label={s?.place ?? ""} />
          )}
        </span>
      </span>
      {compact ? null : s ? (
        <span aria-hidden className="flex flex-col leading-none">
          <span className="type-ui-label">{s.traveler}</span>
          <span className="mt-0.5 font-ui text-[0.6875rem] text-ink-muted tabular-nums">
            Level {s.order}
          </span>
        </span>
      ) : (
        <span className="type-ui-label">{JOURNEY.label}</span>
      )}
    </Link>
  );
}

/**
 * XP toward the next station as a ring around the medallion (Rob,
 * 2026-12-06): a faint full track, filled in gilt clockwise from the top.
 * Full at the last station.
 */
function XpRing({
  size,
  stroke,
  along,
}: {
  size: number;
  stroke: number;
  along: number;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, along)) / 100) * c;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="absolute inset-0 -rotate-90"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={stroke}
        className="stroke-rule"
      />
      {filled > 0 ? (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c}`}
          className="stroke-gilt transition-[stroke-dasharray] duration-500 motion-reduce:transition-none"
        />
      ) : null}
    </svg>
  );
}

const JourneyDataContext = createContext<JourneyData | null>(null);

/** Focus mode's layout hands the badge its data once, for every top bar. */
export function JourneyDataProvider({
  data,
  children,
}: {
  data: JourneyData;
  children: ReactNode;
}) {
  return (
    <JourneyDataContext.Provider value={data}>
      {children}
    </JourneyDataContext.Provider>
  );
}

/**
 * My Journey in a focus-mode top bar (Atlas, Path steps, key ideas, the
 * Bible reader), for consistency with the site header (Rob, 2026-12-06):
 * the pill from tablet up, the ringed medallion on phones.
 */
export function FocusJourneyBadge({ className }: { className?: string }) {
  const data = useContext(JourneyDataContext);
  if (!data) return null;
  return (
    <>
      <JourneyBadge
        data={data}
        compact
        className={cn("md:hidden", className)}
      />
      <JourneyBadge data={data} className={cn("max-md:hidden", className)} />
    </>
  );
}
