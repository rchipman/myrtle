import { describe, expect, it } from "vitest";
import {
  cardMomentKey,
  countWord,
  heldDeck,
  milestoneReason,
  nextMoment,
  openedBy,
  type MomentData,
} from "./moments";

const station = (id: string, order: number, place: string) => ({
  id,
  order,
  place,
  headline: `Arrive at ${place}`,
  traveler: "Wanderer",
});
const data: MomentData = {
  stations: [
    station("eden", 1, "Eden"),
    station("ur", 2, "Ur"),
    station("haran", 3, "Haran"),
  ],
  awards: [{ id: "seven-days", title: "Seven days", summary: "A week." }],
  catalog: { books: [{ id: "ruth", title: "Ruth" }] },
  cardTitles: { a: "The first card", b: "The kinsman-redeemer" },
};
const at = (index: number) => ({ index });

describe("heldDeck", () => {
  const held = [{ idea: "a" }];
  it("is the deck's idea when its card is held, so toasts wait", () => {
    expect(heldDeck("/read/ruth/open/a", held)).toBe("a");
  });
  it("is nothing elsewhere, or for a card not held", () => {
    expect(heldDeck("/read/ruth/a", held)).toBeUndefined();
    expect(heldDeck("/journey", held)).toBeUndefined();
    expect(heldDeck("/read/ruth/open/b", held)).toBeUndefined();
  });
});

describe("milestoneReason", () => {
  it("says why the review opened", () => {
    expect(milestoneReason({ kind: "station", of: "ur" }, data)).toBe(
      "You've reached Ur",
    );
    expect(milestoneReason({ kind: "cards", of: "10" }, data)).toBe(
      "Ten cards collected",
    );
    expect(milestoneReason({ kind: "cards", of: "30" }, data)).toBe(
      "Thirty cards collected",
    );
    expect(milestoneReason({ kind: "book", of: "ruth" }, data)).toBe(
      "Every card in Ruth",
    );
  });
  it("writes round tens as words", () => {
    expect(countWord(20)).toBe("Twenty");
    expect(countWord(100)).toBe("100");
    expect(countWord(12)).toBe("12");
  });
});

describe("openedBy", () => {
  it("names the station after the reviewed one once the reader is past it", () => {
    expect(openedBy("station:ur", 2, data.stations)?.place).toBe("Haran");
    expect(openedBy("station:ur", 1, data.stations)).toBeNull();
    expect(openedBy("cards:10", 2, data.stations)).toBeNull();
  });
});

