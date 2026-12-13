import { describe, expect, it } from "vitest";
import { EMPTY_PROGRESS, type ProgressState } from "@/lib/progress/model";
import { bookWon, deckWon, passportWon } from "./won";

const AT = Date.UTC(2026, 11, 13);
const explorer: ProgressState = EMPTY_PROGRESS;
const scholar: ProgressState = {
  ...EMPTY_PROGRESS,
  mode: { mode: "scholar", at: AT },
};
const stamped = [{ rule: { type: "bible-book", book: "ruth" } }] as Parameters<
  typeof bookWon
>[1];

describe("a book's mark", () => {
  it("is nothing until the book's stamp is earned", () => {
    expect(bookWon(scholar, [], "ruth", { tier: "gold" })).toBeUndefined();
    expect(bookWon(explorer, stamped, "jonah")).toBeUndefined();
  });
  it("is the stamp for an Explorer, whatever the test says", () => {
    expect(bookWon(explorer, stamped, "ruth")).toBe("stamp");
    expect(bookWon(explorer, stamped, "ruth", { tier: "gold" })).toBe("stamp");
  });
  it("is the stamp for a Scholar who has not passed the test", () => {
    expect(bookWon(scholar, stamped, "ruth")).toBe("stamp");
    expect(bookWon(scholar, stamped, "ruth", null)).toBe("stamp");
    expect(bookWon(scholar, stamped, "ruth", { tier: null })).toBe("stamp");
  });
  it.each(["bronze", "silver", "gold"] as const)(
    "is the %s seal for a Scholar who passed at that tier",
    (tier) => {
      expect(bookWon(scholar, stamped, "ruth", { tier })).toBe(tier);
    },
  );
});

describe("a deck's mark", () => {
  it("is gold when every card is answered", () => {
    expect(deckWon(10, 10)).toBe("gold");
  });
  it("is the open diamond while any card is an Explorer card", () => {
    expect(deckWon(10, 10, 1)).toBe("stamp");
    expect(deckWon(10, 10, 10)).toBe("stamp");
  });
  it("is nothing until every card is in", () => {
    expect(deckWon(9, 10)).toBeUndefined();
    expect(deckWon(9, 10, 3)).toBeUndefined();
    expect(deckWon(0, 0)).toBeUndefined();
  });
});

describe("a passport's mark", () => {
  it("is the stamp once every step is stamped", () => {
    expect(passportWon(true)).toBe("stamp");
  });
  it("is nothing before then", () => {
    expect(passportWon(false)).toBeUndefined();
  });
});
