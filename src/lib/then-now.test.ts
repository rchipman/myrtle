import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ModernValue, ThenNow } from "./content/schema";
import {
  findDates,
  yearsAgo,
  chipParagraphs,
  chippedEntries,
  clockRange,
  clockTime,
  describeModern,
  entryCertainty,
  findTerms,
  isMention,
  rangeSentence,
  toSegments,
  type ChipEntry,
} from "./then-now";

/** The real entries in content/reference, so the tests track the content. */
const ENTRIES: ThenNow[] = readdirSync(join(process.cwd(), "content/reference"))
  .filter((f) => f.endsWith(".json"))
  .map((f) =>
    ThenNow.parse(
      JSON.parse(
        readFileSync(join(process.cwd(), "content/reference", f), "utf8"),
      ),
    ),
  );

/** "text" with each chip shown as [chip→entry]. */
function marked(text: string, entries: ChipEntry[] = ENTRIES) {
  return toSegments(text, findTerms(text, entries))
    .map((s) => (typeof s === "string" ? s : `[${s.text}→${s.entry}]`))
    .join("");
}

describe("findTerms", () => {
  it("marks a longer name that has its own entry, never a shorter one inside it", () => {
    const entry = (id: string, term: string) => ({
      ...ENTRIES[0],
      id,
      term,
      forms: [],
    });
    const all = [
      entry("@person-akiva", "Rabbi Akiva"),
      entry("@person-tarfon", "Tarfon"),
    ];
    expect(marked("So Rabbi Akiva sat by Rabbi Tarfon.", all)).toBe(
      "So [Rabbi Akiva→@person-akiva] sat by Rabbi Tarfon.",
    );
  });
  it("leaves the chronicle Seder Olam alone but marks a seder", () => {
    const seder = { ...ENTRIES[0], id: "seder", term: "Seder", forms: [] };
    expect(marked("Seder Olam dates it. At the Seder they ask.", [seder])).toBe(
      "Seder Olam dates it. At the [Seder→seder] they ask.",
    );
  });
  it("leaves the Yom Kippur War alone but marks the day", () => {
    const day = {
      ...ENTRIES[0],
      id: "day-of-atonement",
      term: "Day of Atonement",
      forms: ["Yom Kippur"],
    };
    expect(marked("The Yom Kippur War began on Yom Kippur.", [day])).toBe(
      "The Yom Kippur War began on [Yom Kippur→day-of-atonement].",
    );
  });
  it("leaves Martin Luther King alone but marks Martin Luther", () => {
    const luther = {
      ...ENTRIES[0],
      id: "@person-martin-luther",
      term: "Martin Luther",
      forms: ["Luther"],
    };
    // "King" is known here, as it is when a tagged name starts with it
    const king = { ...luther, id: "@person-x", term: "King Og", forms: [] };
    expect(
      marked("Martin Luther King Jr. was named for Martin Luther.", [
        luther,
        king,
      ]),
    ).toBe(
      "Martin Luther King Jr. was named for [Martin Luther→@person-martin-luther].",
    );
  });
  it("leaves the rabbinic work Avot de-Rabbi Natan alone but marks Avot", () => {
    const avot = { ...ENTRIES[0], id: "avot", term: "Avot", forms: [] };
    expect(marked("Avot de-Rabbi Natan expands Avot.", [avot])).toBe(
      "Avot de-Rabbi Natan expands [Avot→avot].",
    );
  });
  it("leaves a church's canons and money lent alone but marks the canon and Lent", () => {
    const canon = {
      ...ENTRIES[0],
      id: "canon",
      term: "canon",
      forms: ["canons"],
    };
    const lent = { ...ENTRIES[0], id: "lent", term: "Lent", forms: [] };
    expect(
      marked("The canons of the Holy Sepulchre read the canon.", [canon]),
    ).toBe("The canons of the Holy Sepulchre read the [canon→canon].");
    expect(marked("Lent them money before Lent.", [lent])).toBe(
      "Lent them money before [Lent→lent].",
    );
  });
  it("matches terms and forms on word boundaries", () => {
    expect(marked("Joseph is sold for twenty shekels of silver.")).toBe(
      "Joseph is sold for twenty [shekels→shekel] of silver.",
    );
    // `**` emphasis markers don't break a unit's count.
    expect(marked("sold for **twenty shekels** of silver.")).toBe(
      "sold for **twenty [shekels→shekel]** of silver.",
    );
    expect(marked("Then a scribe, an expert in the law, asks.")).toBe(
      "Then a [scribe→scribe], an expert in the law, asks.",
    );
    expect(marked("into the high priest's courtyard")).toBe(
      "into the [high priest→high-priest]'s courtyard",
    );
    expect(marked("The scribes’ question")).toBe(
      "The [scribes→scribe]’ question",
    );
  });

  it("is case-sensitive: Ephah the person is not an ephah of barley", () => {
    expect(marked("The sons of Midian were Ephah, Epher and Hanoch.")).toBe(
      "The sons of Midian were Ephah, Epher and Hanoch.",
    );
    expect(marked("She had about an ephah of barley.")).toBe(
      "She had about an [ephah→ephah] of barley.",
    );
  });

  it("does not chip 'span' as plain English", () => {
    for (const text of [
      "a short span of time",
      "his life span was long",
      "over a span of years",
      "the span of a generation",
      "the bridge has a wide span",
      "a span of three days",
    ])
      expect(marked(text)).toBe(text);
    expect(marked("Goliath was six cubits and a span in height.")).toBe(
      "Goliath was six [cubits→cubit] and a [span→span] in height.",
    );
    expect(marked("ten shekels of silver a year")).toBe(
      "ten [shekels→shekel] of silver a year",
    );
    expect(marked("a span long and a span wide")).toBe(
      "a [span→span] long and a [span→span] wide",
    );
  });

  it("does not chip 'talent' as plain English", () => {
    expect(marked("She had a talent for music.")).toBe(
      "She had a talent for music.",
    );
    expect(marked("His talent was obvious.")).toBe("His talent was obvious.");
    expect(marked("One servant got five talents.")).toBe(
      "One servant got five [talents→talent].",
    );
  });

  it("matches 'city gates' whole, and not inside longer words", () => {
    expect(marked("He is known at the city gates.")).toBe(
      "He is known at the [city gates→city-gate].",
    );
    expect(marked("the elders at the city gate")).toBe(
      "the elders at the [city gate→city-gate]",
    );
    expect(marked("past the city gatehouse and the city gateway")).toBe(
      "past the city gatehouse and the city gateway",
    );
    // the town gate in Ruth is a gate, but not the entry's term
    expect(marked("Boaz went to the town gate.")).toBe(
      "Boaz went to the town gate.",
    );
  });

  it("prefers the longest form where forms overlap", () => {
    expect(marked("in the fourth watch of the night")).toBe(
      "in the [fourth watch of the night→fourth-watch]",
    );
    expect(marked("two small copper coins")).toBe(
      "two [small copper coins→widows-copper-coins]",
    );
    expect(marked("levirate marriage in Deuteronomy")).toBe(
      "[levirate marriage→levirate-marriage] in Deuteronomy",
    );
  });

  it("does not match a word joined by a hyphen, or a capitalised form it does not list", () => {
    expect(marked("scholars call it levirate-like")).toBe(
      "scholars call it levirate-like",
    );
    expect(marked("“Levirate” comes from the Latin")).toBe(
      "“Levirate” comes from the Latin",
    );
    expect(marked("a kinsman-redeemer")).toBe(
      "a [kinsman-redeemer→kinsman-redeemer]",
    );
  });

  it("treats straight and curly apostrophes alike", () => {
    expect(marked("to marry his brother's widow")).toBe(
      "to [marry his brother's widow→levirate-marriage]",
    );
  });
});

