import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { gitEnv, namedMedia, untrackedMedia } from "./media-tracked.mjs";

/** A repo whose shared exclude skips public/art and public/audio, as slim
 * worktrees leave it. */
function repo() {
  const root = mkdtempSync(join(tmpdir(), "media-tracked-"));
  const git = (...a: string[]) =>
    // gitEnv: under a git hook (pre-push runs the tests) GIT_DIR names the
    // real repo, and git would act on it, not this one
    execFileSync("git", a, {
      cwd: root,
      stdio: "pipe",
      env: gitEnv() as NodeJS.ProcessEnv,
    });
  git("init", "-q");
  writeFileSync(
    join(root, ".git/info/exclude"),
    "/public/art\n/public/audio\n",
  );
  const put = (file: string, text = "x") => {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  return { root, git, put };
}

describe("media named by content is in git (media-tracked-check)", () => {
  it("finds a picture content names that git add -A skipped, until it's added with -f", () => {
    const { root, git, put } = repo();
    put("public/art/ideas/new.webp");
    put("content/books/ruth/ideas/a.json", '{"src": "/art/ideas/new.webp"}');
    git("add", "-A");
    expect(untrackedMedia(root)).toEqual([
      {
        file: "public/art/ideas/new.webp",
        named: "content/books/ruth/ideas/a.json",
        missing: false,
      },
    ]);
    git("add", "-f", "public/art/ideas/new.webp");
    expect(untrackedMedia(root)).toEqual([]);
  });

  it("finds a clip a narration manifest names, and one not on disk at all", () => {
    const { root, git, put } = repo();
    put("public/audio/paths/p/a--recap.mp3");
    put(
      "data/audio/narration/p.json",
      JSON.stringify({
        "a/recap": { src: "/audio/paths/p/a--recap.mp3" },
        "a/gone": { src: "/audio/paths/p/a--gone.mp3" },
      }),
    );
    git("add", "-A");
    expect(untrackedMedia(root).map((b) => [b.file, b.missing])).toEqual([
      ["public/audio/paths/p/a--recap.mp3", false],
      ["public/audio/paths/p/a--gone.mp3", true],
    ]);
  });

  it("reads the naming files as staged for a commit, not as edited since", () => {
    const { root, git, put } = repo();
    put("public/art/a.webp");
    put("content/x.json", '{"src": "/art/a.webp"}');
    git("add", "-A");
    // the name taken out of the working copy only: the commit still has it
    put("content/x.json", "{}");
    expect(untrackedMedia(root, { staged: true })).toHaveLength(1);
    expect(untrackedMedia(root)).toEqual([]);
  });

  it("reads the index it is given, as git commit -a's hook has it", () => {
    const { root, git, put } = repo();
    put("content/x.json", "{}");
    git("add", "-A");
    git(
      "-c",
      "user.email=t@example.com",
      "-c",
      "user.name=t",
      "commit",
      "-qm",
      "x",
    );
    // commit -a: the edit naming an untracked clip is only in a temporary index
    put("content/x.json", '{"src": "/audio/new.mp3"}');
    const index = join(root, ".git/index.commit-a");
    execFileSync("cp", [join(root, ".git/index"), index]);
    execFileSync("git", ["add", "content/x.json"], {
      cwd: root,
      env: {
        ...gitEnv(),
        GIT_INDEX_FILE: index,
      } as unknown as NodeJS.ProcessEnv,
    });
    expect(untrackedMedia(root, { staged: true })).toEqual([]);
    expect(
      untrackedMedia(root, { staged: true, index }).map((b) => b.file),
    ).toEqual(["public/audio/new.mp3"]);
  });

  it("--add stages every named file on disk past the exclude", () => {
    const { root, git, put } = repo();
    put("public/audio/a.mp3");
    put("public/art/b.webp");
    put("data/m.json", '["/audio/a.mp3", "/art/b.webp"]');
    git("add", "-A");
    execFileSync("node", [join(__dirname, "media-tracked.mjs"), "--add"], {
      cwd: root,
      env: gitEnv() as NodeJS.ProcessEnv,
      stdio: "pipe",
    });
    expect(untrackedMedia(root, { staged: true })).toEqual([]);
  });

  it("reads only paths that start at /art or /audio", () => {
    expect(
      namedMedia(
        '"/art/a.webp" docs/art/b.png https://media.example.org/audio/c.mp3 (/audio/d.mp3)',
      ),
    ).toEqual(["public/art/a.webp", "public/audio/d.mp3"]);
  });
});
