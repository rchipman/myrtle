"use client";

import {
  createContext,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { levelStanding } from "@/lib/progress/levels";
import { usePortrait } from "@/lib/progress/use-portrait";
import {
  ReadingSettingsSheet,
  showReadingSheet,
} from "@/components/myrtle/reading-settings";
import { ArtSettingsSheet } from "@/components/myrtle/art-settings";
import { JourneyMenuPanel, ReviewPip } from "./journey-menu";
import {
  useJourney,
  useJourneyData,
  type JourneyData,
} from "@/lib/progress/hooks";
import { JOURNEY } from "@/lib/story";
import { useReaderName } from "@/lib/prefs";
import { cn } from "@/lib/cn";
import { PANEL_FLOATING } from "@/lib/ui";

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
  /** Left out, it is fetched once (useJourneyData). */
  data?: JourneyData;
  /** Phones: the medallion alone, in the header's top row. */
  compact?: boolean;
  className?: string;
}) {
  const path = usePathname();
  const j = useJourney(useJourneyData(data));
  const name = useReaderName();
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const artRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const here = path === JOURNEY.href || path.startsWith(`${JOURNEY.href}/`);
  // the levels and the chosen portrait (Rob, 2026-12-12), as on the hub
  const lv = j ? levelStanding(j.xp.total) : null;
  const portrait = usePortrait(lv?.level ?? 1);
  const s = lv && {
    traveler: lv.here.title,
    order: lv.level,
    portrait,
  };
  const along = lv?.along ?? 0;
  const next = lv?.next;
  const reviewReady = !!(s && j?.canReview && j.pending.length > 0);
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
    // 23rem, so it grows with a larger text size rather than clipping
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const w = Math.min(23 * rem, vw - 16);
    menu.style.width = `${w}px`;
    menu.style.top = `${Math.round(r.bottom + 8)}px`;
    menu.style.left = `${Math.round(Math.min(Math.max(8, r.right - w), vw - w - 8))}px`;
  }

  // A settings sheet opens in the menu's place; its "Menu" link brings the
  // menu back (Rob, 2026-12-08)
  function drill(sheet: HTMLDialogElement | null) {
    menuRef.current?.hidePopover();
    const btn = buttonRef.current;
    if (sheet && btn) showReadingSheet(sheet, btn.getBoundingClientRect());
  }
  function backToMenu() {
    place();
    menuRef.current?.showPopover();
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
            ? `${JOURNEY.label}: ${name ? `${name}, ` : ""}${s.traveler}, level ${s.order}, ${j!.xp.total} XP${next ? `, ${lv!.toNext} XP to the next level` : ""}${reviewReady ? ", a review is ready" : ""}. Menu`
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
            <ReviewPip className="absolute top-0 right-0" />
          ) : null}
        </span>
        {compact ? null : s ? (
          <span aria-hidden className="flex flex-col items-start leading-none">
            <span className="max-w-32 truncate type-ui-label">
              {name ?? s.traveler}
            </span>{" "}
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
        className={cn(
          PANEL_FLOATING,
          // top, right and width are near where place() puts it: under the
          // header, at the page container's right edge (CONTAINER's gutters).
          // They hold when the page's script hasn't run yet (a slow first
          // load, or a dev server whose scripts were refused), since the
          // popover still opens without it. Seen in Safari, 2026-12-14.
          "fixed inset-auto top-17 right-2 md:right-12 lg:right-[max(5rem,calc((100vw-var(--container-container-max))/2))] m-0 w-[min(23rem,calc(100vw-1rem))] max-h-[calc(100dvh-5rem)] overflow-y-auto whitespace-normal p-0 text-ink",
        )}
      >
        <JourneyMenuPanel
          journey={j}
          onNavigate={() => menuRef.current?.hidePopover()}
          onReadingSettings={() => drill(sheetRef.current)}
          onArtSettings={() => drill(artRef.current)}
        />
      </div>
      <ReadingSettingsSheet ref={sheetRef} onBack={backToMenu} />
      <ArtSettingsSheet ref={artRef} onBack={backToMenu} />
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

const JourneyDataContext = createContext<{ data?: JourneyData } | null>(null);

/** Focus mode's layout lets its top bars show the badge; the data, left
 * out, is fetched once (useJourneyData). */
export function JourneyDataProvider({
  data,
  children,
}: {
  data?: JourneyData;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ data }), [data]);
  return (
    <JourneyDataContext.Provider value={value}>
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
  const here = useContext(JourneyDataContext);
  if (!here) return null;
  const data = here.data;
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
