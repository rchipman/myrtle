#!/usr/bin/env node
// Nothing a page names ships untracked (media-tracked-check): every picture
// under public/art and clip under public/audio that content (content/**) or
// data (data/**/*.json: the narration manifests, the name clips, the beds)
// names is in git's index. Slim worktrees list /public/art and /public/audio
// in the repo's shared .git/info/exclude, so `git add -A` silently skips a
// new file in any checkout, and the deploy 404s (257 Whole Story clips nearly
// shipped missing). Staged counts as tracked: `git add -f` is the fix.
//
//   node scripts/check/media-tracked.mjs        (pre-commit and validate run it)
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const MEDIA =
  /(?<![\w.-])\/(?:art|audio)\/[^\s"'()<>\\]+?\.(?:webp|jpe?g|png|gif|avif|svg|mp3|m4a|ogg|wav)\b/gi;

/** Every /art/… and /audio/… file named in this text, as a public/ path. */
export function namedMedia(text) {
  return [...new Set(text.match(MEDIA) ?? [])].map((p) => `public${p}`);
}

/**
 * The environment for a git run in `root`, without the GIT_DIR, GIT_INDEX_FILE
 * and the like a git hook sets: with them, git acts on the hook's repo
 * whatever the cwd (a test's `git init` once set core.bare on the real one).
 */
export const gitEnv = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")),
  );

function files(dir, keep) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? files(p, keep) : keep(e.name) ? [p] : [];
  });
}

/**
 * Named media git isn't tracking: `{ file, named }`, where `named` is the
 * content or data file that names it, and `missing` when it isn't on disk.
 */
export function untrackedMedia(root = process.cwd()) {
  const tracked = new Set(
    execFileSync(
      "git",
      ["ls-files", "-z", "--", "public/art", "public/audio"],
      {
        cwd: root,
        env: gitEnv(),
        encoding: "utf8",
        maxBuffer: 1 << 28,
      },
    )
      .split("\0")
      .filter(Boolean),
  );
  const namers = [
    ...files(join(root, "content"), (n) => /\.(json|md|mdx|ya?ml)$/.test(n)),
    ...files(join(root, "data"), (n) => n.endsWith(".json")),
  ];
  const out = new Map();
  for (const f of namers)
    for (const file of namedMedia(readFileSync(f, "utf8")))
      if (!tracked.has(file) && !out.has(file))
        out.set(file, {
          file,
          named: f.slice(root.length + 1),
          missing: !existsSync(join(root, file)),
        });
  return [...out.values()];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const bad = untrackedMedia();
  if (bad.length) {
    console.error(
      `media-tracked: ${bad.length} picture(s) or clip(s) named by content aren't in git (the shared exclude skips them in git add -A):`,
    );
    for (const b of bad.slice(0, 40))
      console.error(
        `  ${b.file}  (named in ${b.named}${b.missing ? "; not on disk either" : ""})`,
      );
    const add = bad.filter((b) => !b.missing).map((b) => b.file);
    if (add.length)
      console.error(
        `fix: git add -f ${add.slice(0, 40).join(" ")}${add.length > 40 ? " …" : ""}`,
      );
    process.exit(1);
  }
  console.log("media-tracked: every picture and clip content names is in git.");
}
