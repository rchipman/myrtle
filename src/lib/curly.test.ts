import { describe, expect, it } from "vitest";
import { curl, curlClaim } from "./curly";
import { SHOWN_WORD } from "./path-follow";

describe("curl", () => {
  it("curls an apostrophe inside or after a word", () => {
    expect(curl("God's garden isn't Jesus' day")).toBe(
      "God’s garden isn’t Jesus’ day",
    );
  });
  it("opens and closes a single quotation", () => {
    expect(curl("'image' was used, 'of David'.")).toBe(
      "‘image’ was used, ‘of David’.",
    );
    expect(curl("“'Hosanna' they cried”")).toBe("“‘Hosanna’ they cried”");
  });
  it("keeps a dropped century an apostrophe", () => {
    expect(curl("the '70s")).toBe("the ’70s");
  });
  it("keeps every offset, and leaves curled text alone", () => {
    const text = "Noah's 'ark', in the '70s";
    expect(curl(text)).toHaveLength(text.length);
    expect(curl("Noah’s ‘ark’")).toBe("Noah’s ‘ark’");
  });
  it("shows the same words to the narrator's light", () => {
    const text = "He made his sons' coats, and Jacob's too.";
    const at = (t: string) =>
      [...t.matchAll(SHOWN_WORD)].map((m) => [m.index, m[0].length]);
    expect(at(curl(text))).toEqual(at(text));
  });
});

it("curlClaim curls a claim's line and its positions, nothing else", () => {
  expect(
    curlClaim({
      text: "Herod's death",
      sources: ["o'brien"],
      positions: [{ label: "Luke's date", text: "It's early", sources: [] }],
    }),
  ).toEqual({
    text: "Herod’s death",
    sources: ["o'brien"],
    positions: [{ label: "Luke’s date", text: "It’s early", sources: [] }],
  });
});
