import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ascii,
  ebur128Report,
  keyFor,
  loudnormFilter,
  loudnormReport,
  mp3KeyFor,
  mp3sToDrop,
  readingUrls,
  turns,
} from "./mirror-readings.mjs";
import { mirroredUrl } from "@/lib/media";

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

  it("stores a file where the site will ask for it", () => {
    const src =
      "https://archive.org/download/bible_kjv_complete_2001_librivox/bible_026_kjv_128kb.mp3";
    expect(keyFor(src)).toBe(
      "readings/archive.org/download/bible_kjv_complete_2001_librivox/bible_026_kjv_128kb.m4a",
    );
    const mirrored = mirroredUrl(`${src}#t=19`, base);
    expect(mirrored).toBe(`${base}/${keyFor(src)}#t=19`);
    // a name with a space: the key is decoded, the URL encoded
    expect(keyFor("https://openbible.com/audio/a%20b.mp3")).toBe(
      "readings/openbible.com/audio/a b.m4a",
    );
  });

  it("drops an old MP3 copy only once its .m4a is there", () => {
    const at = (n: string) => `https://openbible.com/audio/${n}.mp3`;
    const have = new Map(
      [
        keyFor(at("both")),
        mp3KeyFor(at("both")),
        mp3KeyFor(at("not-yet")),
        keyFor(at("done")),
        // not a reading's own: never on the list
        "readings/openbible.com/audio/other.mp3",
        "audio/paths/p/a--recap.mp3",
      ].map((k) => [k, "etag"]),
    );
    expect(mp3sToDrop(["both", "not-yet", "done"].map(at), have)).toEqual([
      "readings/openbible.com/audio/both.mp3",
    ]);
  });

  it("levels a copy to the narrator from what the first pass measured", () => {
    const measured = ebur128Report(`[Parsed_ebur128_0 @ 0x1] Summary:

  Integrated loudness:
    I:         -19.0 LUFS
    Threshold: -29.4 LUFS

  Loudness range:
    LRA:         4.2 LU
    Threshold: -39.4 LUFS
    LRA low:   -21.6 LUFS
    LRA high:  -17.4 LUFS

  True peak:
    Peak:       -3.7 dBFS
`);
    expect(measured).toEqual({
      input_i: -19,
      input_tp: -3.7,
      input_lra: 4.2,
      input_thresh: -29.4,
    });
    expect(loudnormFilter(measured)).toBe(
      "loudnorm=I=-17.5:TP=-1.5:LRA=11:measured_I=-19:measured_TP=-3.7:measured_LRA=4.2:measured_thresh=-29.4:linear=true:print_format=json",
    );
    // a second try, for a copy a loud peak held down, asks for more
    expect(loudnormFilter(measured, -16.26)).toContain("loudnorm=I=-16.26:");
    expect(() => ebur128Report("no such file")).toThrow();
    const made = loudnormReport(
      'x\n{\n"input_i" : "-19.00",\n"output_i" : "-17.60",\n"normalization_type" : "dynamic"\n}\n',
    );
    expect(made.output_i).toBe(-17.6);
    expect(made.normalization_type).toBe("dynamic");
  });

  it("runs a few jobs at a time, and goes on after one fails", async () => {
    const turn = turns(2);
    let now = 0;
    let most = 0;
    const job = (i: number) => async () => {
      most = Math.max(most, ++now);
      await new Promise((r) => setTimeout(r, 1));
      now--;
      if (i === 1) throw new Error("no");
      return i;
    };
    const got = await Promise.allSettled(
      [0, 1, 2, 3, 4].map((i) => turn(job(i))),
    );
    expect(most).toBe(2);
    expect(got.filter((r) => r.status === "fulfilled")).toHaveLength(4);
  });

  it("leaves everything else alone", () => {
    expect(mirroredUrl("https://example.org/a.mp3", base)).toBeNull();
    expect(mirroredUrl("https://archive.org/details/freepd", base)).toBeNull();
    expect(mirroredUrl("/audio/beds/x.mp3", base)).toBeNull();
    expect(ascii("Bob Souer — public domain")).toBe("Bob Souer  public domain");
  });
});
