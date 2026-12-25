import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gitEnv } from "../check/media-tracked.mjs";
import { blobId, stale } from "./clip-versions.mjs";

describe("clip-versions: a clip's version is its audio's bytes", () => {
  it("is git's blob id for the file", () => {
    const f = join(mkdtempSync(join(tmpdir(), "clipv-")), "a.mp3");
    writeFileSync(f, Buffer.from([0, 1, 2, 255, 10, 13]));
    const git = execFileSync("git", ["hash-object", f], {
      encoding: "utf8",
      env: gitEnv() as NodeJS.ProcessEnv,
    }).trim();
    expect(blobId(Buffer.from([0, 1, 2, 255, 10, 13]))).toBe(git);
  });

  it("finds a clip voiced again with the same words", () => {
    const old = blobId(Buffer.from("first take"));
    const now = blobId(Buffer.from("second take"));
    const m = {
      "stop/welcome": {
        src: "/audio/paths/p/stop--welcome.mp3",
        hash: "same-words",
        v: old.slice(0, 12),
      },
    };
    expect(stale("p.json", m, () => old)).toEqual([]);
    expect(stale("p.json", m, () => now)).toEqual(["p.json: stop/welcome"]);
  });
});
