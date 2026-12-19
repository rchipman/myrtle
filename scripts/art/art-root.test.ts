import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { artPath, artRoot, candidatesDir, dataPath } from "./art-root.mjs";
import { buildManifest, check, dataFiles, namedArtPaths } from "./manifest.mjs";

let tmp: string;
let data: string;
let repo: string;
let env: Record<string, string>;
const put = (file: string, body = "x") => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, body);
};

beforeEach(() => {
  tmp = mkdtempSync(path.join(os.tmpdir(), "art-root-"));
  data = path.join(tmp, "data");
  repo = path.join(tmp, "repo");
  env = { MYRTLE_DATA: data };
});
afterEach(() => rmSync(tmp, { recursive: true, force: true }));

describe("artRoot", () => {
  it("takes MYRTLE_DATA, else Application Support", () => {
    expect(artRoot(env)).toBe(data);
    expect(artRoot({})).toBe(
      path.join(os.homedir(), "Library", "Application Support", "myrtle"),
    );
    expect(candidatesDir(env)).toBe(path.join(data, "art", "candidates"));
  });
});

describe("artPath", () => {
  it("prefers the data root's copy", () => {
    put(path.join(data, "art/reference/a.png"));
    put(path.join(repo, "docs/art/reference/a.png"));
    expect(artPath("docs/art/reference/a.png", env, repo)).toBe(
      path.join(data, "art/reference/a.png"),
    );
  });
  it("falls back to the repo when the data root lacks it", () => {
    put(path.join(repo, "docs/art/reference/b.png"));
    expect(artPath("docs/art/reference/b.png", env, repo)).toBe(
      path.join(repo, "docs/art/reference/b.png"),
    );
  });
  it("leaves other and absolute paths alone", () => {
    expect(dataPath("public/art/x.webp", env)).toBeNull();
    expect(artPath("public/art/x.webp", env, repo)).toBe(
      path.join(repo, "public/art/x.webp"),
    );
    expect(artPath("/abs/x.png", env, repo)).toBe("/abs/x.png");
    expect(dataPath("./docs/art/scenes/s.png", env)).toBe(
      path.join(data, "art/scenes/s.png"),
    );
  });
});

describe("manifest", () => {
  it("finds docs/art strings at any depth", () => {
    const named = namedArtPaths({
      references: ["docs/art/reference/a.png"],
      figures: { x: { refs: ["docs/art/reference/b.png"], subject: "docs" } },
      portraits: [{ source: "docs/art/reference/a.png" }],
    });
    expect([...named].sort()).toEqual([
      "docs/art/reference/a.png",
      "docs/art/reference/b.png",
    ]);
  });
  it("lists the data root without candidates, with sizes and hashes", () => {
    put(path.join(data, "art/reference/a.png"), "abc");
    put(path.join(data, "art/candidates/c.png"));
    put(path.join(data, "art/.DS_Store"));
    expect(dataFiles(path.join(data, "art"))).toEqual([
      "docs/art/reference/a.png",
    ]);
    put(path.join(data, "art/candidates/named.png"));
    expect(
      dataFiles(
        path.join(data, "art"),
        new Set(["docs/art/candidates/named.png"]),
      ),
    ).toEqual(["docs/art/candidates/named.png", "docs/art/reference/a.png"]);
    const m = buildManifest(env);
    expect(m.files).toEqual([
      {
        path: "docs/art/reference/a.png",
        bytes: 3,
        sha256:
          "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
      },
    ]);
  });
  it("--check passes when everything resolves and matches", () => {
    put(path.join(data, "art/reference/a.png"), "abc");
    put(path.join(repo, "docs/art/reference/old.png"));
    const named = new Set([
      "docs/art/reference/a.png",
      "docs/art/reference/old.png",
    ]);
    expect(
      check({ named, manifest: buildManifest(env), env, root: repo }),
    ).toEqual([]);
  });
  it("--check names missing art and a stale manifest", () => {
    put(path.join(data, "art/reference/a.png"), "abc");
    const manifest = buildManifest(env);
    put(path.join(data, "art/reference/a.png"), "xyz"); // same size
    put(path.join(data, "art/scenes/new.png"));
    manifest.files.push({
      path: "docs/art/reference/gone.png",
      bytes: 1,
      sha256: "",
    });
    const errs = check({
      named: new Set(["docs/art/reference/nowhere.png"]),
      manifest,
      env,
      root: repo,
    }).join("\n");
    expect(errs).toMatch(/nowhere\.png: on neither/);
    expect(errs).toMatch(/a\.png: its contents differ/);
    expect(errs).toMatch(/new\.png: on the data root, missing from/);
    expect(errs).toMatch(/gone\.png: in .*missing from the data root/);
  });
});
