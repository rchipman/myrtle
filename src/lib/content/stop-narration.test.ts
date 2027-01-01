import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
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
    // the asides' lead-ins (path-narration-aside-leadins) are voiced in
    // whole-story-one-script's run: until then, four wordings and their
    // words are made here
    const asides = [1, 2, 3, 4].map((n) => ({
      key: `_path/aside-world-${n}`,
      text: `Around the story, wording ${n}.`,
    }));
    // so are every stop's See it caption and spotlight, the checkpoints'
    // lines and Review's (path-narration-every-slide): made here
    const story = JSON.parse(
      (fs.readFileSync as (...a: unknown[]) => string)(
        "content/paths/whole-story.json",
        "utf8",
      ),
    ) as {
      sessions: Array<{ id: string; seeIt?: unknown; spotlight?: unknown }>;
      sideStops?: Array<{ id: string; seeIt?: unknown; spotlight?: unknown }>;
    };
    const slots = [
      ...[...story.sessions, ...(story.sideStops ?? [])].flatMap((s) => [
        ...(s.seeIt ? [{ key: `${s.id}/see-it`, text: "The place." }] : []),
        ...(s.spotlight
          ? [{ key: `${s.id}/spotlight`, text: "Someone to know." }]
          : []),
      ]),
      { key: "_path/check", text: "A few questions on that." },
      { key: "_path/check-explorer", text: "Questions, if you like." },
      { key: "_path/review", text: "Before we go on, a quick look back." },
    ];
    if (String(file).endsWith("content/paths/narration/whole-story.json")) {
      const n = JSON.parse(text);
      n.asides ??= { world: asides.map((a) => a.text) };
      return JSON.stringify(n);
    }
    if (String(file).endsWith("data/audio/narration/whole-story.words.json")) {
      const w = JSON.parse(text);
      for (const { key, text: t } of [
        ...asides,
        ...slots,
        {
          key: "abrahams-call/reflect-stop",
          text: "Take a moment with that. When you're ready, press play.",
        },
        {
          key: "_further/leave-your-country",
          text: "Go further here. Genesis 12 tells the whole call. Press play when you're ready.",
        },
      ])
        w[key] ??= [...t.matchAll(/[\p{L}\p{N}]+/gu)].map((x, i) => [
          x.index,
          x.index + x[0].length,
          i * 300,
          i * 300 + 250,
        ]);
      return JSON.stringify(w);
    }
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
    for (const { key, text: t } of [...asides, ...slots])
      m[key] ??= {
        src: `/audio/paths/whole-story/${key.replace("/", "--")}.mp3`,
        hash: "x",
        ms: 3000,
        text: t,
      };
    // the reflect stop is voiced in whole-story-one-script's run: one here
    m["abrahams-call/reflect-stop"] ??= {
      src: "/audio/paths/whole-story/abrahams-call--reflect-stop.mp3",
      hash: "x",
      ms: 6000,
      text: "Take a moment with that. When you're ready, press play.",
    };
    // so is the invitation into an idea's Go further: one here
    m["_further/leave-your-country"] ??= {
      src: "/audio/paths/whole-story/_further--leave-your-country.mp3",
      hash: "x",
      ms: 9000,
      text: "Go further here. Genesis 12 tells the whole call. Press play when you're ready.",
    };
    // the recap is voiced in whole-story-one-script's run
    m["abrahams-call/recap"] ??= {
      src: "/audio/paths/whole-story/abrahams-call--recap.mp3",
      hash: "x",
      ms: 15000,
      text: "Last time, the builders of Babel were scattered.",
    };
    return JSON.stringify(m);
  }) as typeof fs.readFileSync;
  return { ...fs, default: { ...fs, readFileSync }, readFileSync };
});

import {
  AFTER_READING_MS,
  BREATH_MS,
  asideWording,
  breathe,
  isCaption,
  leadInGaps,
  pathNarrated,
  stepLeads,
  stepReadings,
  stopScript,
  voicesPath,
  type NarrationPart,
} from "./stop-narration";
import { wordAt } from "@/lib/path-follow";

const verses = (parts: NarrationPart[] | undefined, ref: string) =>
  parts?.find(
    (p): p is Extract<NarrationPart, { kind: "verses" }> =>
      p.kind === "verses" && p.ref === ref,
  );