describe("nextMoment", () => {
  const none = { station: at(0), earned: [] };

  it("is quiet when everything is seen", () => {
    expect(nextMoment(none, {}, data)).toBeNull();
    expect(
      nextMoment(
        { ...none, cards: [{ idea: "a" }], passed: ["cards:10"] },
        { "card:a": 1, "milestone:cards:10": 1, "note:saving": 1 },
        data,
      ),
    ).toBeNull();
  });

  it("shows no card toast once the card's own celebration marked it seen", () => {
    const first = { ...none, cards: [{ idea: "a" }] };
    expect(nextMoment(first, {}, data)!.keys).toEqual([cardMomentKey("a")]);
    const m = nextMoment(first, { [cardMomentKey("a")]: 1 }, data);
    expect(m?.keys).not.toContain(cardMomentKey("a"));
  });

  it("explains saving once, after the first card is celebrated", () => {
    const first = { ...none, cards: [{ idea: "a" }] };
    expect(nextMoment(first, {}, data)!.keys).toEqual(["card:a"]);
    const m = nextMoment(first, { "card:a": 1 }, data)!;
    expect(m.keys).toEqual(["note:saving"]);
    expect(m.title).toBe("Saved in this browser");
    expect(m.href).toBe("/journey/settings");
    expect(
      nextMoment(first, { "card:a": 1, "note:saving": 1 }, data),
    ).toBeNull();
  });

  it("explains saving after the first Path step, and says so when storage is blocked", () => {
    const step = {
      ...none,
      facts: { paths: new Map([["p", { done: 1 }]]) },
    };
    expect(nextMoment(step, {}, data)!.keys).toEqual(["note:saving"]);
    expect(nextMoment(step, {}, data, { saved: false })!.title).toBe(
      "Not saved after you leave",
    );
    const none0 = { ...none, facts: { paths: new Map([["p", { done: 0 }]]) } };
    expect(nextMoment(none0, {}, data)).toBeNull();
  });

  it("names one new card", () => {
    const m = nextMoment({ ...none, cards: [{ idea: "b" }] }, {}, data)!;
    expect(m.keys).toEqual(["card:b"]);
    expect(`${m.overline}: ${m.title}`).toBe(
      "Card collected: The kinsman-redeemer",
    );
    expect(m.href).toBe("/journey/cards");
  });

  it("gathers several new cards into one note, never a burst", () => {
    const m = nextMoment(
      { ...none, cards: [{ idea: "a" }, { idea: "b" }] },
      {},
      data,
    )!;
    expect(m.keys).toEqual(["card:a", "card:b"]);
    expect(m.title).toBe("2 new cards");
    expect(m.text).toContain("The kinsman-redeemer");
  });

  it("celebrates a passed review and the road it opened, first", () => {
    const m = nextMoment(
      {
        station: at(2),
        earned: [],
        cards: [{ idea: "a" }],
        passed: ["station:ur"],
      },
      { "station:ur": 1 },
      data,
    )!;
    expect(m.keys).toEqual(["milestone:station:ur"]);
    expect(`${m.overline}. ${m.title}.`).toBe(
      "Review complete. The road to Haran is open.",
    );
  });

  it("then the station, then cards, then the note on saving, then awards", () => {
    const summary = {
      station: at(1),
      earned: [{ id: "seven-days" }],
      cards: [{ idea: "a" }],
    };
    expect(nextMoment(summary, {}, data)!.keys).toEqual(["station:ur"]);
    expect(nextMoment(summary, { "station:ur": 1 }, data)!.keys).toEqual([
      "card:a",
    ]);
    expect(
      nextMoment(summary, { "station:ur": 1, "card:a": 1 }, data)!.keys,
    ).toEqual(["note:saving"]);
    expect(
      nextMoment(
        summary,
        { "station:ur": 1, "card:a": 1, "note:saving": 1 },
        data,
      )!.keys,
    ).toEqual(["award:seven-days"]);
  });

  it("asks Explorer or Scholar and a name once, after the first award is seen", () => {
    const summary = { ...none, earned: [{ id: "seven-days" }] };
    expect(nextMoment(summary, {}, data)!.keys).toEqual(["award:seven-days"]);
    const ask = nextMoment(summary, { "award:seven-days": 1 }, data)!;
    expect(ask.keys).toEqual(["note:mode-and-name"]);
    expect(ask.choice).toBe(true);
    expect(
      nextMoment(
        summary,
        { "award:seven-days": 1, "note:mode-and-name": 1 },
        data,
      ),
    ).toBeNull();
  });

  it("greets the reader by name on awards, and only there", () => {
    const summary = { ...none, earned: [{ id: "seven-days" }] };
    expect(nextMoment(summary, {}, data, { name: "Rob" })!.greeting).toBe(
      "Well done, Rob.",
    );
    expect(nextMoment(summary, {}, data)!.greeting).toBeUndefined();
    const card = nextMoment({ ...none, cards: [{ idea: "a" }] }, {}, data, {
      name: "Rob",
    })!;
    expect(card.greeting).toBeUndefined();
  });

  it("holds a deep dive's award until its weaving has come off the loom", () => {
    const summary = { ...none, earned: [{ id: "friend-of-god" }] };
    const dive = (sittings?: Array<{ id: string; questions: string[] }>) => ({
      ...data,
      awards: [
        ...data.awards,
        {
          id: "friend-of-god",
          title: "Friend of God",
          summary: "Every question right.",
          rule: { type: "deep-dive-complete", dive: "abraham" } as const,
        },
      ],
      catalog: { ...data.catalog, dives: [{ id: "abraham", sittings }] },
    });
    const woven = dive([{ id: "the-story", questions: ["a"] }]);
    expect(nextMoment(summary, {}, woven)).toBeNull();
    // another award isn't held up behind it
    expect(
      nextMoment(
        { ...none, earned: [{ id: "friend-of-god" }, { id: "seven-days" }] },
        {},
        woven,
      )!.keys,
    ).toEqual(["award:seven-days"]);
    // its last answer put right on a later day still gets its toast
    expect(nextMoment(summary, { "weaving:abraham": 1 }, woven)!.keys).toEqual([
      "award:friend-of-god",
    ]);
    // a dive without sittings has no weaving to wait for
    expect(nextMoment(summary, {}, dive())!.keys).toEqual([
      "award:friend-of-god",
    ]);
  });

  it("never says fail or wrong", () => {
    const m = nextMoment({ ...none, passed: ["book:ruth"] }, {}, data)!;
    expect(`${m.overline} ${m.title} ${m.text}`).not.toMatch(/fail|wrong/i);
    expect(m.title).toBe("Ruth");
  });
});
