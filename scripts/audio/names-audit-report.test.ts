import { describe, expect, it } from "vitest";
import { signature, ways } from "./names-audit-report.mjs";

describe("names audit: a take's vowels", () => {
  it("tells shy-nar from shee-nar", () => {
    expect(signature("ʃ aɪ n ɑː")).toBe("ai-a");
    expect(signature("ʃ iː n ɑː")).toBe("i-a");
  });
  it("tells babe-ul from babb-ul", () => {
    expect(signature("b eɪ b oː")).toBe("e-o");
    expect(signature("b æ b ə l")).toBe("a");
  });
  it("counts the weak vowel and the short a as one, and a run as one", () => {
    expect(signature("ə ɑ s")).toBe("a");
  });
});

describe("names audit: ways a name is said", () => {
  it("groups takes by vowels, most common first", () => {
    const take = (ph: string) => ({ ph, clip: "p/k", at: 0, to: 1 });
    const w = ways({
      takes: [take("ʃ aɪ n ɑː"), take("ʃ iː n ɑː"), take("ʃ aɪ n ɑ")],
    });
    expect(w.map((x: { sig: string; n: number }) => [x.sig, x.n])).toEqual([
      ["ai-a", 2],
      ["i-a", 1],
    ]);
  });
});
