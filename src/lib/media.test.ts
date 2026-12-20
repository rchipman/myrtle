import { describe, expect, it } from "vitest";
import { isMediaPath, mediaBase, mediaUrl } from "./media";

describe("media host", () => {
  it("leaves every path alone when no host is set", () => {
    expect(mediaUrl("/art/books/ruth/hero.webp", "")).toBe(
      "/art/books/ruth/hero.webp",
    );
    expect(mediaUrl("/audio/beds/x.mp3", "")).toBe("/audio/beds/x.mp3");
  });

  it("puts art and audio on the host, nothing else", () => {
    const b = "https://media.myrtlebible.org";
    expect(mediaUrl("/art/books/ruth/hero.webp", b)).toBe(
      `${b}/art/books/ruth/hero.webp`,
    );
    expect(mediaUrl("/audio/paths/whole-story/a.mp3", b)).toBe(
      `${b}/audio/paths/whole-story/a.mp3`,
    );
    for (const p of [
      "https://openbible.com/audio/souer/BSB_08_Rut_001_H.mp3",
      "/artists",
      "/read/ruth",
      "blob:https://myrtlebible.org/1",
      "data:image/png;base64,AA",
      "art/no-slash.webp",
    ])
      expect(mediaUrl(p, b)).toBe(p);
    expect(isMediaPath("/audio/")).toBe(true);
    expect(isMediaPath("/audiobook")).toBe(false);
  });

  it("plays readings from the mirror only when it is on", () => {
    const b = "https://media.myrtlebible.org";
    const src = "https://openbible.com/audio/souer/BSB_08_Rut_001.mp3";
    expect(mediaUrl(src, b, false)).toBe(src);
    expect(mediaUrl(src, b, true)).toBe(
      `${b}/readings/openbible.com/audio/souer/BSB_08_Rut_001.mp3`,
    );
    expect(mediaUrl(src, "", true)).toBe(src);
    expect(mediaUrl("https://example.org/a.mp3", b, true)).toBe(
      "https://example.org/a.mp3",
    );
  });

  it("takes only a bare origin, so a typo stops the build", () => {
    expect(mediaBase(undefined)).toBe("");
    expect(mediaBase("  ")).toBe("");
    expect(mediaBase("https://media.myrtlebible.org/")).toBe(
      "https://media.myrtlebible.org",
    );
    expect(mediaBase("http://127.0.0.1:3109")).toBe("http://127.0.0.1:3109");
    for (const bad of [
      "media.myrtlebible.org",
      "http://media.myrtlebible.org",
      "https://media.myrtlebible.org/art",
      "https://media.myrtlebible.org?x=1",
      "https://user@media.myrtlebible.org",
    ])
      expect(() => mediaBase(bad)).toThrow(/NEXT_PUBLIC_MEDIA_BASE/);
  });
});
