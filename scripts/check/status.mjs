/**
 * npm run check:status: status.yaml parses and follows the format's rules
 * (scripts/tfl-kit/status-lib.mjs, from the TFL kit), and every mock and idea
 * under /tfl is tied to an open item until it is retired into the design
 * system (Rob, 2026-12-13), Myrtle's own rule. Run by the pre-commit hook and
 * npm run check.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { isOpen, loadStatus, validate } from "../tfl-kit/status-lib.mjs";

const ROOT = process.cwd();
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
  s = loadStatus(join(ROOT, "status.yaml"));
  problems = [
    ...validate(s, { requestsDir: join(ROOT, "docs/requests") }),
    ...trials(s),
  ];
} catch (e) {
  problems = [`status.yaml does not parse: ${e.message}`];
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