describe("follow along targets (path-narration-follow-along)", () => {
  it("reads each lead-in's verses on its own card, every verse there (path-slides-follow-narration)", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [{ id: "leave-your-country", verses: ["Gen 12:1", "Gen 12:2-3"] }],
    });
    const window = verses(script?.["read-1"], "Gen 12:1-3");
    expect(window?.at).toBe("verse:Gen 12:1-3");
    // all three verses on the reading's card, each with its words
    expect(window?.times?.map((t) => [t.v, t.at, !!t.words?.length])).toEqual([
      [1, undefined, true],
      [2, undefined, true],
      [3, undefined, true],
    ]);
    // the lead-in is printed on the reading's slide and lit there, word by
    // word, not a caption (mock B)
    const lead = script?.["read-1"].find(
      (p) => p.kind === "clip" && p.at === "lead:Gen 12:1-3",
    );
    expect(lead).toBeDefined();
    expect(lead?.kind === "clip" && lead.caption).toBeFalsy();
    expect(lead?.kind === "clip" && lead.words?.length).toBeGreaterThan(0);
    expect(stepReadings(script?.["read-1"])).toEqual(["Gen 12:1-3"]);
    expect(Object.keys(stepLeads(script?.["read-1"]))).toEqual(["Gen 12:1-3"]);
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

  it("reads a step's readings in Bible order, book first (narration-pipeline-checks)", async () => {
    const { pathScripts } = await import("./path-scripts");
    const stop = pathScripts("whole-story").find(
      (s) => s.stop === "the-prophets-speak",
    )!;
    const read = Object.entries(stop.script!)
      .filter(([step]) => step.startsWith("read-"))
      .flatMap(([, parts]) => stepReadings(parts));
    const isaiah = read.indexOf("Isa 52:13");
    expect(isaiah).toBeGreaterThanOrEqual(0);
    expect(read.indexOf("Acts 8:34-35")).toBeGreaterThan(isaiah);
    // Its first import loads every path's script: past 30 s in build:main's
    // coverage run on a busy Mac (release-2-to-main).
  }, 120_000);

  it("names a reading no lead-in reads, and a lead-in that isn't a reference", () => {
    const ideas = [
      { id: "a", quotes: ["Gen 1:1", "John 1:1"] },
      // a paired idea's verses aren't shown on a narrated deck
      { id: "b", verses: ["Gen 2:7"] },
    ];
    expect(leadInGaps(["Gen 1:1-2", "Exod 3:14"], ideas, "Gen 2:8")).toEqual({
      unread: ["Gen 2:8", "John 1:1"],
      unplaced: [],
    });
    expect(
      leadInGaps(
        ["Gen 2:8", "John 1:1", "Gen 1:1", "Genesis one"],
        ideas,
        "Gen 2:8",
      ),
    ).toEqual({ unread: [], unplaced: ["Genesis one"] });
    // a See it verse read there leaves the idea's card of it silent
    expect(
      leadInGaps(["Luke 2:4"], [{ id: "c", quotes: ["Luke 2:4"] }], "Luke 2:4"),
    ).toEqual({ unread: ["Luke 2:4"], unplaced: [] });
  });

  it("gives a lead-in placed in Where its card there", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "flood-and-tower",
      arcEnds: false,
      last: false,
      ideas: [],
    });
    expect(stepReadings(script?.where)).toContain("Gen 6:5-6");
    expect(verses(script?.where, "Gen 6:5-6")?.at).toBe("verse:Gen 6:5-6");
  });

  it("marks the world's lines and the spotlight's as asides, so a reader can leave them out (narration-options)", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [],
    });
    const world = script?.where.find(
      (p) => p.kind === "clip" && p.at === "world",
    );
    expect(world).toMatchObject({ aside: true });
    // none of the opening's own words is an aside
    const recap = script?.where.find(
      (p) => p.kind === "clip" && p.at === "opening",
    );
    expect(recap).not.toMatchObject({ aside: true });
    for (const p of script?.spotlight ?? [])
      if (p.kind === "clip") expect(p.aside).toBe(true);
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
      p.kind === "clip" ? [p.src.split("?")[0].split("--").pop()] : [],
    );
    const world = where?.indexOf("world.mp3") ?? -1;
    // the opening's picture is told in its own part now (slide-art-narration)
    expect(where?.indexOf("recap.mp3")).toBeGreaterThanOrEqual(0);
    expect(world).toBeGreaterThan(where!.indexOf("recap.mp3"));
    const bridge = where!.indexOf("bridge-before.mp3");
    expect(bridge).toBeGreaterThanOrEqual(0);
    expect(world).toBeGreaterThan(bridge);
    expect(script?.where.filter((p) => p.kind === "clip")[world]).toMatchObject(
      { kind: "clip", at: "world" },
    );
  });

  it("serves every narrated clip under its audio's version, so a new take of the same words is fetched fresh (see-it-clip-mismatch, release-2-review-code M3)", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [],
    });
    const clips = Object.values(script ?? {})
      .flat()
      .filter((p) => p.kind === "clip");
    expect(clips.length).toBeGreaterThan(5);
    const manifest = JSON.parse(
      readFileSync("data/audio/narration/whole-story.json", "utf8"),
    ) as Record<string, { src: string; v?: string }>;
    const version = new Map(Object.values(manifest).map((c) => [c.src, c.v]));
    let versioned = 0;
    for (const c of clips) {
      const [file, v] = c.src.split("?v=");
      // (a clip this test makes up has no audio, so no version of its own)
      if (!version.get(file)) continue;
      expect(v).toBe(version.get(file));
      versioned++;
    }
    expect(versioned).toBeGreaterThan(5);
  });

  it("reads the opening paragraph for every reader, after the welcome's frame (path-narration-opening-read)", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [],
    });
    const where = script?.where ?? [];
    const recap = where.findIndex(
      (p) => p.kind === "clip" && p.src.split("?")[0].endsWith("--recap.mp3"),
    );
    expect(recap).toBeGreaterThan(0);
    const part = where[recap];
    // shown on the page, so lit word by word, not a caption, and not only
    // for a fresh arrival
    expect(part).toMatchObject({ kind: "clip", at: "opening" });
    expect(part.kind === "clip" && (part.caption || part.welcome)).toBeFalsy();
    expect(isCaption("abrahams-call/recap")).toBe(false);
    const after = (name: string) =>
      where.findIndex(
        (p) => p.kind === "clip" && p.src.split("?")[0].endsWith(name),
      );
    expect(recap).toBeGreaterThan(after("--picture.mp3"));
    expect(recap).toBeLessThan(after("--bridge-before.mp3"));
  });

  it("leads into every world around the story with a line, never the same at two stops in a row (path-narration-aside-leadins)", () => {
    const road = JSON.parse(
      readFileSync("content/paths/whole-story.json", "utf8"),
    ) as { sessions: Array<{ id: string }> };
    let before = "";
    let led = 0;
    for (const { id } of road.sessions) {
      const where =
        stopScript({
          path: "whole-story",
          stop: id,
          arcEnds: false,
          last: false,
          ideas: [],
        })?.where ?? [];
      // the paragraph's own clip (its lead-in shares its block)
      const world = where.findIndex(
        (p) =>
          p.kind === "clip" && p.at === "world" && !/aside-world/.test(p.src),
      );
      if (world < 0) continue;
      // the line before it, past the breath between them
      const lead = where.slice(0, world).findLast((p) => p.kind !== "pause");
      expect(lead?.kind === "clip" && lead.src).toMatch(
        /aside-world-\d\.mp3\?v=\w+$/,
      );
      // on the world's block, so the deck holds its slide while it is said
      // (narration-world-slide-skips)
      expect(lead).toMatchObject({ caption: true, at: "world" });
      const src = lead?.kind === "clip" ? lead.src : "";
      expect(src).not.toBe(before);
      before = src;
      led++;
    }
    expect(led).toBe(road.sessions.length);
  });

  it("takes only the wordings the file holds now, and none until two are voiced", () => {
    // Codex on 9cfa67ed: a retired wording, or one voiced alone
    const voiced = (keys: string[]) => (k: string) =>
      keys.includes(k) ? `Wording ${k.at(-1)}.` : undefined;
    const six = [1, 2, 3, 4, 5, 6].map((n) => `_path/aside-world-${n}`);
    const four = ["a", "b", "c", "d"];
    expect(
      [0, 1, 2, 3, 4, 5].map((at) =>
        asideWording("world", four, voiced(six), at),
      ),
    ).toEqual([six[0], six[1], six[2], six[3], six[0], six[1]]);
    expect(asideWording("world", four, voiced([six[2]]), 0)).toBeUndefined();
    expect(asideWording("world", undefined, voiced(six), 0)).toBeUndefined();
    // two voiced of four: those two in turn
    expect(
      [0, 1, 2].map((at) =>
        asideWording("world", four, voiced([six[0], six[3]]), at),
      ),
    ).toEqual([six[0], six[3], six[0]]);
    // Codex on 0e860be1: two takes that say the same are one wording
    const same = (k: string) =>
      k === six[0]
        ? "Around us, the world."
        : k === six[1]
          ? "Around us: the world!"
          : undefined;
    expect(asideWording("world", four, same, 0)).toBeUndefined();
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

describe("the narrator's caption (narration-captions)", () => {
  it("names the frame, not the words the slide shows", () => {
    expect(isCaption("in-the-beginning/welcome")).toBe(true);
    expect(isCaption("in-the-beginning/lead-in-gen-1-1-3")).toBe(true);
    expect(isCaption("in-the-beginning/handoff")).toBe(true);
    expect(isCaption("_path/arc-beginnings")).toBe(true);
    expect(isCaption("_path/award")).toBe(true);
    expect(isCaption("_idea/good-world")).toBe(false);
    for (const part of ["bridge-before", "world", "bridge-after", "reflect"])
      expect(isCaption(`in-the-beginning/${part}`)).toBe(false);
    expect(isCaption("_path/lesson")).toBe(false);
  });

  it("gives every frame clip of every stop its words, side stops too", async () => {
    const { default: path } =
      await import("../../../content/paths/whole-story.json");
    const stops: Array<{ id: string; arc?: string; ideas: string[] }> = [
      ...path.sessions,
      ...(path.sideStops ?? []),
    ];
    expect(stops.length).toBe(40);
    let captions = 0;
    for (const [i, s] of stops.entries()) {
      const script = stopScript({
        path: "whole-story",
        stop: s.id,
        arc: s.arc,
        arcEnds: true,
        last: i === path.sessions.length - 1,
        ideas: s.ideas.map((id) => ({ id })),
      });
      for (const p of Object.values(script ?? {}).flat()) {
        if (p.kind !== "clip" || !p.caption) continue;
        captions++;
        expect(p.words?.length, p.src).toBeGreaterThan(0);
        // every word's place is inside the clip's text
        expect(p.words!.at(-1)![1]).toBeLessThanOrEqual(p.text.length);
      }
    }
    expect(captions).toBeGreaterThan(stops.length * 3);
  });

  it("lights the word being said in the welcome", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "in-the-beginning",
      arcEnds: false,
      last: false,
      ideas: [{ id: "good-world" }],
    });
    const welcome = script?.where[0];
    if (welcome?.kind !== "clip") throw new Error("no welcome");
    expect(welcome.caption).toBe(true);
    const said = (ms: number) => {
      const w = welcome.words![wordAt(welcome.words!, ms)];
      return welcome.text.slice(w[0], w[1]);
    };
    // the fourth word, while it is said
    const [, , , w4, w5] = welcome.words!;
    const word = (w: [number, number, number, number]) =>
      welcome.text.slice(w[0], w[1]);
    expect(said(w4[2] + 1)).toBe(word(w4));
    // between two words, the word just said stays lit
    expect(said((w4[3] + w5[2]) / 2)).toBe(word(w4));
    expect(wordAt(welcome.words!, 0)).toBe(-1);
  });
});

