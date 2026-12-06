/**
 * Collectible cards and milestone reviews: the reinforcement that moves the
 * journey on. All derived from the progress records, all pure.
 *
 * The rules (docs/plans/card-collection.md, recorded in docs/DECISIONS.md):
 *  - Card collected: every question in the idea's quiz has a right latest
 *    answer. A miss can be put right later; once collected, a card is never
 *    taken away (it is collected at the first moment that held).
 *  - Milestones open a review: arriving at a journey station after the first,
 *    every CARDS_PER_MILESTONE cards collected, and every card of a book
 *    collected. A review needs MIN_CARDS_FOR_REVIEW collected cards.
 *  - The gate: the reader moves to the next station only when the review of
 *    the station they are at is passed, and no card or book milestone opened
 *    while they were here is still waiting. XP keeps counting meanwhile.
 *    Reading is never gated. A station once reached is never lost.
 *  - Passing a later card milestone ("cards:30") also covers earlier ones.
 */
import type { Station } from "@/lib/content/schema";
import { daysBetween, type Day } from "./dates";
import type { ProgressState } from "./model";
import {
  dueReviewsFor,
  isPass,
  questionKey,
  reviewLog,
  stationFor,
  summarize,
  xpBreakdown,
  type Catalog,
  type StationPosition,
} from "./rules";

export const CARDS_PER_MILESTONE = 10;
export const MIN_CARDS_FOR_REVIEW = 3;
/** Card strength steps shown as the gilt edge: 0 (just collected) to 3. */
export const MAX_STRENGTH = 3;

export type CollectedCard = { idea: string; book: string; at: number };

const allCards = (catalog: Catalog) =>
  catalog.books.flatMap((b) =>
    (b.cards ?? []).map((c) => ({ ...c, book: b.id })),
  );

/** Collected cards in the order they were collected. */
export function collectedCards(
  state: ProgressState,
  catalog: Catalog,
): CollectedCard[] {
  const cards = allCards(catalog).filter((c) => c.questions.length > 0);
  const byKey = new Map<string, typeof cards>();
  for (const c of cards)
    for (const q of c.questions) {
      const k = questionKey(c.quiz, q);
      byKey.set(k, [...(byKey.get(k) ?? []), c]);
    }
  const right = new Set<string>();
  const got = new Map<string, CollectedCard>();
  for (const a of [...state.answers].sort((x, y) => x.at - y.at)) {
    const k = questionKey(a.quiz, a.q);
    if (a.correct) right.add(k);
    else right.delete(k);
    if (!a.correct) continue;
    for (const c of byKey.get(k) ?? []) {
      if (got.has(c.idea)) continue;
      if (c.questions.every((q) => right.has(questionKey(c.quiz, q))))
        got.set(c.idea, { idea: c.idea, book: c.book, at: a.at });
    }
  }
  return [...got.values()];
}

/** Only the records up to and including time `t`. */
export function asOf(state: ProgressState, t: number): ProgressState {
  return {
    ...state,
    reads: state.reads.filter((r) => r.at <= t),
    answers: state.answers.filter((a) => a.at <= t),
    milestones: state.milestones.filter((m) => m.at <= t),
  };
}

export type MilestoneKind = "station" | "cards" | "book";
export type OpenMilestone = {
  /** "station:ur", "cards:10", "book:ruth" */
  id: string;
  kind: MilestoneKind;
  /** Station id, card count or book id. */
  of: string;
  openedAt: number;
};

/** Card and book milestones that have opened, oldest first. */
function cardMilestones(
  collected: CollectedCard[],
  catalog: Catalog,
): OpenMilestone[] {
  const out: OpenMilestone[] = [];
  collected.forEach((c, i) => {
    const n = i + 1;
    if (n % CARDS_PER_MILESTONE === 0)
      out.push({
        id: `cards:${n}`,
        kind: "cards",
        of: String(n),
        openedAt: c.at,
      });
  });
  for (const b of catalog.books) {
    const ids = (b.cards ?? [])
      .filter((c) => c.questions.length > 0)
      .map((c) => c.idea);
    if (ids.length === 0) continue;
    const mine = collected.filter((c) => c.book === b.id);
    if (mine.length < ids.length) continue;
    const at = Math.max(...mine.map((c) => c.at));
    out.push({ id: `book:${b.id}`, kind: "book", of: b.id, openedAt: at });
  }
  return out.sort((a, b) => a.openedAt - b.openedAt);
}

/** True if the milestone was passed (by time `t`, inclusive). */
export function isPassed(
  state: ProgressState,
  m: Pick<OpenMilestone, "id" | "kind" | "of">,
  t = Infinity,
): boolean {
  return state.milestones.some((r) => {
    if (r.at > t || !isPass(r)) return false;
    if (r.milestone === m.id) return true;
    if (m.kind !== "cards" || !r.milestone.startsWith("cards:")) return false;
    return Number(r.milestone.slice(6)) >= Number(m.of);
  });
}

/**
 * The station index the reader has reached at time `t`, gates applied. Never
 * decreases as records are added (a station once reached stays reached).
 */
