import { describe, expect, it } from "vitest";
import { onlyService, orList, shownServices } from "./service";

describe("onlyService", () => {
  it("names the one service an account signs in with", () => {
    expect(onlyService({ provider: "apple", providers: ["apple"] })).toBe(
      "apple",
    );
    expect(onlyService({ provider: "google" })).toBe("google");
  });

  it("names none when Google and Apple are linked, whichever came first", () => {
    expect(
      onlyService({ provider: "google", providers: ["google", "apple"] }),
    ).toBeUndefined();
  });

  it("names none with nothing to go on", () => {
    expect(onlyService({})).toBeUndefined();
  });
});

describe("shownServices", () => {
  it("shows Google alone while Apple's provider is off", () => {
    expect(shownServices()).toEqual(["google"]);
  });

  it("puts Google before Apple", () => {
    expect(shownServices({ google: true, apple: true })).toEqual([
      "google",
      "apple",
    ]);
  });

  it("hides each by itself", () => {
    expect(shownServices({ google: false, apple: true })).toEqual(["apple"]);
    expect(shownServices({ google: true, apple: false })).toEqual(["google"]);
    expect(shownServices({ google: false, apple: false })).toEqual([]);
  });
});

describe("orList", () => {
  it("reads as a sentence at any length", () => {
    expect(orList([])).toBe("");
    expect(orList(["Google"])).toBe("Google");
    expect(orList(["Google", "Apple"])).toBe("Google or Apple");
    expect(orList(["an email link", "Google", "Apple"])).toBe(
      "an email link, Google or Apple",
    );
  });
});
