/**
 * No narrator clip ends in the voice model's burst of static
 * (narration-clip-tail-static): every mp3 under public/audio/paths,
 * public/audio/dives (dive-narration) and public/audio/names is judged by staticTail (scripts/audio/narration-clip.mjs).
 * A clip's verdict is kept by its content hash, so a run decodes only new or
 * changed clips; the first run decodes them all (a few minutes).
 * Fix one with: npm run audio:clip-tails -- <path id> (or --all).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import type { Issue } from "../../src/lib/content/load";
import { CLIP_RATE, staticTail } from "../audio/narration-clip.mjs";

const DIRS = ["public/audio/paths", "public/audio/dives", "public/audio/names"];

function mp3s(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? mp3s(join(dir, e.name))
      : e.name.endsWith(".mp3")
        ? [join(dir, e.name)]
        : [],
  );
}

export function checkClipTails(root = process.cwd()): Issue[] {
  const cacheFile = join(root, "node_modules/.cache/myrtle/clip-tails.json");
  let cache: Record<string, boolean> = {};
  try {
    cache = JSON.parse(readFileSync(cacheFile, "utf8"));
  } catch {}
  const seen: Record<string, boolean> = {};
  const issues: Issue[] = [];
  for (const file of DIRS.flatMap((d) => mp3s(join(root, d)))) {
    const bytes = readFileSync(file);
    const hash = createHash("sha1").update(bytes).digest("hex");
    let bad = cache[hash];
    if (bad === undefined) {
      let pcm: Buffer;
      try {
        pcm = execFileSync(
          "ffmpeg",
          ["-v", "error", "-i", file, "-f", "s16le", "-ac", "1"].concat([
            "-ar",
            String(CLIP_RATE),
            "-",
          ]),
          { maxBuffer: 1 << 28 },
        );
      } catch (e) {
        // no decoder on this machine (a fresh CI runner): say so, don't fail
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
        issues.push({
          level: "warning",
          file: "public/audio",
          message:
            "clip tails not checked: ffmpeg isn't installed (brew install ffmpeg)",
        });
        return issues;
      }
      bad = staticTail(
        new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1),
      ) as boolean;
    }
    seen[hash] = bad;
    if (bad)
      issues.push({
        level: "error",
        file: relative(root, file),
        message:
          "ends in a burst of static: npm run audio:clip-tails -- <path id>",
      });
  }
  try {
    mkdirSync(dirname(cacheFile), { recursive: true });
    writeFileSync(cacheFile, JSON.stringify(seen));
  } catch {}
  return issues;
}

if (import.meta.filename === process.argv[1]) {
  const issues = checkClipTails();
  const bad = issues.filter((i) => i.level === "error");
  for (const i of issues)
    console.log(`${i.level === "error" ? "✗" : "!"} ${i.file}: ${i.message}`);
  console.log(`clip tails: ${bad.length} clip(s) end in static`);
  if (bad.length) process.exit(1);
}
