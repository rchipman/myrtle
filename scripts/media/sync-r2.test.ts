import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gitEnv } from "../check/media-tracked.mjs";
import {
  ENV_FILES,
  corsXml,
  dropResized,
  plan,
  uncommitted,
} from "./sync-r2.mjs";

describe("media:sync plan", () => {
  it("uploads new and changed files and never deletes", () => {
    const local = new Map([
      ["art/a.webp", "aaa"],
      ["art/b.webp", "bbb"],
      ["audio/c.mp3", "ccc"],
    ]);
    const remote = new Map([
      ["art/a.webp", "aaa"],
      ["art/b.webp", "old"],
      ["art/gone.webp", "zzz"],
    ]);
    expect(plan(local, remote)).toEqual({
      added: ["audio/c.mp3"],
      changed: ["art/b.webp"],
      onlyRemote: ["art/gone.webp"],
    });
  });

  it("clears the resizer's copies of replaced pictures, and owes only those that failed", async () => {
    const asked: string[] = [];
    const owed = await dropResized(
      "https://media.myrtlebible.org",
      ["art/a.webp", "art/b.webp", "art/c.webp", "art/seal.svg", "audio/x.mp3"],
      async (src: string) => {
        asked.push(src);
        if (src.endsWith("b.webp")) throw new Error("no answer");
      },
    );
    expect(asked).toEqual([
      "https://media.myrtlebible.org/art/a.webp",
      "https://media.myrtlebible.org/art/b.webp",
      "https://media.myrtlebible.org/art/c.webp",
    ]);
    expect(owed).toEqual(["art/b.webp"]);
  });

  it("reads settings in the order next build does", () => {
    // first to set a name wins (process.loadEnvFile never overwrites)
    expect(ENV_FILES).toEqual([
      ".env.production.local",
      ".env.local",
      ".env.production",
      ".env",
    ]);
  });

  it("lets the site read the files from script and by range", () => {
    const xml = corsXml(["https://myrtlebible.org"]);
    expect(xml).toContain(
      "<AllowedOrigin>https://myrtlebible.org</AllowedOrigin>",
    );
    expect(xml).toContain("<AllowedHeader>Range</AllowedHeader>");
    expect(xml).not.toContain("PUT");
  });
});

describe("media:sync sends only what git has", () => {
  const repo = () => {
    const root = mkdtempSync(join(tmpdir(), "sync-"));
    // gitEnv: under a git hook (pre-push runs the tests) GIT_DIR names the
    // real repo, and git init would set core.bare on it
    const git = (...a: string[]) =>
      execFileSync("git", ["-C", root, ...a], {
        encoding: "utf8",
        env: gitEnv() as NodeJS.ProcessEnv,
      });
    git("init", "-q");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "t");
    mkdirSync(join(root, "public/audio/paths"), { recursive: true });
    mkdirSync(join(root, "public/art"), { recursive: true });
    writeFileSync(join(root, "public/audio/paths/a.mp3"), "first take");
    writeFileSync(join(root, "public/art/b.webp"), "picture");
    git("add", "-A");
    git("commit", "-q", "-m", "media");
    return { root, git };
  };

  it("finds nothing when the folders are as committed", () => {
    expect(uncommitted(repo().root)).toEqual([]);
  });

  it("finds a changed take, a new file and an ignored one", () => {
    const { root } = repo();
    writeFileSync(join(root, "public/audio/paths/a.mp3"), "second take");
    writeFileSync(join(root, "public/art/new.webp"), "unfinished");
    writeFileSync(join(root, ".git/info/exclude"), "/public/audio/x.mp3\n");
    writeFileSync(join(root, "public/audio/x.mp3"), "excluded");
    writeFileSync(join(root, "public/art/.DS_Store"), "");
    // a deletion sends nothing
    rmSync(join(root, "public/art/b.webp"));
    expect(uncommitted(root).sort()).toEqual([
      "public/art/new.webp",
      "public/audio/paths/a.mp3",
      "public/audio/x.mp3",
    ]);
  });

  it("refuses folders linked from another checkout", () => {
    const { root } = repo();
    const other = mkdtempSync(join(tmpdir(), "other-"));
    rmSync(join(root, "public/art"), { recursive: true });
    symlinkSync(other, join(root, "public/art"));
    expect(uncommitted(root)).toEqual([
      "public/art (a link to another checkout)",
    ]);
  });
});
