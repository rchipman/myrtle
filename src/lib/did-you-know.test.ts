import { describe, expect, it } from "vitest";
import { Tags } from "./content/schema";
import { factScore, factsForIdea, passagesOverlap } from "./did-you-know";

const tags = (t: Partial<Tags>) => Tags.parse(t);
const fact = (id: string, t: Partial<Tags>, refs: string[] = []) => ({
  id,
  claim: {
    text: "x",
    certainty: "scripture" as const,
    refs,
    sources: [],
    positions: [],
  },
  tags: tags(t),
});

describe("passagesOverlap", () => {
  it("finds shared verses across ranges and chapters", () => {
    expect(passagesOverlap(["Mark 15:1-15"], ["Mark 15:1-47"])).toBe(true);
    expect(passagesOverlap(["Ruth 4:13-22"], ["Ruth 4:11-17"])).toBe(true);
    expect(passagesOverlap(["Gen 6:9-9:17"], ["Gen 8:1"])).toBe(true);
    expect(passagesOverlap(["Rom 16:22"], ["Rom 16:1-21"])).toBe(false);
    expect(passagesOverlap(["Mark 5:41"], ["Ruth 1:1"])).toBe(false);
  });

  it("ignores references that do not parse", () => {
    expect(passagesOverlap(["not a ref"], ["Mark 1:1"])).toBe(false);
  });
});

describe("factsForIdea", () => {
  const idea = {
    whereToRead: ["Mark 15:1-47"],
    tags: tags({
      passages: ["Mark 15:1-47"],
      people: ["jesus", "pontius-pilate"],
      places: ["golgotha"],
    }),
  };

  it("scores passages above shared tags", () => {
    expect(
      factScore(
        fact("p", { passages: ["Mark 15:1-15"], people: ["jesus"] }),
        idea,
      ),
    ).toBe(5);
    expect(factScore(fact("j", { people: ["jesus"] }), idea)).toBe(1);
  });

  it("needs more than one shared name", () => {
    const facts = [
      fact("only-jesus", { people: ["jesus"] }),
      fact("jesus-and-pilate", { people: ["jesus", "pontius-pilate"] }),
    ];
    expect(factsForIdea(facts, idea).map((f) => f.id)).toEqual([
      "jesus-and-pilate",
    ]);
  });

  it("orders best first, ties by id, and counts claim refs as passages", () => {
    const facts = [
      fact("b-tags", { people: ["jesus", "pontius-pilate"] }),
      fact("a-ref", { people: [] }, ["Mark 15:34"]),
      fact("c-both", { passages: ["Mark 15:1"], people: ["jesus"] }),
    ];
    expect(factsForIdea(facts, idea).map((f) => f.id)).toEqual([
      "c-both",
      "a-ref",
      "b-tags",
    ]);
    expect(factsForIdea(facts, idea, 1)).toHaveLength(1);
  });
});