describe("a narrated stop breathes (path-narration-pauses)", () => {
  const clip = (n: string): NarrationPart => ({
    kind: "clip",
    src: n,
    ms: 1000,
    text: n,
  });
  const reading: NarrationPart = {
    kind: "verses",
    src: "r",
    start: 0,
    end: 1000,
    ref: "Gen 1:1",
  };

  it("breathes between clips, longer after a reading, never beside a pause", () => {
    const think: NarrationPart = { kind: "pause", ms: 4000 };
    expect(
      breathe([clip("a"), clip("b"), reading, clip("c"), think, clip("d")]),
    ).toEqual([
      clip("a"),
      { kind: "pause", ms: BREATH_MS, breath: true },
      clip("b"),
      { kind: "pause", ms: BREATH_MS, breath: true },
      reading,
      { kind: "pause", ms: AFTER_READING_MS, breath: true },
      clip("c"),
      think,
      clip("d"),
    ]);
    expect(breathe([])).toEqual([]);
  });

  it("in every stop of every narrated path, side stops too", () => {
    const dir = "content/paths";
    let paths = 0;
    let readings = 0;
    for (const file of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const path = JSON.parse(readFileSync(join(dir, file), "utf8")) as {
        id: string;
        sessions: Array<{ id: string; arc?: string; ideas: string[] }>;
        sideStops?: Array<{ id: string; arc?: string; ideas: string[] }>;
      };
      if (!pathNarrated(path)) continue;
      paths++;
      const stops = [...path.sessions, ...(path.sideStops ?? [])];
      for (const [i, st] of stops.entries()) {
        const script = stopScript({
          path: path.id,
          stop: st.id,
          arc: st.arc,
          arcEnds: false,
          last: i === path.sessions.length - 1,
          ideas: st.ideas.map((id) => ({ id })),
        })!;
        for (const parts of Object.values(script))
          parts.forEach((p, k) => {
            const next = parts[k + 1];
            if (!next || p.kind === "pause") return;
            // no two parts that speak run back to back
            expect(next.kind, `${path.id}/${st.id}`).toBe("pause");
            if (p.kind === "verses") {
              readings++;
              if (next.kind === "pause" && !next.wait)
                expect(next.ms).toBeGreaterThanOrEqual(AFTER_READING_MS);
            }
          });
        // after the question: a moment to think, or a stop for Play
        const reflect = script.reflect;
        const q = reflect.findIndex(
          (p) => p.kind === "clip" && p.at === "reflect",
        );
        expect(q, `${path.id}/${st.id}`).toBeGreaterThanOrEqual(0);
        expect(
          reflect
            .slice(q + 1)
            .some((p) => p.kind === "pause" && (p.wait || p.ms >= 4000)),
        ).toBe(true);
      }
    }
    expect(paths).toBe(18);
    expect(readings).toBeGreaterThan(100);
    // Reads every path: past 30 s in the push check on a busy Mac.
  }, 120_000);

  it("stops after the Reflect question where the reflect stop is voiced, and waits for Play", () => {
    const { reflect, stamp } = stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [],
    })!;
    const q = reflect.findIndex((p) => p.kind === "clip" && p.at === "reflect");
    expect(reflect.slice(q + 1, q + 4)).toMatchObject([
      { kind: "pause", ms: BREATH_MS, breath: true },
      { kind: "clip", src: expect.stringMatching(/--reflect-stop\.mp3\?v=/) },
      { kind: "pause", wait: true },
    ]);
    // the stop stands in for the moment to think
    expect(reflect.some((p) => p.kind === "pause" && p.ms === 4000)).toBe(
      false,
    );
    // and the hand-off follows on the stamp slide
    expect(reflect.at(-1)).toMatchObject({ kind: "pause", wait: true });
    expect(stamp.at(-1)).toMatchObject({
      kind: "clip",
      src: expect.stringMatching(/--handoff\.mp3\?v=/),
    });
  });
});