describe("chipParagraphs", () => {
  it("chips each entry only at its first match across the idea", () => {
    const paras = chipParagraphs(
      [
        "Some scribes in the room think it is blasphemy.",
        "The scribes and the Pharisees object. The scribes leave.",
        "Later the Pharisees plot.",
      ],
      ENTRIES,
    );
    expect(chippedEntries(paras)).toEqual(["scribe", "pharisee"]);
    expect(paras[1]).toEqual([
      "The scribes and the ",
      { text: "Pharisees", entry: "pharisee" },
      " object. The scribes leave.",
    ]);
    expect(paras[2]).toEqual(["Later the Pharisees plot."]);
  });

  it("keeps the text unchanged", () => {
    const text = "Ruth asked to go and glean. Gleaning means picking up grain.";
    const [segs] = chipParagraphs([text], ENTRIES);
    expect(segs.map((s) => (typeof s === "string" ? s : s.text)).join("")).toBe(
      text,
    );
  });
});

describe("dates", () => {
  const dates = (t: string) => findDates(t).map((m) => t.slice(m.start, m.end));
  it("finds years and spans with their era, leaving 'about' outside", () => {
    expect(
      dates(
        "In AD 70 the temple fell; about 550–330 BC; around 20 or 19 BC; AD 65-70; AD 26 to 36.",
      ),
    ).toEqual([
      "AD 70",
      "550–330 BC",
      "20 or 19 BC",
      "AD 65-70",
      "AD 26 to 36",
    ]);
  });
  it("leaves numbers without an era, and words that contain AD or BC", () => {
    expect(dates("Forty days. ADAM, ABC 12, the 12 BCs, BAD 70")).toEqual([]);
  });
  it("counts years ago with no year 0", () => {
    expect(yearsAgo("AD 70", 2026)).toEqual({
      era: "AD",
      near: 1956,
      far: 1956,
    });
    expect(yearsAgo("1 BC", 2026)).toEqual({
      era: "BC",
      near: 2026,
      far: 2026,
    });
    expect(yearsAgo("~550–330 BC", 2026)).toEqual({
      era: "BC",
      near: 2355,
      far: 2575,
    });
  });
  it("marks a date once per idea, and never as a Then & Now entry", () => {
    const paras = chipParagraphs(["In AD 70, and again AD 70.", "AD 70."], []);
    expect(paras.flat().filter((s) => typeof s !== "string")).toEqual([
      { text: "AD 70", entry: "~AD 70" },
    ]);
    expect(chippedEntries(paras)).toEqual([]);
  });
});

