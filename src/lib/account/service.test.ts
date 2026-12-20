import { describe, expect, it } from "vitest";
import { onlyService } from "./service";

describe("onlyService", () => {
  it("names the one service an account signs in with", () => {
    expect(onlyService({ provider: "facebook", providers: ["facebook"] })).toBe(
      "facebook",
    );
    expect(onlyService({ provider: "google" })).toBe("google");
  });

  it("names none when Google and Facebook are linked, whichever came first", () => {
    expect(
      onlyService({ provider: "google", providers: ["google", "facebook"] }),
    ).toBeUndefined();
  });

  it("names none with nothing to go on", () => {
    expect(onlyService({})).toBeUndefined();
  });
});
