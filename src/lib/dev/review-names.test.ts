import { describe, expect, it } from "vitest";
import { REVIEW_PRESETS } from "./review-presets";
import { pageName, presetTitle } from "./review-names";

describe("review presets in words", () => {
  it("titles a preset in sentence case, proper names kept", () => {
    expect(presetTitle({ name: "torah-seals" })).toBe("Torah seals");
    expect(presetTitle({ name: "mid-genesis" })).toBe("Mid Genesis");
    expect(presetTitle({ name: "ai-art-off" })).toBe("AI art off");
    expect(presetTitle({ name: "kjv", title: "King James" })).toBe(
      "King James",
    );
  });

  it("names the page a preset opens", () => {
    expect(pageName("/")).toBe("Home");
    expect(pageName("/journey")).toBe("My Journey");
    expect(pageName("/bible/genesis/50")).toBe("Genesis 50");
    expect(pageName("/read/1-samuel")).toBe("1 Samuel");
  });

  it("leaves no preset with a raw path or a slug for a title", () => {
    for (const p of REVIEW_PRESETS) {
      expect(pageName(p.path).startsWith("/")).toBe(false);
      expect(presetTitle(p)).not.toContain("-");
    }
  });

  it("gives every preset a group, so /tfl/state has no Other", () => {
    for (const p of REVIEW_PRESETS) expect(p.group, p.name).toBeTruthy();
  });
});
