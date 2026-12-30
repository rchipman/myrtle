/**
 * Awards for using Myrtle (Rob, 2026-12-12, the journey rethink):
 * "streaks, time spent listening, time spent in watch mode, notes,
 * highlights, reflections, tests taken/questions answered (even if they were
 * wrong), glossary entries read/visited, atlas places clicked into". Four
 * steps each, each stamp finer than the last. Draft numbers. What a reader
 * has finished (books, paths, cards) shows on the books, passports and decks
 * instead.
 */
import {
  BookA,
  Bookmark,
  CircleHelp,
  Clapperboard,
  Feather,
  Flame,
  Headphones,
  Highlighter,
  type LucideIcon,
  MapPin,
  NotebookPen,
} from "lucide-react";
import { NOTHING_EARNED, NOTHING_EARNED_LINE } from "./award-row";
import { AwardBadge, type BadgeTier } from "@/components/progress/award-badge";
import { cn } from "@/lib/cn";
import { DAY_SECS, type ProgressState } from "@/lib/progress/model";
import { markCounts } from "@/lib/progress/rules";
import { PANEL_RAISED } from "@/lib/ui";

export type UsageKind =
  | "streak"
  | "listen"
  | "watch"
  | "answers"
  | "reflections"
  | "notes"
  | "highlights"
  | "saved"
  | "glossary"
  | "atlas";

export type UsageGroup = {
  kind: UsageKind;
  group: string;
  blurb: string;
  icon: LucideIcon;
  /** The illuminated step's colour. */
  hue: string;
  /** The four steps: how many, and the award's name. */
  steps: [number, string][];
};

export const USAGE_AWARDS: UsageGroup[] = [
  {
    kind: "streak",
    group: "Days in a row",
    hue: "#7a2a22",
    blurb: "Coming back, day after day",
    icon: Flame,
    steps: [
      [3, "Three days"],
      [7, "A week"],
      [30, "A month"],
      [100, "A hundred days"],
    ],
  },
  {
    kind: "listen",
    group: "Listening",
    hue: "#24406e",
    blurb: "Hours spent hearing the Bible read",
    icon: Headphones,
    steps: [
      [1, "First hour"],
      [10, "Ten hours"],
      [50, "Fifty hours"],
      [100, "A hundred hours"],
    ],
  },
  {
    kind: "watch",
    group: "Watching",
    hue: "#4b2a5e",
    blurb: "Hours spent in Watch mode",
    icon: Clapperboard,
    steps: [
      [1, "First hour"],
      [10, "Ten hours"],
      [25, "Twenty-five hours"],
      [50, "Fifty hours"],
    ],
  },
  {
    kind: "answers",
    group: "Questions answered",
    hue: "#1f5a52",
    blurb: "Every answer counts, right or wrong",
    icon: CircleHelp,
    steps: [
      [10, "Ten questions"],
      [100, "A hundred"],
      [500, "Five hundred"],
      [1000, "A thousand"],
    ],
  },
  {
    kind: "reflections",
    group: "Reflections",
    hue: "#5e3b22",
    blurb: "Thoughts written down after a path step or a book",
    icon: Feather,
    steps: [
      [1, "A first reflection"],
      [10, "Ten reflections"],
      [50, "Fifty reflections"],
      [100, "A hundred reflections"],
    ],
  },
  {
    kind: "notes",
    group: "Notes",
    hue: "#2f4a2a",
    blurb: "Notes in the margin",
    icon: NotebookPen,
    steps: [
      [1, "A first note"],
      [10, "Ten notes"],
      [50, "Fifty notes"],
      [100, "A hundred notes"],
    ],
  },
  {
    kind: "highlights",
    group: "Highlights",
    hue: "#8a5a12",
    blurb: "Verses marked in colour",
    icon: Highlighter,
    steps: [
      [1, "A first highlight"],
      [10, "Ten highlights"],
      [50, "Fifty highlights"],
      [100, "A hundred highlights"],
    ],
  },
  {
    kind: "saved",
    group: "Saved verses",
    hue: "#6b1f3a",
    blurb: "Verses kept to come back to",
    icon: Bookmark,
    steps: [
      [1, "A first saved verse"],
      [10, "Ten saved verses"],
      [50, "Fifty saved verses"],
      [100, "A hundred saved verses"],
    ],
  },
  {
    kind: "glossary",
    group: "Words looked up",
    hue: "#2a3f4f",
    blurb: "Glossary entries opened",
    icon: BookA,
    steps: [
      [10, "Ten words"],
      [50, "Fifty words"],
      [150, "A hundred and fifty"],
      [300, "Three hundred"],
    ],
  },
  {
    kind: "atlas",
    group: "Places visited",
    hue: "#3d5a1f",
    blurb: "Places opened on the Atlas",
    icon: MapPin,
    steps: [
      [10, "Ten places"],
      [50, "Fifty places"],
      [100, "A hundred places"],
      [200, "Two hundred places"],
    ],
  },
];

