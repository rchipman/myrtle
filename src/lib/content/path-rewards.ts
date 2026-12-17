/**
 * What a path can earn, worked out from its content (path-front-door-rewards):
 * a card for every idea of its road that has one, each in its book's deck
 * (a Beyond idea in its era's deck; an idea with no card counts for nothing).
 */
import { visiblePath } from "./paths";
import { cardQuizzes } from "./site-content";

export type PathRewards = {
  /** The ideas whose cards the path can give, in road order. */
  ideas: string[];
  /** The decks they come from, most cards first. */
  decks: Array<{ id: string; title: string; count: number }>;
};

export function pathRewards(pathId: string): PathRewards {
  const path = visiblePath(pathId);
  const cards = cardQuizzes();
  const ideas: string[] = [];
  const decks = new Map<string, { id: string; title: string; count: number }>();
  for (const s of path?.sessions ?? [])
    for (const k of s.ideaViews) {
      if (!cards.has(k.id) || ideas.includes(k.id)) continue;
      ideas.push(k.id);
      const d = decks.get(k.book) ?? {
        id: k.book,
        title: k.bookTitle,
        count: 0,
      };
      d.count++;
      decks.set(k.book, d);
    }
  return {
    ideas,
    decks: [...decks.values()].sort((a, b) => b.count - a.count),
  };
}
