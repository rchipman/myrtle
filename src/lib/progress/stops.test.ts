import { describe, expect, it } from "vitest";
import { cardsToPass, stopCards, stopStates, walkedTo } from "./stops";

const stop = (id: string, n: number) => ({
  id,
  ideas: [`${id}-idea`],
  cards: Array.from({ length: n }, (_, i) => `${id}-quiz/q${i}`),
});
const right = (...keys: string[]) =>
  new Map(keys.map((k) => [k, { correct: true }]));

describe("path stops", () => {
  const stops = [stop("a", 8), stop("b", 7), stop("c", 9)];

  it("opens only the first stop for a new reader", () => {
    const r = stopStates(stops, new Map(), new Set());
    expect(r.stops.map((s) => s.open)).toEqual([true, false, false]);
    expect(r.current).toBe(0);
    expect(r.stops[0]).toMatchObject({ collected: 0, total: 8, toOpenNext: 7 });
  });

  it("opens the next stop at 80% of the cards, rounded up", () => {
    expect(cardsToPass(8)).toBe(7);
    expect(cardsToPass(7)).toBe(6);
    const six = right(...stops[0].cards.slice(0, 6));
    expect(stopStates(stops, six, new Set()).stops[1].open).toBe(false);
    const seven = right(...stops[0].cards.slice(0, 7));
    const r = stopStates(stops, seven, new Set());
    expect(r.stops[1].open).toBe(true);
    expect(r.current).toBe(0); // a is open and not mastered yet
  });

  it("masters a stop when every card is collected and moves on", () => {
    const all = right(...stops[0].cards);
    const r = stopStates(stops, all, new Set());
    expect(r.stops[0].mastered).toBe(true);
    expect(r.current).toBe(1);
  });

  it("a wrong latest answer is not a card", () => {
    const m = new Map([[stops[0].cards[0], { correct: false }]]);
    expect(stopStates(stops, m, new Set()).stops[0].collected).toBe(0);
  });

  it("never locks a stop the reader has already worked on", () => {
    const r = stopStates(stops, new Map(), new Set(["c-idea"]));
    expect(r.stops.map((s) => s.open)).toEqual([true, false, true]);
  });

  it("opens every stop for an Explorer, reached still in order", () => {
    const r = stopStates(stops, new Map(), new Set(), undefined, "explorer");
    expect(r.stops.map((s) => s.open)).toEqual([true, true, true]);
    expect(r.stops.map((s) => s.reached)).toEqual([true, false, false]);
    expect(r.stops.some((s) => s.mastered)).toBe(false);
    expect(r.current).toBe(0);
  });

  it("walks the road only as far as the stops reached in order", () => {
    // an Explorer reads at stop c, skipping b
    const r = stopStates(
      stops,
      new Map(),
      new Set(["c-idea"]),
      undefined,
      "explorer",
    );
    expect(r.stops.map((s) => s.reached)).toEqual([true, false, true]);
    expect(walkedTo(r.stops)).toBe(0);
    expect(walkedTo([{ reached: true }, { reached: true }])).toBe(1);
    expect(walkedTo([])).toBe(0);
  });

  it("keeps a Scholar's stops in order, stamped one by one", () => {
    const r = stopStates(
      stops,
      new Map(),
      new Set(),
      new Set(["a"]),
      "scholar",
    );
    expect(r.stops.map((s) => s.open)).toEqual([true, true, false]);
    expect(r.stops.map((s) => s.mastered)).toEqual([true, false, false]);
    expect(r.current).toBe(1);
  });

  it("points at the last stop when everything is mastered", () => {
    const all = right(...stops.flatMap((s) => s.cards));
    expect(stopStates(stops, all, new Set()).current).toBe(2);
  });

  it("lists every question of a stop's quizzes", () => {
    expect(
      stopCards([{ id: "x-quiz", questions: [{ id: "q1" }, { id: "q2" }] }]),
    ).toEqual(["x-quiz/q1", "x-quiz/q2"]);
  });
});

describe("side stops on the board", () => {
  it("are not stops: the road's 80% rule ignores them", () => {
    // the board passes only road stops to stopStates; a side stop's cards
    // answered do nothing to open the next stop
    const road = [stop("a", 5), stop("b", 5)];
    const side = stop("side", 5);
    const r = stopStates(road, right(...side.cards), new Set(side.ideas));
    expect(r.stops).toHaveLength(2);
    expect(r.stops[1].open).toBe(false);
    expect(r.current).toBe(0);
  });
});
