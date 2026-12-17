"use client";

import { usePathProgress } from "./path-context";
import type { PathRewards } from "@/lib/content/path-rewards";

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/**
 * One line on a path's front door: what it can earn. The passport (its cover
 * is in the corner) and the cards, by number and decks; the decks themselves
 * show on hover or tap. A reader who holds some sees how many.
 */
export function PathRewardsLine({ rewards }: { rewards: PathRewards }) {
  const p = usePathProgress();
  const total = rewards.ideas.length;
  if (total === 0) return null;
  const held = new Set(rewards.ideas);
  const have = new Set(
    (p?.sessions ?? []).flatMap((s) => s.collected).filter((i) => held.has(i)),
  ).size;
  const decks = rewards.decks
    .map((d) => `${d.title}: ${count(d.count, "card", "cards")}`)
    .join("\n");
  return (
    <p
      className="shrink-0 border-b border-rule bg-surface px-4 py-1.5 text-center type-ui-caption text-ink-muted"
      data-tip={decks}
      tabIndex={0}
    >
      A passport, and {count(total, "card", "cards")} from{" "}
      {count(rewards.decks.length, "deck", "decks")}
      {have > 0 && (
        <span className="text-ink">
          {" "}
          · {have} of {total} held
        </span>
      )}
    </p>
  );
}
