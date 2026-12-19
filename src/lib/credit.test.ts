import { describe, expect, it } from "vitest";
import { creditLine, creditParts, licenceUrl } from "./credit";

describe("credit lines", () => {
  it("says cropped on a CC credit that doesn't", () => {
    expect(creditLine("Photo: Zde, CC BY-SA 4.0")).toBe(
      "Photo: Zde, CC BY-SA 4.0, cropped",
    );
    expect(creditLine("CC BY 2.0, momo, via Wikimedia Commons")).toBe(
      "CC BY 2.0, momo, via Wikimedia Commons, cropped",
    );
  });

  it("leaves public domain and already-marked credits alone", () => {
    expect(creditLine("Public domain, via Wikimedia Commons")).toBe(
      "Public domain, via Wikimedia Commons",
    );
    const marked = "Photo: Sailko, CC BY 3.0, via Wikimedia Commons, cropped";
    expect(creditLine(marked)).toBe(marked);
  });

  it("links the licence deed, ported ones too", () => {
    expect(licenceUrl("CC BY 2.5")).toBe(
      "https://creativecommons.org/licenses/by/2.5/",
    );
    expect(licenceUrl("CC BY-SA 3.0 AT")).toBe(
      "https://creativecommons.org/licenses/by-sa/3.0/at/",
    );
    expect(licenceUrl("public domain")).toBeUndefined();
  });

  it("splits a credit around its licence", () => {
    expect(creditParts("Photo: Lassi, CC BY-SA 4.0")).toEqual({
      before: "Photo: Lassi, ",
      licence: "CC BY-SA 4.0",
      url: "https://creativecommons.org/licenses/by-sa/4.0/",
      after: ", cropped",
    });
  });
});