describe("the invitation into Go further (path-narration-go-further-pause)", () => {
  const script = (further: boolean) =>
    stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [
        { id: "leave-your-country", further },
        // a Go further with no invitation voiced
        { id: "not-voiced-yet", further: true },
      ],
    })!;

  it("is its own step after the checkpoint, reads at Go further, then waits for Play", () => {
    const check = script(true)["check-1"];
    // the quiz step keeps only the quiz's opening
    expect(check.some((p) => p.kind === "clip" && p.further)).toBe(false);
    expect(check.some((p) => p.kind === "clip")).toBe(true);
    const further = script(true)["further-1"];
    expect(further[0]).toMatchObject({
      kind: "clip",
      further: "leave-your-country",
      at: "further",
      caption: true,
    });
    // it waits for Play after the invitation; where its reading is voiced
    // (go-further-narrated) the reading follows the wait, every part an aside
    const wait = further.findIndex((p) => p.kind === "pause" && p.wait);
    expect(wait).toBeGreaterThan(0);
    expect(
      further.slice(wait + 1).every((p) => p.kind === "pause" || p.aside),
    ).toBe(true);
    expect(further.slice(wait + 1).some((p) => p.kind === "clip")).toBe(true);
  });

  it("no step for an idea with no Go further, none voiced for one whose invitation isn't", () => {
    expect(script(false)["further-1"]).toBeUndefined();
    // the second idea has a Go further but no voiced invitation
    expect(
      script(true)["further-2"].some(
        (p) =>
          (p.kind === "clip" && p.further) || (p.kind === "pause" && p.wait),
      ),
    ).toBe(false);
  });
});

