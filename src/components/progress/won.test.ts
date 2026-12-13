import { describe, expect, it } from "vitest";
import { deckWon } from "./won";

describe("a deck's mark", () => {
  it("is gold when every card is answered", () => {
    expect(deckWon(10, 10)).toBe("gold");
  });
  it("is the open diamond while any card is an Explorer card", () => {
    expect(deckWon(10, 10, 1)).toBe("stamp");
  });
  it("is nothing until every card is in", () => {
    expect(deckWon(9, 10)).toBeUndefined();
    expect(deckWon(0, 0)).toBeUndefined();
  });
});