/** How many steps of a group a count reaches. */
export const stepsReached = (g: UsageGroup, count: number) =>
  g.steps.filter(([n]) => count >= n).length;

/** The awards list: each kind, its four stamps, and how far to the next. */
export function UsageAwards({
  counts,
  hideUnearned = false,
}: {
  /** Each kind's count; a kind left out is not counted yet. */
  counts: Partial<Record<UsageKind, number>>;
  /** Only the steps reached (awards-hide-unearned). */
  hideUnearned?: boolean;
}) {
  const total = USAGE_AWARDS.length * 4;
  const got = usageEarned(counts);
  return (
    <div className={cn(PANEL_RAISED, "px-5 py-5 sm:px-6")}>
      <p className="text-right font-ui text-sm text-ink-muted">
        {got} of {total} earned
      </p>
      {hideUnearned && !got && (
        <p className={NOTHING_EARNED_LINE}>{NOTHING_EARNED}</p>
      )}
      <ul className="mt-2 divide-y divide-rule">
        {USAGE_AWARDS.map((g) => {
          const count = counts[g.kind];
          const reached = stepsReached(g, count ?? 0);
          if (hideUnearned && !reached) return null;
          const next = g.steps[reached];
          return (
            <li
              key={g.kind}
              className="grid gap-3 py-4 sm:grid-cols-[13rem_1fr] sm:items-center"
            >
              <div>
                <p className="font-ui text-sm font-medium">{g.group}</p>
                <p className="font-ui text-xs text-ink-muted">{g.blurb}</p>
                <p className="mt-1 font-ui text-xs text-ink-muted tabular-nums">
                  {count === undefined
                    ? "Not counted yet"
                    : next
                      ? `${count.toLocaleString()} of ${next[0].toLocaleString()} for the next`
                      : "All four earned"}
                </p>
              </div>
              <ul
                className={
                  hideUnearned && reached < 4
                    ? "flex justify-center gap-2 [&>li]:max-w-32 [&>li]:flex-1"
                    : "grid grid-cols-4 gap-2"
                }
              >
                {g.steps.map(([n, title], i) => {
                  const has = i < reached;
                  if (hideUnearned && !has) return null;
                  return (
                    <li
                      key={n}
                      className={cn(
                        "flex flex-col items-center gap-1.5 text-center",
                        !has && "text-ink-muted",
                      )}
                    >
                      <AwardBadge
                        icon={g.icon}
                        tier={(i + 1) as BadgeTier}
                        got={has}
                        hue={g.hue}
                        size={60}
                      />
                      <span className="font-reading text-xs leading-tight text-balance sm:text-sm">
                        {title}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Each kind's count from the reader's progress. Listening and watching count
 * whole hours; the glossary and the Atlas count each entry or place once.
 */
export function usageCounts(
  progress: ProgressState,
  longestStreak: number,
): Partial<Record<UsageKind, number>> {
  const marks = markCounts(progress);
  return {
    streak: longestStreak,
    answers: progress.answers.length,
    reflections: progress.reflections.filter((r) => r.text.trim()).length,
    notes: marks.note,
    highlights: marks.highlight,
    saved: marks.saved,
    listen: hours(progress, "listen"),
    watch: hours(progress, "watch"),
    glossary: opened(progress, "glossary"),
    atlas: opened(progress, "atlas"),
  };
}

/** Each device's seconds summed per day, at most a whole day each day. */
const hours = (p: ProgressState, kind: "listen" | "watch") => {
  const perDay = new Map<string, number>();
  for (const u of p.uses)
    if (u.kind === kind && "secs" in u)
      perDay.set(u.day, (perDay.get(u.day) ?? 0) + u.secs);
  let secs = 0;
  for (const s of perDay.values()) secs += Math.min(DAY_SECS, s);
  return Math.floor(secs / 3600);
};
const opened = (p: ProgressState, kind: "glossary" | "atlas") =>
  p.uses.filter((u) => u.kind === kind).length;

/** How many of the usage awards' steps the counts reach. */
export const usageEarned = (counts: Partial<Record<UsageKind, number>>) =>
  USAGE_AWARDS.reduce((n, g) => n + stepsReached(g, counts[g.kind] ?? 0), 0);