export function gatedStationIndex(
  state: ProgressState,
  catalog: Catalog,
  stations: Array<Pick<Station, "id" | "xp">>,
  t = Infinity,
): number {
  if (stations.length === 0) return 0;
  const s = Number.isFinite(t) ? asOf(state, t) : state;
  const byXp = stationFor(xpBreakdown(s, catalog).total, stations)!.index;
  let cap = byXp;
  for (const m of cardMilestones(collectedCards(s, catalog), catalog)) {
    if (isPassed(s, m)) continue;
    cap = Math.min(
      cap,
      gatedStationIndex(state, catalog, stations, m.openedAt - 1),
    );
  }
  let idx = 0;
  while (idx < cap) {
    if (idx >= 1) {
      const st = stations[idx];
      if (!isPassed(s, { id: `station:${st.id}`, kind: "station", of: st.id }))
        break;
    }
    idx++;
  }
  return idx;
}

/** Milestone reviews waiting for the reader, the one that gates first. */
export function pendingMilestones(
  state: ProgressState,
  catalog: Catalog,
  stations: Array<Pick<Station, "id" | "xp">>,
): OpenMilestone[] {
  const out: OpenMilestone[] = [];
  const idx = gatedStationIndex(state, catalog, stations);
  if (idx >= 1) {
    const st = stations[idx];
    const m: OpenMilestone = {
      id: `station:${st.id}`,
      kind: "station",
      of: st.id,
      openedAt: 0,
    };
    if (!isPassed(state, m)) out.push(m);
  }
  const open = cardMilestones(collectedCards(state, catalog), catalog).filter(
    (m) => !isPassed(state, m),
  );
  // Only the newest card-count milestone: passing it covers the earlier ones.
  const newestCards = open.filter((m) => m.kind === "cards").at(-1);
  return [
    ...out,
    ...open.filter((m) => m.kind !== "cards" || m === newestCards),
  ];
}

export type CardStanding = {
  idea: string;
  book: string;
  collectedAt: number;
  /** 0–MAX_STRENGTH: milestone reviews that showed this card without a miss. */
  strength: number;
  /** Missed in its last review, or one of its questions is due for review. */
  practice: boolean;
  /** Higher means weaker: what a review should show first. */
  weakness: number;
};

/** Strength, practice mark and weakness for every collected card. */
export function cardStandings(
  state: ProgressState,
  catalog: Catalog,
  today: Day,
): CardStanding[] {
  const collected = collectedCards(state, catalog);
  const log = reviewLog(state.answers);
  const due = new Set(
    dueReviewsFor(state, today)
      .map((c) => c.idea)
      .filter(Boolean),
  );
  return collected.map((c) => {
    const sittings = state.milestones.filter((m) => m.shown.includes(c.idea));
    const strength = Math.min(
      MAX_STRENGTH,
      sittings.filter((m) => !m.missed.includes(c.idea)).length,
    );
    const last = sittings.at(-1);
    const missedLast = !!last && last.missed.includes(c.idea);
    let lowestBox = 0;
    for (const card of log.cards.values())
      if (card.idea === c.idea)
        lowestBox = lowestBox === 0 ? card.box : Math.min(lowestBox, card.box);
    const lastSeenDay = last?.day ?? null;
    const idle = lastSeenDay
      ? daysBetween(lastSeenDay, today)
      : Math.round((Date.parse(today) - c.at) / 86_400_000);
    const weakness =
      1 +
      (lowestBox ? 4 - lowestBox : 0) +
      (missedLast ? 3 : 0) +
      Math.min(3, Math.max(0, Math.floor(idle / 7))) +
      (MAX_STRENGTH - strength);
    return {
      idea: c.idea,
      book: c.book,
      collectedAt: c.at,
      strength,
      practice: missedLast || due.has(c.idea),
      weakness,
    };
  });
}

/** The journey summary with gates applied, plus cards and milestones. */
export function journeySummary<
  S extends Pick<Station, "id" | "xp">,
  A extends Parameters<typeof summarize>[3][number],
>(
  state: ProgressState,
  catalog: Catalog,
  stations: S[],
  awards: A[],
  today: Day,
) {
  const base = summarize(state, catalog, stations, awards, today);
  const byXp = base.station;
  let station: StationPosition<S> | null = byXp;
  let waiting = false;
  if (byXp) {
    const index = gatedStationIndex(state, catalog, stations);
    const next = stations[index + 1] ?? null;
    waiting = index < byXp.index || (!!next && base.xp.total >= next.xp);
    station = {
      index,
      current: stations[index],
      next,
      toNext: next ? Math.max(0, next.xp - base.xp.total) : 0,
      along: next
        ? Math.min(
            100,
            Math.floor(
              ((base.xp.total - stations[index].xp) /
                (next.xp - stations[index].xp)) *
                100,
            ),
          )
        : 100,
    };
  }
  const collected = collectedCards(state, catalog);
  return {
    ...base,
    station,
    /** True when XP alone would move the reader on, but a review comes first. */
    waiting,
    cards: cardStandings(state, catalog, today),
    cardsTotal: allCards(catalog).filter((c) => c.questions.length > 0).length,
    collectedCount: collected.length,
    pending: pendingMilestones(state, catalog, stations),
    /** Milestone review ids passed at least once, in the order first passed. */
    passed: [
      ...new Set(state.milestones.filter(isPass).map((m) => m.milestone)),
    ],
    canReview: collected.length >= MIN_CARDS_FOR_REVIEW,
  };
}
export type JourneySummaryWithCards = ReturnType<typeof journeySummary>;