describe("clock time", () => {
  it("reads hours after midnight as clock time", () => {
    expect(clockTime(9)).toBe("9 a.m.");
    expect(clockTime(12)).toBe("noon");
    expect(clockTime(15)).toBe("3 p.m.");
    expect(clockTime(4.5)).toBe("4:30 a.m.");
    expect(clockTime(0)).toBe("midnight");
    expect(clockTime(24)).toBe("midnight");
  });

  it("shares the a.m./p.m. in a range when it can", () => {
    expect(clockRange(8, 10)).toBe("8–10 a.m.");
    expect(clockRange(14, 16)).toBe("2–4 p.m.");
    expect(clockRange(11, 13)).toBe("11 a.m.–1 p.m.");
    expect(clockRange(3, 6)).toBe("3–6 a.m.");
  });
});

describe("describeModern", () => {
  const m = (v: unknown) => describeModern(ModernValue.parse(v));

  it("gives length, weight and volume in metric with US units alongside", () => {
    expect(
      m({ quantity: "length", min: 0.44, max: 0.525, assumed: 0.45 }),
    ).toEqual({ assumed: "45 cm (18 in)", range: "44–52.5 cm (17–21 in)" });
    expect(
      m({ quantity: "weight", min: 30.3, max: 60.6, assumed: 33.9 }),
    ).toEqual({
      assumed: "33.9 kg (75 lb)",
      range: "30.3–60.6 kg (67–130 lb)",
    });
    expect(
      m({ quantity: "weight", min: 0.0084, max: 0.0168, assumed: 0.0113 }),
    ).toEqual({
      assumed: "11.3 g (0.4 oz)",
      range: "8.4–16.8 g (0.3–0.59 oz)",
    });
    expect(m({ quantity: "volume", min: 22, max: 36.4, assumed: 22 })).toEqual({
      assumed: "22 L (5.8 US gal)",
      range: "22–36.4 L (5.8–9.6 US gal)",
    });
  });

  it("gives money in days' wages, never metal price", () => {
    expect(m({ quantity: "wage-days", min: 1, max: 1, assumed: 1 })).toEqual({
      assumed: "1 day's wage",
      range: undefined,
    });
    expect(
      m({ quantity: "wage-days", min: 0.01, max: 0.02, assumed: 0.0167 }),
    ).toEqual({
      assumed: "1/60 of a day's wage",
      range: "1/100 to 1/50 of a day's wage",
    });
    expect(
      m({ quantity: "wage-days", min: 200, max: 200, assumed: 200 }).assumed,
    ).toBe("200 days' wages");
  });

  it("gives hours as clock time", () => {
    expect(m({ quantity: "hours", min: 8, max: 10, assumed: 9 })).toEqual({
      assumed: "9 a.m.",
      range: "8–10 a.m.",
    });
    expect(m({ quantity: "hours", min: 3, max: 6, assumed: 4.5 })).toEqual({
      assumed: "4:30 a.m.",
      range: "3–6 a.m.",
    });
  });

  it("ends the range sentence with one full stop", () => {
    expect(rangeSentence("8–10 a.m.")).toBe("Estimates range from 8–10 a.m.");
    expect(rangeSentence("44–52.5 cm (17–21 in)")).toBe(
      "Estimates range from 44–52.5 cm (17–21 in).",
    );
  });

  it("formats every real entry without throwing", () => {
    for (const e of ENTRIES)
      if (e.modern) expect(describeModern(e.modern).assumed).toBeTruthy();
  });
});

