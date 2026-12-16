import { describe, expect, it } from "vitest";
import { markNames, namesOf, namesPlace, spokenOf } from "./names-core";

const FORMS: Record<string, string[]> = {
  isaac: ["Isaac"],
  "mount-moriah": ["Mount Moriah", "Moriah"],
  lord: ["LORD", "God"],
  jesus: ["Jesus"],
};
const formsOf = (id: string) => FORMS[id] ?? [];

describe("namesOf", () => {
  it("keeps capitalised names, longest first", () => {
    expect(
      namesOf({ name: "Satan", aliases: ["worthless", "Beelzebub", "Devil"] }),
    ).toEqual(["Beelzebub", "Satan", "Devil"]);
    expect(namesOf({ name: "a wife of Eliphaz", aliases: [] })).toEqual([]);
  });
});

describe("markNames", () => {
  it("marks each name once, at a whole word", () => {
    const seen = new Set<string>();
    expect(
      markNames(
        "Isaac's son went to Moriah, and Isaac followed.",
        ["isaac", "mount-moriah"],
        formsOf,
        seen,
      ),
    ).toEqual([
      { text: "Isaac", id: "isaac" },
      "'s son went to ",
      { text: "Moriah", id: "mount-moriah" },
      ", and Isaac followed.",
    ]);
    expect([...seen].sort()).toEqual(["isaac", "mount-moriah"]);
  });
  it("prefers the longer form", () => {
    expect(
      markNames("on Mount Moriah", ["mount-moriah"], formsOf, new Set()),
    ).toEqual(["on ", { text: "Mount Moriah", id: "mount-moriah" }]);
  });
  it("skips names already marked in the section, and the LORD", () => {
    expect(
      markNames(
        "The LORD spoke to Isaac.",
        ["lord", "isaac"],
        formsOf,
        new Set(["isaac"]),
      ),
    ).toEqual(["The LORD spoke to Isaac."]);
  });
  it("leaves names the text spells differently", () => {
    expect(markNames("Iesus wept.", ["jesus"], formsOf, new Set())).toEqual([
      "Iesus wept.",
    ]);
  });
  it("does not match inside a longer word", () => {
    expect(markNames("Isaacson", ["isaac"], formsOf, new Set())).toEqual([
      "Isaacson",
    ]);
  });
});

describe("spokenOf", () => {
  const forms: Record<string, string[]> = {
    hagar: ["Hagar"],
    sarah: ["Sarai"],
    ishmael: ["Ishmael"],
    egypt: ["Egypt"],
    pharisee: ["Pharisee"],
  };
  const of = (id: string) => forms[id] ?? [];
  const verses = [
    { v: 1, text: "She had an Egyptian maidservant named Hagar." },
    {
      v: 8,
      text: "“Hagar, servant of Sarai,” he said, “where have you come from?” “I am running away from my mistress Sarai,” she replied.",
    },
    { v: 11, text: "“You are with child, and you shall name him Ishmael," },
    { v: 12, text: "“He will be a wild donkey of a man.”" },
    { v: 15, text: "So Hagar bore Abram a son, Ishmael." },
    { v: 16, text: "The Pharisees and scribes grumbled." },
  ];
  const named = {
    "1": ["egypt", "hagar"],
    "8": ["hagar", "sarah"],
    "11": ["ishmael"],
    "15": ["hagar", "ishmael"],
    "16": ["pharisee"],
  };
  const got = spokenOf(verses, named, of, (id) => id === "egypt");
  it("finds names only spoken of, carrying quotes across verses", () => {
    expect([...(got.get("sarah") ?? [])]).toEqual([8]);
    expect([...(got.get("ishmael") ?? [])]).toEqual([11]);
  });
  it("keeps who is spoken to, and who is told of", () => {
    expect(got.has("hagar")).toBe(false);
  });
  it("counts a place written only as an adjective as spoken of, not a group", () => {
    expect([...(got.get("egypt") ?? [])]).toEqual([1]);
    expect(got.has("pharisee")).toBe(false);
  });
});

describe("spokenOf, peoples in the plural", () => {
  const of = (id: string) => ({ amorite: ["Amorite"] })[id] ?? [];
  it("finds them in speech", () => {
    const got = spokenOf(
      [{ v: 8, text: "“the home of the Amorites.”" }],
      { "8": ["amorite"] },
      of,
    );
    expect([...(got.get("amorite") ?? [])]).toEqual([8]);
  });
});

describe("spokenOf, a list in speech", () => {
  const of = (id: string) =>
    ({ amorite: ["Amorites"], hivite: ["Hivites"] })[id] ?? [];
  it("is not read as people spoken to", () => {
    const got = spokenOf(
      [{ v: 8, text: "“the Hittites, Amorites, Hivites, and Jebusites.”" }],
      { "8": ["amorite", "hivite"] },
      of,
    );
    expect([...got.keys()].sort()).toEqual(["amorite", "hivite"]);
  });
});

describe("spokenOf, those spoken to after 'you,'", () => {
  const forms = (id: string) =>
    ({ pharisee: ["Pharisee"], abraham: ["Abraham"] })[id] ?? [];
  it("keeps the Pharisees there when Jesus speaks to them", () => {
    const out = spokenOf(
      [
        {
          v: 13,
          text: "“But woe to you, scribes and Pharisees, you hypocrites! You shut the kingdom.”",
        },
      ],
      { "13": ["pharisee"] },
      forms,
    );
    expect(out.get("pharisee")).toBeUndefined();
  });
  it("still counts a name in a clause after 'you,' as spoken of", () => {
    const out = spokenOf(
      [
        {
          v: 58,
          text: "“Truly, truly, I tell you, before Abraham was born, I am!”",
        },
      ],
      { "58": ["abraham"] },
      forms,
    );
    expect(out.get("abraham")).toEqual(new Set([58]));
  });
});

describe("namesPlace", () => {
  const p = (text: string, id: string, form: string) =>
    namesPlace(text, id, [form]);
  it("drops a person's by-name", () => {
    expect(p("Is it lawful to flog a Roman citizen?", "rome", "Rome")).toBe(
      false,
    );
    expect(
      p("Among them were Mary Magdalene and Mary.", "magadan", "Magadan"),
    ).toBe(false);
    expect(
      p(
        "Jesus of Nazareth was a man accredited by God",
        "nazareth",
        "Nazareth",
      ),
    ).toBe(false);
    expect(
      p("Joseph of Arimathea asked for the body", "mizpah", "Arimathea"),
    ).toBe(false);
    expect(
      p("Now Simon of Cyrene, the father of Alexander", "cyrene", "Cyrene"),
    ).toBe(false);
  });
  it("reads a by-name in capitals", () => {
    expect(
      p(
        "It read: JESUS OF NAZARETH, THE KING OF THE JEWS.",
        "nazareth",
        "Nazareth",
      ),
    ).toBe(false);
  });
  it("keeps the place said on its own, and a people's name", () => {
    expect(p("When we came to Rome, Paul was allowed", "rome", "Rome")).toBe(
      true,
    );
    expect(
      p("Jesus of Nazareth went down to Nazareth", "nazareth", "Nazareth"),
    ).toBe(true);
    expect(p("The Egyptians worked them ruthlessly.", "egypt", "Egypt")).toBe(
      true,
    );
    expect(
      p("the field of Joshua of Beth-shemesh", "beth-shemesh", "Beth-shemesh"),
    ).toBe(true);
  });
});
