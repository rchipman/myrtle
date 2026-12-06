import { describe, expect, it } from "vitest";
import {
  byVerse,
  confidenceFor,
  displayName,
  parseRefs,
  parseTipnr,
  tipnrKey,
  verseExists,
} from "./import-names";

describe("tipnrKey", () => {
  it("keeps the unique name and first verse", () => {
    expect(tipnrKey("Abraham@Gen.11.26-1Pe=H0085")).toBe("Abraham@Gen.11.26");
    expect(tipnrKey("Abram|Abraham@Gen.11.26-1Pe")).toBe("Abraham@Gen.11.26");
    expect(tipnrKey("Esau@Gen.25.25-Heb")).toBe("Esau@Gen.25.25");
  });
});

describe("parseRefs", () => {
  it("maps STEP books to OSIS and drops letter suffixes", () => {
    expect(parseRefs("Exo.7.10a; Exo.7.10b; Jhn.3.16")).toEqual([
      "Exod.7.10",
      "Exod.7.10",
      "John.3.16",
    ]);
  });
  it("reads verse-only continuations", () => {
    expect(parseRefs("Num.13.8,16")).toEqual(["Num.13.8", "Num.13.16"]);
  });
  it("counts a psalm title in verse 1", () => {
    expect(parseRefs("Psa.51.0")).toEqual(["Ps.51.1"]);
  });
  it("drops unknown books and their continuations", () => {
    expect(parseRefs("LXX.1.1,2; Gen.1.1")).toEqual(["Gen.1.1"]);
  });
});

describe("verses", () => {
  it("checks the BSB's versification", () => {
    expect(verseExists("Gen.50.26")).toBe(true);
    expect(verseExists("Gen.50.27")).toBe(false);
    expect(verseExists("Ps.0.1")).toBe(false);
  });
  it("sorts in Bible order", () => {
    expect(
      ["Matt.1.1", "Gen.2.1", "Gen.1.10", "Gen.1.2"].sort(byVerse),
    ).toEqual(["Gen.1.2", "Gen.1.10", "Gen.2.1", "Matt.1.1"]);
  });
});

describe("displayName", () => {
  it("writes place suffixes as English", () => {
    expect(displayName("Moriah_Mount@Gen.22.2")).toBe("Mount Moriah");
    expect(displayName("Olives_Mount@Zec.14.4")).toBe("Mount of Olives");
    expect(displayName("Sinai_Wilderness@Exo.19.1")).toBe(
      "Wilderness of Sinai",
    );
    expect(displayName("Red_Sea@Exo.10.19")).toBe("Red Sea");
    expect(displayName("Galilee_Sea@Mat.4.18")).toBe("Sea of Galilee");
    expect(displayName("Kidron_Brook@2Sa.15.23")).toBe("Kidron Brook");
    expect(displayName("John_the_Baptist@Mat.3.1")).toBe("John the Baptist");
  });
});

describe("confidenceFor", () => {
  it("maps OpenBible's score out of 1000", () => {
    expect(confidenceFor(1000)).toBe("certain");
    expect(confidenceFor(842)).toBe("likely");
    expect(confidenceFor(426)).toBe("uncertain");
    expect(confidenceFor(0)).toBe("unknown");
  });
});

describe("parseTipnr", () => {
  it("reads records and skips excluded ones", () => {
    const text = [
      "$========== PERSON(s)",
      "Abraham@Gen.11.26-1Pe=H0085\tFather of Isaac",
      "– Named\tAbraham@Gen.11.26\tH0085«H0085=אַבְרָהָם\tAbraham\tGen.17.5; Gen.17.9",
      "– Total\t\t\t\tGen.17.5",
      "@Brief=Father of the faithful",
      "$========== EXCLUDED OTHER",
      "Nobody@Gen.1.1=H0000\tSkip me",
    ].join("\n");
    const raws = parseTipnr(text);
    expect(raws).toHaveLength(1);
    expect(raws[0].key).toBe("Abraham@Gen.11.26");
    expect(raws[0].subs).toHaveLength(1);
    expect(raws[0].brief).toBe("Father of the faithful");
  });
});
