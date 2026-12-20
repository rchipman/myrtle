/**
 * tfl-kit check results (kit-honest-results, from the 2026-12-18 kit review):
 * every check has three answers, never a green that means "nothing looked".
 *
 *   0  pass, or switched off with a reason
 *   1  fail
 *   3  not set up: nothing to check (no rules, no pages, no tests, a tool
 *      missing). Hooks run `node check || exit 1`, so 3 stops a commit like a
 *      failure, until the repo sets the check up or switches it off in
 *      .tfl-kit.json with a reason:
 *
 *        "off": { "check:tech-docs": "no source a page could name yet" }
 *
 * Plain Node, no project imports. Vendored beside the checks that use it.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const PASS = 0;
export const FAIL = 1;
export const NOT_SET_UP = 3;

/** The repo's off reasons: { "check:x": "why" }, {} when none or unreadable. */
export function offReasons(root) {
  try {
    const off = JSON.parse(readFileSync(join(root, ".tfl-kit.json"), "utf8")).off;
    return off && typeof off === "object" ? off : {};
  } catch {
    return {};
  }
}

/**
 * Pure: what a check with nothing to check answers. An off entry needs a
 * reason of a few words; a bare true or "" is not one.
 * { code, line, to: "out" | "err" }.
 */
export function notSetUp({ name, how, off = {} }) {
  const why = typeof off[name] === "string" ? off[name].trim() : "";
  if (why.length >= 5) return { code: PASS, line: `${name}: off, ${why}`, to: "out" };
  const bad = off[name] !== undefined ? ` (its off entry needs a reason in words, not ${JSON.stringify(off[name])})` : "";
  return {
    code: NOT_SET_UP,
    to: "err",
    line: `${name}: not set up${bad}. ${how}\n  Set it up, or switch it off with a reason in .tfl-kit.json: "off": { "${name}": "<why>" }`,
  };
}

/** Shell: print the answer and exit with its code. */
export function exitNotSetUp(root, name, how) {
  const r = notSetUp({ name, how, off: offReasons(root) });
  (r.to === "out" ? console.log : console.error)(r.line);
  process.exit(r.code);
}