describe("every slide a stop shows is narrated (path-narration-every-slide)", () => {
  type Stop = {
    id: string;
    arc?: string;
    ideas: string[];
    seeIt?: { ref?: string };
    spotlight?: unknown;
  };
  // the parts a reader in this mode hears in a step, as StopNarrator takes
  // them, Go further's invitation left out (said only once it is earned)
  const heard = (parts: NarrationPart[], mode: "explorer" | "scholar") =>
    parts.filter(
      (p) =>
        p.kind !== "pause" &&
        !(p.kind === "clip" && (p.further || (p.mode && p.mode !== mode))),
    );

  it("in every stop of the Whole Story, side stops too, for both readers", async () => {
    const { default: path } =
      (await import("../../../content/paths/whole-story.json")) as unknown as {
        default: { sessions: Stop[]; sideStops?: Stop[] };
      };
    const road = path.sessions.map((s) => ({ s, side: false }));
    const side = (path.sideStops ?? []).map((s) => ({ s, side: true }));
    let steps = 0;
    for (const [i, { s, side: isSide }] of [...road, ...side].entries()) {
      const script = stopScript({
        path: "whole-story",
        stop: s.id,
        arc: s.arc,
        arcEnds: false,
        last: !isSide && i === path.sessions.length - 1,
        side: isSide,
        ideas: s.ideas.map((id) => ({ id })),
        seeRef: s.seeIt?.ref,
      })!;
      // every step the page can show: a checkpoint for each idea, Review
      // as if due, Next on a side stop
      const shown = [
        "where",
        ...s.ideas.flatMap((_, k) => [`read-${k + 1}`, `check-${k + 1}`]),
        ...(s.seeIt ? ["see-it"] : []),
        ...(s.spotlight ? ["spotlight"] : []),
        "review",
        "reflect",
        ...(isSide ? ["next"] : []),
      ];
      for (const step of shown)
        for (const mode of ["explorer", "scholar"] as const) {
          steps++;
          expect(
            heard(script[step] ?? [], mode).length,
            `${s.id} ${step} (${mode})`,
          ).toBeGreaterThan(0);
        }
      // the spotlight in the narrator's words, as a caption; See it's
      // caption read where it shows
      if (s.spotlight)
        expect(script.spotlight[0]).toMatchObject({ caption: true });
      if (s.seeIt) expect(script["see-it"][0]).toMatchObject({ at: "see-it" });
    }
    expect(steps).toBeGreaterThan(40 * 6 * 2);
  });

  it("says the hand-off on a side stop's Next, not at Reflect", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "ruth-in-bethlehem",
      arcEnds: false,
      last: false,
      side: true,
      ideas: [],
    })!;
    const handoff = (parts: NarrationPart[]) =>
      parts.some(
        (p) =>
          p.kind === "clip" && p.src.split("?")[0].endsWith("--handoff.mp3"),
      );
    expect(handoff(script.next)).toBe(true);
    expect(handoff(script.reflect)).toBe(false);
    expect(handoff(script.stamp)).toBe(false);
  });

  it("gives each checkpoint one line for each reader: the stop's own opening first", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "abrahams-call",
      arcEnds: false,
      last: false,
      ideas: [{ id: "leave-your-country" }, { id: "binding-of-isaac" }],
    })!;
    const lines = (step: string, mode: "explorer" | "scholar") =>
      heard(script[step], mode).map((p) => (p.kind === "clip" ? p.text : ""));
    const n = JSON.parse(
      readFileSync("content/paths/narration/whole-story.json", "utf8"),
    );
    expect(lines("check-1", "scholar")).toEqual([
      n.stops["abrahams-call"].quizIntro,
    ]);
    expect(lines("check-2", "scholar")).toEqual([n.check]);
    expect(lines("check-1", "explorer")).toEqual([n.checkExplorer]);
    expect(lines("review", "explorer")).toEqual([n.review]);
  });
});

