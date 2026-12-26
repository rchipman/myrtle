import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { narrationKeyIssues } from "../validate/narration-keys";

vi.mock("server-only", () => ({}));

describe("narration keys both ways (narration-pipeline-checks)", () => {
  it("the Whole Story voices no clip its stops don't play, and every idea clip's word light follows", async () => {
    const { pathReport } = await import("./narration-keys");
    const r = pathReport("whole-story");
    expect(r.unplayed).toEqual([]);
    expect(r.wordLight).toEqual([]);
  });

  it("every narrated path voices no clip its stops don't play, reads every lead-in, and its idea clips' word light follows (narration-polish-rollout)", async () => {
    const { readdirSync } = await import("node:fs");
    const { pathReport } = await import("./narration-keys");
    const paths = readdirSync("content/paths/narration")
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(/\.json$/, ""));
    expect(paths).toHaveLength(18);
    // a quote card that is also the See it verse can't be given a lead-in
    // (the card is silent): the only unread lead-ins allowed
    const silentCards = new Set([
      "christmas/no-room/Luke 2:4",
      "jesus-in-the-old-testament/the-first-promise/Gen 3:15",
      "jesus-in-the-old-testament/the-passover-lamb/Exod 12:13",
      "jesus-in-the-old-testament/in-the-wilderness/Num 21:8",
      "jesus-in-the-old-testament/a-prophet-like-moses/Deut 18:15",
      "jesus-in-the-old-testament/davids-son-on-davids-throne/2Sam 7:16",
      "jesus-in-the-old-testament/the-king-on-a-donkey/Zech 9:9",
      "the-exodus/let-my-people-go/Exod 12:13",
      "women-of-the-bible/priscilla-teaches/Rom 16:3-5",
    ]);
    for (const path of paths) {
      const r = pathReport(path);
      r.leadIns = r.leadIns
        .map((g) => ({
          ...g,
          unread: g.unread.filter(
            (v) => !silentCards.has(`${path}/${g.stop}/${v}`),
          ),
        }))
        .filter((g) => g.unread.length || g.unplaced.length);
      expect({ path, unplayed: r.unplayed }).toEqual({ path, unplayed: [] });
      expect({ path, leadIns: r.leadIns }).toEqual({ path, leadIns: [] });
      expect({ path, wordLight: r.wordLight }).toEqual({
        path,
        wordLight: [],
      });
    }
    // Reads every narrated path: 8 s alone, past 30 s in build:main's
    // coverage run on a busy Mac (release-2-to-main).
  }, 120_000);

  it("finds a voiced clip no stop plays", async () => {
    const { pathReport } = await import("./narration-keys");
    // the Whole Story's manifest with a lead-in take the script no longer
    // reads, as the old takes were
    const root = mkdtempSync(join(tmpdir(), "narration-keys-"));
    for (const dir of ["data/audio/narration", "content/paths/narration"])
      mkdirSync(join(root, dir), { recursive: true });
    const m = JSON.parse(
      readFileSync("data/audio/narration/whole-story.json", "utf8"),
    );
    m["flood-and-tower/lead-in-gen-11-4"] = {
      src: "/audio/paths/whole-story/flood-and-tower--lead-in-gen-11-4.mp3",
      hash: "x",
      ms: 3000,
      text: "An old take.",
    };
    writeFileSync(
      join(root, "data/audio/narration/whole-story.json"),
      JSON.stringify(m),
    );
    copyFileSync(
      "content/paths/narration/whole-story.json",
      join(root, "content/paths/narration/whole-story.json"),
    );
    expect(pathReport("whole-story", root).unplayed).toEqual([
      "flood-and-tower/lead-in-gen-11-4",
    ]);
  });

  it("counts an idea clip with no word timings as lighting nothing", async () => {
    const { matchedShare } = await import("./narration-keys");
    expect(matchedShare([], ["In", "the", "beginning"])).toBe(0);
    expect(matchedShare(["in", "the"], ["In", "the", "beginning"])).toBeCloseTo(
      2 / 3,
    );
  });

  it("validate fails on an unplayed clip and warns on a silent card or a word light that can't follow", () => {
    const issues = narrationKeyIssues([
      {
        path: "p",
        unplayed: ["s/lead-in-gen-1-1"],
        leadIns: [{ stop: "s", unread: ["Gen 1:2"], unplaced: ["Genesis"] }],
        wordLight: [{ key: "_idea/x", matched: 0.5 }],
      },
    ]);
    expect(issues.map((i) => [i.level, i.path])).toEqual([
      ["error", "s/lead-in-gen-1-1"],
      ["error", "stops.s.leadIns"],
      ["warning", "stops.s.leadIns"],
      ["warning", "_idea/x"],
    ]);
  });
});
