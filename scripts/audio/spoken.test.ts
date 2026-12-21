import { describe, expect, it } from "vitest";
import { misread, spoken } from "./spoken.mjs";

describe("spoken: page text for the narrator's ear", () => {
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
  it("says a range across chapters", () => {
    expect(spoken("John 7:53-8:11")).toBe(
      "John chapter 7, verse 53 to chapter 8, verse 11",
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
});
