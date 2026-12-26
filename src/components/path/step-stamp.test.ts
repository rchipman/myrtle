import { describe, expect, it } from "vitest";
import { placeName, stampName } from "./step-stamp";

describe("a stop's stamp card names its stamp truly (step-stamp-label)", () => {
  it("calls the first unstamped stop's stamp the next", () => {
    expect(stampName(false, "moriah", "moriah")).toBe("Next stamp");
  });
  it("says this stop's stamp for a later stop opened first", () => {
    expect(stampName(false, "moriah", "babel")).toBe("This stop's stamp");
  });
  it("says Stamped once it is got", () => {
    expect(stampName(true, "moriah", "babel")).toBe("Stamped");
  });
});

describe("placeName", () => {
  it("keeps the letter after an apostrophe small", () => {
    expect(placeName("THE FATHER'S HOUSE")).toBe("The Father's House");
    expect(placeName("SINAI")).toBe("Sinai");
  });
});
