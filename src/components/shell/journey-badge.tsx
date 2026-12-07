"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { useJourney, type JourneyData } from "@/lib/progress/hooks";
import { JOURNEY } from "@/lib/story";
import { cn } from "@/lib/cn";

/**
 * My Journey in the header: the reader's station medallion, traveler title
 * and XP, on every page (Rob, 2026-12-06). Until progress has loaded from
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
  // The medallion: 32px in the pill, nearly the whole 44px circle on phones.
  const size = compact ? 40 : 32;
  return (
    <Link
      href={JOURNEY.href}
      aria-current={here ? "page" : undefined}
      aria-label={
        s
          ? `${JOURNEY.label}: ${s.traveler}, ${j.xp.total} XP`
          : compact
            ? JOURNEY.label
            : undefined
      }
      className={cn(
        "inline-flex min-h-11 items-center gap-2.5 rounded-pill border border-rule bg-surface-raised text-ink shadow-raised transition duration-200 hover:border-ink-muted hover:shadow-lift motion-reduce:transition-none",
        here && "outline-2 outline-offset-2 outline-rule-strong",
        compact ? "size-11 justify-center" : "py-1 pr-5 pl-1",
        className,
      )}
    >
      <span
        aria-hidden
        className="flex shrink-0 rounded-full"
        style={{ width: size, height: size }}
      >
        {s?.portrait ? (
          <Portrait id={s.portrait} size={size} variant="medallion" alt="" />
        ) : (
          <PortraitPlaceholder size={size} label={s?.place ?? ""} />
        )}
      </span>
      {compact ? null : s ? (
        <span aria-hidden className="flex flex-col leading-none">
          <span className="type-ui-label">{s.traveler}</span>
          <span className="mt-0.5 font-ui text-[0.6875rem] text-ink-muted tabular-nums">
            {j.xp.total} XP
          </span>
        </span>
      ) : (
        <span className="type-ui-label">{JOURNEY.label}</span>
      )}
    </Link>
  );
}