describe("the narration's choices, said to a reader's first path (narration-options)", () => {
  const first = (stop: string) =>
    stopScript({
      path: "whole-story",
      stop,
      arcEnds: false,
      last: false,
      ideas: [],
    })?.where ?? [];
  it("says them after the welcome on the path's first stop, then waits for Play", () => {
    const where = first("in-the-beginning");
    const at = where.findIndex((p) => p.kind === "clip" && p.options);
    expect(at).toBeGreaterThan(-1);
    const welcome = where.findIndex((p) => p.kind === "clip" && p.welcome);
    expect(welcome).toBeLessThan(at);
    const next = where.slice(at + 1).find((p) => p.kind === "pause");
    expect(next).toMatchObject({ wait: true, options: true });
  });
  it("leaves them out of every other stop", () => {
    const where = first("flood-and-tower");
    expect(where.some((p) => "options" in p && p.options)).toBe(false);
  });
});

describe("a close that points to a side stop offers the choice (side-stop-handoff-choice)", () => {
  const story = JSON.parse(
    readFileSync("content/paths/whole-story.json", "utf8"),
  ) as {
    sessions: { id: string }[];
    sideStops: { id: string; after: string; title: string }[];
  };
  const said = JSON.parse(
    readFileSync("content/paths/narration/whole-story.json", "utf8"),
  ) as { stops: Record<string, { handoff?: string }> };
  const after = [...new Set(story.sideStops.map((x) => x.after))];
  const close = (stop: string, offers: boolean) =>
    stopScript({
      path: "whole-story",
      stop,
      arcEnds: false,
      last: false,
      offers,
      ideas: [],
    })?.[offers ? "where-next" : "stamp"] ?? [];

  it("waits for the reader's choice after the handoff, on every stop with a side stop", () => {
    expect(after.length).toBe(9);
    for (const stop of after) {
      const reflect = close(stop, true);
      expect(reflect.at(-1), stop).toMatchObject({ kind: "pause", wait: true });
      expect(reflect.at(-2)?.kind, stop).toBe("clip");
    }
  });
  it("words each of those handoffs as an offer, never a statement", () => {
    for (const stop of after) {
      const text = said.stops[stop]?.handoff ?? "";
      expect(text, stop).toMatch(/choose where to go next/i);
      expect(text, stop).toMatch(/go straight on/i);
    }
  });
  it("keeps the handoff off Reflect and the stamp slide where the stop offers a side stop", () => {
    for (const stop of after) {
      const script = stopScript({
        path: "whole-story",
        stop,
        arcEnds: false,
        last: false,
        offers: true,
        ideas: [],
      });
      const reflect = [...(script?.reflect ?? []), ...(script?.stamp ?? [])];
      expect(
        reflect.some(
          (p) =>
            p.kind === "clip" && p.src.split("?")[0].endsWith("--handoff.mp3"),
        ),
        stop,
      ).toBe(false);
    }
  });
  it("changes nothing on a stop with no side stop", () => {
    expect(close("flood-and-tower", false).at(-1)).toMatchObject({
      kind: "clip",
    });
  });

  it("offers the mode at the path's first checkpoint, said only to a reader who has chosen none (narration-quiz-invite-voice)", () => {
    const script = stopScript({
      path: "whole-story",
      stop: "in-the-beginning",
      arcEnds: false,
      last: false,
      ideas: [{ id: "good-world" }, { id: "garden-and-the-choice" }],
    })!;
    const offer = (step: string) =>
      script[step].filter((p) => p.kind === "clip" && p.unchosen);
    expect(offer("check-1")).toHaveLength(1);
    expect(offer("check-1")[0]).toMatchObject({
      text: expect.stringContaining("Scholar"),
    });
    // only the first checkpoint, and only the first stop
    expect(offer("check-2")).toHaveLength(0);
    const second = stopScript({
      path: "whole-story",
      stop: "flood-and-tower",
      arcEnds: false,
      last: false,
      ideas: [{ id: "noah-and-the-flood" }],
    })!;
    expect(second["check-1"].some((p) => p.kind === "clip" && p.unchosen)).toBe(
      false,
    );
  });
});
