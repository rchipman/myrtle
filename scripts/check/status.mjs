/**
 * npm run check:status: Myrtle's status.yaml, kept in the studio repo
 * (products/myrtle, .tfl-kit.json statusDir), parses and follows the format's rules
 * (the studio's own kit/status-lib.mjs, beside status.yaml: it reads hub
 * files, so no vendored copy can match it), and every mock and idea
 * under /tfl is tied to an open item until it is retired into the design
 * system (Rob, 2026-12-13), Myrtle's own rule. Run by the pre-commit hook and
 * npm run check.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const KIT = JSON.parse(readFileSync(join(ROOT, ".tfl-kit.json"), "utf8"));
const DIR = KIT.statusDir.replace(/^~(?=\/)/, homedir());
// statusDir is <studio>/products/myrtle, so the studio is two folders up.
const { isOpen, loadStatus, validate } = await import(
  pathToFileURL(join(DIR, "../../kit/status-lib.mjs")).href
);
const TRIALS = ["mocks", "ideas"];
const refersTo = (i, href) => i.ref === href || !!i.ref?.startsWith(href + "#");

/** Mocks and ideas never drift: each folder has an open item, and goes once it is settled. */
function trials(s) {
  const p = [];
  const items = s.items ?? [];
  for (const kind of TRIALS) {
    const dir = join(ROOT, "src/app/tfl", kind);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).filter((n) =>
      statSync(join(dir, n)).isDirectory(),
    )) {
      const href = `/tfl/${kind}/${name}`;
      if (items.some((i) => isOpen(i) && refersTo(i, href))) continue;
      p.push(
        items.some((i) => !isOpen(i) && refersTo(i, href))
          ? `${href} is settled in status.yaml: move what was approved into /tfl/design-system and delete src/app/tfl/${kind}/${name}`
          : `${href} has no open item in status.yaml: add one that waits on rob (state: review) with ref: ${href}`,
      );
    }
  }
  for (const i of items.filter(isOpen)) {
    const m = i.ref?.match(/^\/tfl\/(mocks|ideas)\/([a-z0-9-]+)/);
    if (m && !existsSync(join(ROOT, "src/app/tfl", m[1], m[2])))
      p.push(`item ${i.id}: ref ${i.ref} has no folder under src/app/tfl`);
  }
  return p;
}

let s;
let problems;
try {
  s = loadStatus(join(DIR, "status.yaml"));
  problems = [
    ...validate(s, { requestsDir: join(DIR, "requests") }),
    ...trials(s),
  ];
} catch (e) {
  problems = [`${join(DIR, "status.yaml")} does not parse: ${e.message}`];
}
if (problems.length) {
  console.error(`status: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
const open = s.items.filter(isOpen);
console.log(
  `status: ${s.items.length} items, ${open.length} open, ${open.filter((i) => i.waitingOn === "rob").length} waiting on Rob.`,
);
