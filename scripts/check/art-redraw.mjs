#!/usr/bin/env node
// A redrawn picture takes a new file name (redrawn-art-new-name): a picture
// changed in place keeps its URL, so browsers (_next/image, max-age 4 h) and
// the media host's cache go on serving the old one. A commit that changes (not
// adds) an image under public/art is refused unless its message has a line
// `art-in-place: <why>`; the fix is to save the new picture as -v2, -v3, and
// point its art keys at it.
//
//   node scripts/check/art-redraw.mjs <commit-message-file>   (commit-msg hook)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const IMAGE = /^public\/art\/.+\.(?:webp|jpe?g|png|gif|avif)$/i;
const WHY = /^art-in-place:\s*\S/m;

/** The images a commit changes in place, from `git diff --name-status` text. */
export function changedInPlace(nameStatus) {
  return nameStatus
    .split("\n")
    .map((l) => l.split("\t"))
    .filter(([s, f]) => (s === "M" || s === "T") && IMAGE.test(f ?? ""))
    .map(([, f]) => f);
}

/** Null if the commit is fine, else the refusal text. */
export function refusal(nameStatus, message) {
  const files = changedInPlace(nameStatus);
  if (!files.length || WHY.test(message)) return null;
  return [
    "commit-msg: these pictures change in place, so browsers and the media host keep serving the old one:",
    ...files.map((f) => `  ${f}`),
    "Save the redraw under a new name (the-name-v2.webp), point its art keys at it, and drop the old file.",
    "If it really must keep its name, add a line to the message: art-in-place: <why>",
  ].join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const staged = execFileSync(
    "git",
    [
      "-c",
      "core.quotePath=false",
      "diff",
      "--cached",
      "--name-status",
      "--no-renames",
      "--",
      "public/art",
    ],
    { encoding: "utf8" },
  );
  const out = refusal(staged, readFileSync(process.argv[2], "utf8"));
  if (out) {
    console.error(out);
    process.exit(1);
  }
}
