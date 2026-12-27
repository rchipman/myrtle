import { describe, expect, it } from "vitest";
import { misread, pronounced, spoken } from "./spoken.mjs";

describe("spoken: page text for the narrator's ear", () => {
  it("says a Mishnah reference by chapter and mishnah, not verse", () => {
    expect(spoken("Mishnah, Pirkei Avot 1:1.")).toBe(
      "Mishnah, Pirkei Avot, chapter 1, mishnah 1.",
    );
  });
  it("says a Josephus reference by book and section", () => {
    expect(spoken("believed divine (Against Apion 1.8).")).toBe(
      "believed divine (Against Apion, book 1, section 8).",
    );
  });
  it("says a stressed NOT and TEKEL as words, and leaves a closing pronoun", () => {
    expect(pronounced(spoken("does love NOT do? TEKEL, not Not"))).toBe(
      "does love not do? TEK-el, not Not",
    );
    expect(
      misread(spoken("does NOT. Until I, Deborah. Because I, the LORD")),
    ).toEqual([]);
  });
  it("pauses at a verse line break set as a slash", () => {
    expect(spoken("slew his son, / And half the seed")).toBe(
      "slew his son, And half the seed",
    );
    expect(spoken("one by one / and")).toBe("one by one, and");
  });
  it("says a papyrus's numeral as a number, a king's as an ordinal", () => {
    expect(
      spoken(
        "One papyrus from the reign of Seti II, known as Anastasi V, holds",
      ),
    ).toBe(
      "One papyrus from the reign of Seti the Second, known as Anastasi Five, holds",
    );
  });
  it("drops markdown and bracketed references", () => {
    expect(spoken("**Grace** came (John 1:17) to *us*.")).toBe(
      "Grace came to us.",
    );
  });
  it("says a king's numeral as a word", () => {
    expect(spoken("Sargon II claimed Samaria")).toBe(
      "Sargon the Second claimed Samaria",
    );
    expect(spoken("Antiochus IV banned it")).toBe(
      "Antiochus the Fourth banned it",
    );
    expect(spoken("Xerxes I, who ruled Persia")).toBe(
      "Xerxes the First, who ruled Persia",
    );
    expect(spoken("Shalmaneser V, who")).toBe("Shalmaneser the Fifth, who");
  });
  it("leaves the word I alone", () => {
    for (const t of ["When I was young", "Then I went", "Then I, the LORD"])
      expect(spoken(t)).toBe(t);
  });
  it("says a numbered book and a bare chapter and verse", () => {
    expect(spoken("In 2 Kings 17:6 and Amos 5:24-27.")).toBe(
      "In Second Kings chapter 17, verse 6 and Amos chapter 5, verses 24 to 27.",
    );
  });
  it("says both numbers of a pair of numbered books", () => {
    expect(spoken("Romans, 1 and 2 Corinthians, Galatians")).toBe(
      "Romans, First and Second Corinthians, Galatians",
    );
    expect(spoken("Sirach and 1 and 2 Maccabees")).toBe(
      "Sirach and First and Second Maccabees",
    );
  });
  it("says a book written short in full, only before a reference", () => {
    expect(spoken("added after Dan 3:23; the tribe of Dan")).toBe(
      "added after Daniel chapter 3, verse 23; the tribe of Dan",
    );
    expect(spoken("1 Cor. 13:4 and Ps 23:1")).toBe(
      "First Corinthians chapter 13, verse 4 and Psalm 23, verse 1",
    );
  });
  it("says a range across chapters", () => {
    expect(spoken("John 7:53-8:11")).toBe(
      "John chapter 7, verse 53 to chapter 8, verse 11",
    );
  });
  it("says a psalm by its number, Agrippa I and St with no stop", () => {
    expect(spoken("as Psalm 76:2 calls it")).toBe(
      "as Psalm 76, verse 2 calls it",
    );
    expect(spoken("Psalm 2:7-9")).toBe("Psalm 2, verses 7 to 9");
    expect(spoken("Herod Agrippa I, a grandson of Herod")).toBe(
      "Herod Agrippa the First, a grandson of Herod",
    );
    expect(spoken("St Peter in Gallicantu")).toBe("Saint Peter in Gallicantu");
  });
  it("says a short distance in words", () => {
    expect(spoken("about 21 km (13 mi) long, 705 ft below, 215 m high")).toBe(
      "about 21 kilometres (13 miles) long, 705 feet below, 215 metres high",
    );
    expect(spoken("in 2 more")).toBe("in 2 more");
    expect(spoken("1 km, 1 ft, 21 km, 1,200 m and 2.5 mi")).toBe(
      "1 kilometre, 1 foot, 21 kilometres, 1,200 metres and 2.5 miles",
    );
  });
  it("expands Jr. and St.", () => {
    expect(spoken("Martin Luther King Jr. and St. Paul")).toBe(
      "Martin Luther King Junior and Saint Paul",
    );
  });
  it("lists what it can't fix", () => {
    expect(misread(spoken("Mt. Sinai, e.g. at dawn"))).toEqual(["Mt.", "e.g."]);
  });
  it("names a king's numeral it left, not the pronoun (narration-pipeline-checks)", () => {
    expect(misread(spoken("Pepi I. ruled, then Louis XIV"))).toEqual([
      "Pepi I",
      "Louis XIV",
    ]);
    // a ruler named in REGNAL's list is said anywhere (go-further-narrated)
    expect(spoken("under Artaxerxes I. Shalmaneser V took; Benedict XVI")).toBe(
      "under Artaxerxes the First. Shalmaneser the Fifth took; Benedict the Sixteenth",
    );
    // made words, or the pronoun
    expect(
      misread(spoken("Sargon II came. Then I, Daniel, saw. Here I am")),
    ).toEqual([]);
  });
  it("names capitals that aren't words, and symbols", () => {
    // (QZRN: an initialism pronounce.json has no way to say)
    expect(misread("the seal reads QZRN, rich & poor, 50% of them")).toEqual([
      "QZRN",
      "&",
      "%",
    ]);
    // the divine name, the eras, a sign set in capitals, a respelled seal
    expect(misread("the LORD in 586 BC: THE KING OF THE JEWS")).toEqual([]);
    expect(misread("the seal reads YZBL")).toEqual([]);
  });
});

describe("pronounced: one way to say a name", () => {
  it("swaps a name that comes out two ways for its respelling, keeping its form", () => {
    expect(pronounced("They settled in the land of Shinar.")).toBe(
      "They settled in the land of SHY-nar.",
    );
    expect(pronounced("Babel’s tower")).toBe("BAY-bul’s tower");
  });
  it("leaves other words and names as they are", () => {
    expect(pronounced("Aaron and Bethel, a Babelfish")).toBe(
      "Aaron and Bethel, a Babelfish",
    );
  });
  it("says an initialism its decided way, and only in capitals (go-further-initialisms-said)", () => {
    expect(pronounced("in the BSB and the KJV, the NET Bible's notes")).toBe(
      "in the Berean-Standard-Bible and the King-James-Version, the Nett Bible's notes",
    );
    expect(pronounced("four letters (YHWH), names ALWT and WLT")).toBe(
      "four letters (YAH-weh), names AL-wat and WAH-lat",
    );
    expect(pronounced("a fishing net, the Net")).toBe("a fishing net, the Net");
    expect(misread("the BSB and the NET Bible")).toEqual([]);
  });
});
