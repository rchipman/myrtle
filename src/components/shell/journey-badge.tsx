"use client";

import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import {
  ReadingSettingsSheet,
  showReadingSheet,
} from "@/components/myrtle/reading-settings";
import { JourneyMenuPanel, ReviewPip } from "./journey-menu";
import { useJourney, type JourneyData } from "@/lib/progress/hooks";
import { JOURNEY } from "@/lib/story";
import { useReaderName } from "@/lib/prefs";
import { cn } from "@/lib/cn";

/**
 * My Journey on every top bar: the reader's station medallion, traveler title
 * and level, with XP to the next level as a ring (Rob, 2026-12-06). It opens
 * a menu (JourneyMenuPanel) with the way into My Journey, links back to what
 * you were doing, and the theme, BSB/KJV and reading settings, which used to
 * be buttons of their own. Until progress has loaded from the browser it
 * shows the plain "My Journey" label at the same height.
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
  const name = useReaderName();
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const here = path === JOURNEY.href || path.startsWith(`${JOURNEY.href}/`);
  const s = j?.station?.current;
  const along = j?.station?.along ?? 0;
  const next = j?.station?.next;
  const reviewReady = !!(s && j.canReview && j.pending.length > 0);
  // Equal 2px bands inside the 42px pill (Rob, 2026-12-06): margin from the
  // pill's edge, the ring, the gap to the medallion. Phones the same.
  const band = 2;
  const ring = 42 - 2 * band;
  const stroke = band;
  const size = ring - 2 * (stroke + band);

  // Placed under the badge, right edges aligned, kept on screen. Runs on the
  // click, before the browser opens the popover.
  function place() {
    const btn = buttonRef.current;
    const menu = menuRef.current;
    if (!btn || !menu) return;
    const r = btn.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const w = Math.min(320, vw - 16);
    menu.style.width = `${w}px`;
    menu.style.top = `${Math.round(r.bottom + 8)}px`;
    menu.style.left = `${Math.round(Math.min(Math.max(8, r.right - w), vw - w - 8))}px`;
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={menuId}
        onClick={place}
        aria-expanded={open}
        aria-label={
          s
            ? `${JOURNEY.label}: ${name ? `${name}, ` : ""}${s.traveler}, level ${s.order}, ${j.xp.total} XP${next ? `, ${j.station!.toNext} XP to the next level` : ""}${reviewReady ? ", a review is ready" : ""}. Menu`
            : `${JOURNEY.label} menu`
        }
        className={cn(
          "inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-pill border border-rule bg-surface-raised text-ink transition-colors duration-200 hover:border-ink-muted motion-reduce:transition-none",
          (here || open) && "border-ink hover:border-ink",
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
              <PortraitPlaceholder
                size={size}
                kind="place"
                variant="medallion"
              />
            )}
          </span>
          {reviewReady ? (
            <ReviewPip className="absolute -top-0.5 -right-0.5" />
          ) : null}
        </span>
        {compact ? null : s ? (
          <span aria-hidden className="flex flex-col items-start leading-none">
            <span className="max-w-32 truncate type-ui-label">
              {name ?? s.traveler}
            </span>
            <span className="mt-0.5 font-ui text-[0.6875rem] text-ink-muted tabular-nums">
              {name ? `${s.traveler} · ` : ""}Level {s.order}
            </span>
          </span>
        ) : (
          <span aria-hidden className="type-ui-label">
            {JOURNEY.label}
          </span>
        )}
      </button>
      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        onToggle={(e) => setOpen(e.newState === "open")}
        className="fixed inset-auto m-0 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-rule bg-surface-raised p-0 text-ink shadow-card"
      >
        <JourneyMenuPanel
          journey={j}
          onNavigate={() => menuRef.current?.hidePopover()}
          onReadingSettings={() => {
            menuRef.current?.hidePopover();
            const btn = buttonRef.current;
            if (sheetRef.current && btn)
              showReadingSheet(sheetRef.current, btn.getBoundingClientRect());
          }}
        />
      </div>
      <ReadingSettingsSheet ref={sheetRef} />
    </>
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
