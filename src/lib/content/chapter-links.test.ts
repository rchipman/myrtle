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

// reads the whole content tree on first call: slow when the machine is busy
describe("chapterLinks", { timeout: 30_000 }, () => {
  it("lists Genesis 22's cast in order, ours first linked out", () => {
    const l = chapterLinks("Gen", 22);
    expect(l.people[0].name).toBe("Abraham");
    expect(l.people[0].ours?.id).toBe("abraham");
    expect(l.people[0].links.map((x) => x.title)).toContain("In the glossary");
    expect(l.people.some((p) => p.id === "lord")).toBe(false);
    expect(l.book?.href).toBe("/read/genesis");
  });

  it("brings the chapter's painting, portraits and a chart", () => {
    // the painted scenes were retired with the Pro art (Rob, 2026-12-09)
    expect(chapterLinks("Gen", 15).scene).toBeUndefined();
    const g22 = chapterLinks("Gen", 22);
    expect(g22.scene).toBeUndefined();
    expect(g22.people[0].portrait).toBe("abraham");
    expect(g22.map?.id).toBe("moriah");
  });

  it("lists sourced echoes in modern media, oldest first", () => {
    const m2 = chapterLinks("Matt", 2).echoes.map((e) => e.id);
    expect(m2).toEqual(["ben-hur-magi", "legend-of-the-seeker-firstborn"]);
    const seeker = chapterLinks("Matt", 2).echoes[1];
    expect(seeker.link).toBe("parallel");
    expect(seeker.sources[0].url).toMatch(/^https:\/\/en.wikipedia.org/);
    expect(chapterLinks("Gen", 23).echoes).toEqual([]);
  });

  it("cites an outside picture where there is no painted scene", () => {
    const g22 = chapterLinks("Gen", 22);
    expect(g22.media?.src).toBe("/art/chapters/gen-22.webp");
    expect(g22.media?.credit).toBeTruthy();
    expect(g22.media?.sourceUrl).toMatch(/^https:\/\//);
    // a chapter the sweep left without a picture (its laws have no scene)
    expect(chapterLinks("Lev", 18).media).toBeUndefined();
  });

  it("lists the measures, hours and roles a chapter uses, in order", () => {
    const words = chapterLinks("Mark", 15).words;
    const ids = words.map((w) => w.term);
    expect(ids).toContain("third hour");
    expect(ids.indexOf("third hour")).toBeLessThan(ids.indexOf("ninth hour"));
    const ninth = words.find((w) => w.term === "ninth hour")!;
    expect(ninth.verses).toEqual([33, 34]);
    expect(ninth.kind).toBe("Time");
  });
});
