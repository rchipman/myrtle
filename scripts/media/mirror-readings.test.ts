import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ascii, keyFor, readingUrls } from "./mirror-readings.mjs";
import { mirroredUrl, readingSource } from "@/lib/media";

const base = "https://media.myrtlebible.org";

describe("readings mirror", () => {
  it("finds a chapter's reading with its licence note", () => {
    const urls = readingUrls(
      JSON.parse(readFileSync("data/audio/bsb/Gen/1.json", "utf8")),
    );
    expect([...urls]).toEqual([
      [
        "https://openbible.com/audio/souer/BSB_01_Gen_001.mp3",
        "openbible.com/audio/souer (public domain)",
      ],
    ]);
  });

  it("takes mp3s on the reading hosts only", () => {
    const urls = readingUrls({
      a: "https://archive.org/details/freepd",
      b: ["https://www.archive.org/download/x_librivox/ruth_01.mp3"],
      c: "https://example.org/a.mp3",
      d: "/audio/beds/x.mp3",
    });
    expect([...urls.keys()]).toEqual([
      "https://www.archive.org/download/x_librivox/ruth_01.mp3",
    ]);
  });

  it("stores a file where the site will ask for it, and back", () => {
    const src =
      "https://archive.org/download/bible_kjv_complete_2001_librivox/bible_026_kjv_128kb.mp3";
    expect(keyFor(src)).toBe(
      "readings/archive.org/download/bible_kjv_complete_2001_librivox/bible_026_kjv_128kb.mp3",
    );
    const mirrored = mirroredUrl(`${src}#t=19`, base);
    expect(mirrored).toBe(`${base}/${keyFor(src)}#t=19`);
    expect(readingSource(mirrored!, base)).toBe(`${src}#t=19`);
    // a name with a space: the key is decoded, the URL encoded
    expect(keyFor("https://openbible.com/audio/a%20b.mp3")).toBe(
      "readings/openbible.com/audio/a b.mp3",
    );
  });

  it("leaves everything else alone", () => {
    expect(mirroredUrl("https://example.org/a.mp3", base)).toBeNull();
    expect(mirroredUrl("https://archive.org/details/freepd", base)).toBeNull();
    expect(mirroredUrl("/audio/beds/x.mp3", base)).toBeNull();
    expect(readingSource(`${base}/audio/beds/x.mp3`, base)).toBeNull();
    expect(
      readingSource(`${base}/readings/evil.example/x.mp3`, base),
    ).toBeNull();
    expect(ascii("Bob Souer — public domain")).toBe("Bob Souer  public domain");
  });
});