describe("entryCertainty", () => {
  it("uses the first claim that is not a scripture claim", () => {
    const ephah = ENTRIES.find((e) => e.id === "ephah")!;
    expect(entryCertainty(ephah)).toBe("debated");
    const cubit = ENTRIES.find((e) => e.id === "cubit")!;
    expect(entryCertainty(cubit)).toBe("consensus");
  });
});

describe("mentions", () => {
  const mentions = [
    { key: "person-abraham", forms: ["Abraham", "Abram"] },
    { key: "theme-covenant", forms: ["Covenant", "covenant"] },
  ];

  it("marks each name once, at its first form, across paragraphs", () => {
    const paras = chipParagraphs(
      ["God calls Abram out of Ur.", "Abraham trusts the covenant."],
      [],
      mentions,
    );
    expect(paras[0]).toEqual([
      "God calls ",
      { text: "Abram", entry: "@person-abraham" },
      " out of Ur.",
    ]);
    expect(paras[1]).toEqual([
      "Abraham trusts the ",
      { text: "covenant", entry: "@theme-covenant" },
      ".",
    ]);
  });

  it("does not mark a name inside another word", () => {
    const [p] = chipParagraphs(["Abrahamic faith"], [], mentions);
    expect(p).toEqual(["Abrahamic faith"]);
  });

  it("keeps mentions out of the Then & Now list", () => {
    const paras = chipParagraphs(["Abram"], [], mentions);
    expect(
      paras[0].some((s) => typeof s !== "string" && isMention(s.entry)),
    ).toBe(true);
    expect(chippedEntries(paras)).toEqual([]);
  });
});
