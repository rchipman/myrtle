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
import { join, resolve } from "node:path";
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

// the index to read, when it isn't the repo's own: `git commit -a` hands its
// hooks a temporary one (GIT_INDEX_FILE), which gitEnv leaves out
// (release-2-review-code, Low 6)
const envFor = (index) =>
  index ? { ...gitEnv(), GIT_INDEX_FILE: index } : gitEnv();

const git = (root, args, input, index) =>
  execFileSync("git", args, {
    cwd: root,
    env: envFor(index),
    input,
    encoding: "utf8",
    maxBuffer: 1 << 30,
  });

const NAMER = /^(?:content\/.+\.(?:json|md|mdx|ya?ml)|data\/.+\.json)$/;

/**
 * The files that may name media and their text: from the working tree, or
 * with `staged`, as the index holds them (what a commit will contain, so an
 * unstaged edit neither hides a broken name nor blocks a good commit).
 */
function namers(root, staged, index) {
  if (!staged)
    return [
      ...files(join(root, "content"), (n) => /\.(json|md|mdx|ya?ml)$/.test(n)),
      ...files(join(root, "data"), (n) => n.endsWith(".json")),
    ].map((f) => ({
      name: f.slice(root.length + 1),
      text: () => readFileSync(f, "utf8"),
    }));
  const names = git(
    root,
    ["ls-files", "-z", "--", "content", "data"],
    undefined,
    index,
  )
    .split("\0")
    .filter((n) => NAMER.test(n));
  // one cat-file run for them all: "<sha> blob <size>\n<bytes>\n" each
  const out = Buffer.from(
    execFileSync("git", ["cat-file", "--batch"], {
      cwd: root,
      env: envFor(index),
      input: names.map((n) => `:${n}`).join("\n") + "\n",
      maxBuffer: 1 << 30,
    }),
  );
  const list = [];
  let at = 0;
  for (const name of names) {
    const nl = out.indexOf(10, at);
    const head = out.subarray(at, nl).toString();
    const size = Number(head.split(" ")[2]);
    at = nl + 1;
    if (!/ blob \d+$/.test(head)) continue;
    const text = out.subarray(at, at + size).toString("utf8");
    at += size + 1;
    list.push({ name, text: () => text });
  }
  return list;
}

/**
 * Named media git isn't tracking: `{ file, named }`, where `named` is the
 * content or data file that names it, and `missing` when it isn't on disk.
 * `staged`: read the naming files as the index holds them (pre-commit);
 * `index`: that index's file, when it isn't the repo's own.
 * @param {string} [root]
 * @param {{ staged?: boolean, index?: string }} [opts]
 */
export function untrackedMedia(
  root = process.cwd(),
  { staged = false, index = undefined } = {},
) {
  const tracked = new Set(
    git(
      root,
      ["ls-files", "-z", "--", "public/art", "public/audio"],
      undefined,
      index,
    )
      .split("\0")
      .filter(Boolean),
  );
  const out = new Map();
  for (const f of namers(root, staged, index))
    for (const file of namedMedia(f.text()))
      if (!tracked.has(file) && !out.has(file))
        out.set(file, {
          file,
          named: f.name,
          missing: !existsSync(join(root, file)),
        });
  return [...out.values()];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const staged = args.includes("--staged");
  // under the hook, the index the commit is made from (a relative path is
  // the hook's own working directory's)
  const index =
    staged && process.env.GIT_INDEX_FILE
      ? resolve(process.env.GIT_INDEX_FILE)
      : undefined;
  const bad = untrackedMedia(process.cwd(), { staged, index });
  const add = bad.filter((b) => !b.missing).map((b) => b.file);
  if (args.includes("--add") && add.length) {
    // the fix, run: every named file on disk, forced past the exclude
    git(process.cwd(), ["add", "-f", "--pathspec-from-file=-"], add.join("\n"));
    console.log(`media-tracked: staged ${add.length} with git add -f.`);
    process.exit(bad.length > add.length ? 1 : 0);
  }
  if (bad.length) {
    console.error(
      `media-tracked: ${bad.length} picture(s) or clip(s) named by content aren't in git (the shared exclude skips them in git add -A):`,
    );
    for (const b of bad.slice(0, 40))
      console.error(
        `  ${b.file}  (named in ${b.named}${b.missing ? "; not on disk either" : ""})`,
      );
    if (bad.length > 40) console.error(`  and ${bad.length - 40} more`);
    if (add.length)
      console.error(
        `fix: node scripts/check/media-tracked.mjs --add  (git add -f on the ${add.length} on disk)`,
      );
    process.exit(1);
  }
  console.log("media-tracked: every picture and clip content names is in git.");
}
