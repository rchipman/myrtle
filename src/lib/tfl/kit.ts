import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, type Item, type Status } from "./status";

/**
 * The TFL kit's checks as this project runs them (scripts/check/kit.json),
 * with their status.yaml item and the runs each has logged. Read by /tfl
 * and /tfl/kit (Rob, 2026-12-14).
 */
export type KitCheck = {
  id: string;
  name: string;
  item: string;
  command?: string;
  log?: string;
  does: string;
};
export type KitRun = {
  date: string;
  commit?: string;
  ok?: boolean;
  buildSeconds?: number;
  /** check:speed: slowest page of each kind, in ms */
  ms?: Record<string, number>;
  /** check:pages */
  kinds?: number;
  known?: number;
  new?: number;
  rules?: Record<string, number>;
  baselined?: boolean;
};

export function loadKit(s: Status) {
  const { checks } = JSON.parse(
    readFileSync(join(ROOT, "scripts/check/kit.json"), "utf8"),
  ) as { checks: KitCheck[] };
  return checks.map((c) => {
    const runs = c.log ? readRuns(c.log) : [];
    return {
      ...c,
      status: s.items.find((i) => i.id === c.item) as Item | undefined,
      runs,
      last: runs.at(-1),
    };
  });
}
export type Kit = ReturnType<typeof loadKit>;

function readRuns(log: string): KitRun[] {
  const p = join(ROOT, log);
  if (!existsSync(p)) return [];
  return readFileSync(p, "utf8")
    .split("\n")
    .filter((l) => l.trim())
    .flatMap((l) => {
      try {
        return [JSON.parse(l) as KitRun];
      } catch {
        return [];
      }
    });
}

/** One line for a run: what it measured or found. */
export function runSummary(r: KitRun): string {
  if (r.ms)
    return Object.entries(r.ms)
      .map(([k, ms]) => `${k} ${ms} ms`)
      .join(" · ");
  if (r.rules) {
    const rules = Object.entries(r.rules)
      .map(([k, n]) => `${k} ×${n}`)
      .join(", ");
    return [
      `${r.kinds} page kinds`,
      `${r.new ?? 0} new`,
      `${r.known ?? 0} known`,
      rules,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  return "";
}
