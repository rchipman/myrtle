/**
 * Dead-link check for every source URL in content/sources.json. Runs on a
 * schedule in CI (not on every push: other sites' outages shouldn't block work).
 * Usage: npm run check:links
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const sources: Array<{ id: string; url: string }> = JSON.parse(
  readFileSync(join(import.meta.dirname, "../../content/sources.json"), "utf8"),
);

async function check(url: string): Promise<string | null> {
  for (const method of ["HEAD", "GET"]) {
    try {
      const r = await fetch(url, {
        method,
        redirect: "follow",
        signal: AbortSignal.timeout(20_000),
        headers: { "user-agent": "Myrtle link checker" },
      });
      if (r.ok) return null;
      if (method === "GET") return `HTTP ${r.status}`;
    } catch (e) {
      if (method === "GET") return (e as Error).message;
    }
  }
  return "unreachable";
}

const results = await Promise.all(
  sources.map(async (s) => [s, await check(s.url)] as const),
);
const broken = results.filter(([, err]) => err);
for (const [s, err] of broken) console.log(`✗ ${s.id}: ${s.url} (${err})`);
console.log(`${results.length} links checked, ${broken.length} broken`);
if (broken.length) process.exit(1);
