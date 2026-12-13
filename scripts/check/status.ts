/**
 * npm run check:status: status.yaml parses and follows the rules in
 * src/lib/tfl/status.ts (states, streams, milestones, done dates, asks), and
 * every mock and idea under /tfl is tied to an open item until it is retired
 * into the design system. Run by the pre-commit hook and npm run check.
 */
import { loadStatus, validate } from "../../src/lib/tfl/status";

let problems: string[];
try {
  problems = validate(loadStatus());
} catch (e) {
  problems = [`status.yaml does not parse: ${(e as Error).message}`];
}
if (problems.length) {
  console.error(`status: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
const s = loadStatus();
console.log(
  `status: ${s.items.length} items, ${s.items.filter((i) => i.state !== "done").length} open, ${s.items.filter((i) => i.waitingOn === "rob" && i.state !== "done").length} waiting on Rob.`,
);
