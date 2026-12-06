import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { chapterLinks, touchesChapter } from "./chapter-links";

describe("touchesChapter", () => {
  it("matches a reference inside, across or outside the chapter", () => {
    expect(touchesChapter("Gen 22:1-14", "Gen", 22)).toBe(true);
    expect(touchesChapter("Gen 21:33-22:2", "Gen", 22)).toBe(true);
    expect(touchesChapter("Gen 21:1-7", "Gen", 22)).toBe(false);
    expect(touchesChapter("Exod 22:1", "Gen", 22)).toBe(false);
    expect(touchesChapter("not a ref", "Gen", 22)).toBe(false);
  });
});

describe("chapterLinks", () => {
  it("lists Genesis 22's cast in order, ours first linked out", () => {
    const l = chapterLinks("Gen", 22);
    expect(l.people[0].name).toBe("Abraham");
    expect(l.people[0].ours?.id).toBe("abraham");
    expect(l.people[0].links.map((x) => x.title)).toContain("In the glossary");
    expect(l.people.some((p) => p.id === "lord")).toBe(false);
    expect(l.book?.href).toBe("/read/genesis");
  });

  it("brings the chapter's painting, portraits and a chart", () => {
    expect(chapterLinks("Gen", 15).scene).toBe("scene-abraham");
    const g22 = chapterLinks("Gen", 22);
    expect(g22.scene).toBeUndefined();
    expect(g22.people[0].portrait).toBe("abraham");
    expect(g22.map?.id).toBe("moriah");
  });

  it("cites an outside picture where there is no painted scene", () => {
    const g22 = chapterLinks("Gen", 22);
    expect(g22.media?.src).toBe("/art/chapters/gen-22.webp");
    expect(g22.media?.credit).toBeTruthy();
    expect(g22.media?.sourceUrl).toMatch(/^https:\/\//);
    // A painted scene comes first: no outside picture beside it.
    expect(chapterLinks("Gen", 15).media).toBeUndefined();
    expect(chapterLinks("Gen", 23).media).toBeUndefined();
  });
});
