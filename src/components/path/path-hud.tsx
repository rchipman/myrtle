"use client";
/**
 * The Path's corner, like a game's: the reader's avatar (their current
 * station's portrait), level (the station's number on the great journey),
 * traveler title and XP, with a thin bar to the next level. All of it comes
 * from My Journey's own rules (useJourney), and it opens My Journey.
 */
import Link from "next/link";
import { useJourney, type JourneyData } from "@/lib/progress/hooks";

export function PathHud({
  data,
  avatars,
}: {
  data: JourneyData;
  /** Bust portrait by station id. */
  avatars: Record<string, string>;
}) {
  const j = useJourney(data);
  const pos = j?.station;
  if (!j || !pos) return <span aria-hidden className="h-11 w-11 sm:w-48" />;
  const s = pos.current;
  const avatar = avatars[s.id];
  const level = s.order;
  return (
    <Link
      href="/journey"
      aria-label={`Level ${level}, ${s.traveler}, ${j.xp.total} XP${
        pos.next ? `, ${pos.toNext} XP to level ${level + 1}` : ""
      }. Open My Journey.`}
      className="group flex shrink-0 items-center gap-2.5 rounded-full py-1 pr-1 pl-3 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <span aria-hidden className="hidden min-w-0 text-right sm:block">
        <span className="block truncate font-ui text-sm leading-tight font-semibold text-ink">
          {s.traveler}
        </span>
        <span className="mt-0.5 flex items-center justify-end gap-2 font-ui text-xs leading-tight text-ink-muted tabular-nums">
          Level {level} · {j.xp.total} XP
          {pos.next && (
            <span className="block h-1.5 w-20 overflow-hidden rounded-pill bg-rule-strong/50">
              <span
                className="block h-full rounded-pill bg-ink"
                style={{ width: `${pos.along}%` }}
              />
            </span>
          )}
        </span>
      </span>
      <span aria-hidden className="relative">
        <span className="block size-10 overflow-hidden rounded-full border-2 border-surface-raised bg-surface-sunken shadow-raised">
          {avatar && (
            // eslint-disable-next-line @next/next/no-img-element -- a 40px crop
            <img src={avatar} alt="" className="size-full object-cover" />
          )}
        </span>
        <span className="absolute -right-1.5 -bottom-1 grid h-5 min-w-5 place-items-center rounded-pill border-2 border-surface-raised bg-ink px-1 font-ui text-[0.6875rem] leading-none font-semibold text-on-ink tabular-nums">
          {level}
        </span>
      </span>
    </Link>
  );
}
