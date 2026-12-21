import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// the world paragraphs are voiced in narration-reads-prompt's Batch: until
// then, the manifest gets a clip for each here
vi.mock("node:fs", async (real) => {
  const fs = await real<typeof import("node:fs")>();
  const readFileSync = ((file: string, ...rest: unknown[]) => {
    const text = (fs.readFileSync as (...a: unknown[]) => string)(
      file,
      ...rest,
    );
    if (!String(file).endsWith("data/audio/narration/whole-story.json"))
      return text;
    const m = JSON.parse(text);
    for (const stop of ["in-the-beginning", "abrahams-call"])
      m[`${stop}/world`] ??= {
        src: `/audio/paths/whole-story/${stop}--world.mp3`,
        hash: "x",
        ms: 20000,
        text: "The world around the story.",
      };
    return JSON.stringify(m);
  }) as typeof fs.readFileSync;
  return { ...fs, default: { ...fs, readFileSync }, readFileSync };
});

import {
  pathNarrated,
  stopScript,
  voicesPath,
  type NarrationPart,
} from "./stop-narration";

const verses = (parts: NarrationPart[] | undefined, ref: string) =>
  parts?.find(
    (p): p is Extract<NarrationPart, { kind: "verses" }> =>
      p.kind === "verses" && p.ref === ref,
  );

describe("follow along targets (path-narration-follow-along)", () => {
  it("lights each verse on the quote that shows it, across two cards", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [{ id: "leave-your-country", verses: ["Gen 12:1", "Gen 12:2-3"] }],
    });
    const window = verses(script?.["read-1"], "Gen 12:1-3");
    expect(window?.at).toBe("verse:Gen 12:1");
    expect(window?.times?.map((t) => [t.v, t.at])).toEqual([
      [1, undefined],
      [2, "verse:Gen 12:2-3"],
      [3, "verse:Gen 12:2-3"],
    ]);
    // the lead-in marks the quote it leads into
    const lead = script?.["read-1"].find(
      (p) => p.kind === "clip" && p.at === "verse:Gen 12:1",
    );
    expect(lead).toBeDefined();
  });

  it("marks an idea's quote cards when it has no verses of its own", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "a-road-through-the-sea",
      arcEnds: false,
      last: false,
      ideas: [{ id: "passover-lamb", quotes: ["Exod 12:13", "1Cor 5:7"] }],
    });
    const ats = script?.["read-1"].flatMap((p) =>
      p.kind !== "pause" && p.at ? [p.at] : [],
    );
    expect(ats).toContain("verse:Exod 12:13");
    expect(ats).toContain("verse:1Cor 5:7");
  });

  it("targets only the quotes the deck shows: an idea's verses, not its quotes", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "in-the-beginning",
      arcEnds: false,
      last: false,
      ideas: [{ id: "good-world", verses: ["Gen 1:1"], quotes: ["Gen 1:1-3"] }],
    });
    const window = verses(script?.["read-1"], "Gen 1:1-3");
    expect(window?.at).toBe("verse:Gen 1:1");
    // verse 1 on its quote; 2 and 3 shown nowhere, so nothing lit
    expect(window?.times?.map((t) => [t.v, t.at])).toEqual([
      [1, undefined],
      [2, null],
      [3, null],
    ]);
  });

  it("reads the world around the story where the page shows it: after the bridge in", () => {
    // a stop with a bridge in, so the order against it is checked
    const script = stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [],
    });
    const where = script?.where.flatMap((p) =>
      p.kind === "clip" ? [p.src.split("--").pop()] : [],
    );
    const world = where?.indexOf("world.mp3") ?? -1;
    expect(where?.indexOf("picture.mp3")).toBeGreaterThanOrEqual(0);
    expect(world).toBeGreaterThan(where!.indexOf("picture.mp3"));
    const bridge = where!.indexOf("bridge-before.mp3");
    expect(bridge).toBeGreaterThanOrEqual(0);
    expect(world).toBeGreaterThan(bridge);
    expect(script?.where[world]).toMatchObject({ kind: "clip", at: "world" });
  });

  it("names the opening, the bridges and the question", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "in-the-beginning",
      arcEnds: false,
      last: false,
      ideas: [],
    });
    const at = (step: string) =>
      script?.[step].flatMap((p) => (p.kind === "clip" && p.at ? [p.at] : []));
    expect(at("where")).toContain("opening");
    expect(at("reflect")).toContain("reflect");
  });
});

describe("a path counts as narrated (paths-narrated-mark)", () => {
  const clip = { src: "/a.mp3", hash: "x", ms: 1000, text: "Words." };
  const path = {
    sessions: [{ id: "one", ideas: ["first"] }],
    sideStops: [{ id: "aside", ideas: ["second"] }],
  };
  const all = {
    "one/reflect": clip,
    "_idea/first": clip,
    "aside/reflect": clip,
    "_idea/second": clip,
  };

  it("when every stop's Reflect and every idea is voiced, side stops too", () => {
    expect(voicesPath(all, path)).toBe(true);
  });

  it("not when a stop, an idea or a side stop is missing, or no file", () => {
    const without = (key: string) =>
      Object.fromEntries(Object.entries(all).filter(([k]) => k !== key));
    expect(voicesPath(without("one/reflect"), path)).toBe(false);
    expect(voicesPath(without("_idea/first"), path)).toBe(false);
    expect(voicesPath(without("aside/reflect"), path)).toBe(false);
    expect(voicesPath(null, path)).toBe(false);
    expect(voicesPath(all, { sessions: [] })).toBe(false);
  });

  it("reads the path's own manifest", () => {
    expect(
      pathNarrated({
        id: "the-jordan",
        sessions: [
          { id: "lot-sees-the-plain", ideas: ["lot-chooses-the-plain"] },
        ],
      }),
    ).toBe(true);
    expect(
      pathNarrated({ id: "no-such-path", sessions: [{ id: "a", ideas: [] }] }),
    ).toBe(false);
  });
});
