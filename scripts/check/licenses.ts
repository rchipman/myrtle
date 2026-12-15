/**
 * Fails if any production dependency (direct or transitive) has a license outside
 * the allowlist, or if a direct dependency is missing from THIRD_PARTY_LICENSES.md.
 * Usage: npm run check:licenses
 */
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";

const ALLOWED = [
  "MIT",
  "ISC",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "0BSD",
  "CC0-1.0",
  "BlueOak-1.0.0",
  "OFL-1.1",
  "Unlicense",
];
/** Reviewed exceptions: package-name prefix → why it is acceptable. Keep in sync with THIRD_PARTY_LICENSES.md. */
const EXCEPTIONS: Record<string, string> = {
  "caniuse-lite":
    "CC-BY-4.0 browser-support data used by Next's build; attributed in THIRD_PARTY_LICENSES.md",
  "@img/sharp-":
    "libvips is LGPL-3.0, shipped as a separate dynamically loaded binary by Next's optional image optimiser",
};
const ROOT = join(import.meta.dirname, "../..");

type Node = {
  version?: string;
  path?: string;
  dependencies?: Record<string, Node>;
};
// In a worktree node_modules is a link to the main checkout's, and npm ls
// run here calls every package in it "extraneous" and fails. The installed
// tree is the main checkout's either way, so ask npm there.
const INSTALL = dirname(realpathSync(join(ROOT, "node_modules")));
const tree: Node = JSON.parse(
  execFileSync("npm", ["ls", "--omit=dev", "--all", "--json", "--long"], {
    cwd: INSTALL,
    encoding: "utf8",
    maxBuffer: 64 << 20,
  }),
);

const seen = new Map<string, string>();
(function walk(deps: Record<string, Node> = {}) {
  for (const [name, n] of Object.entries(deps)) {
    const key = `${name}@${n.version}`;
    if (seen.has(key) || !n.path) continue;
    const pkg = JSON.parse(readFileSync(join(n.path, "package.json"), "utf8"));
    seen.set(
      key,
      typeof pkg.license === "string"
        ? pkg.license
        : (pkg.license?.type ?? "UNKNOWN"),
    );
    walk(n.dependencies);
  }
})(tree.dependencies);

const ok = (expr: string) =>
  expr
    .replace(/[()]/g, "")
    .split(/\s+OR\s+/)
    .some((alt) =>
      alt.split(/\s+AND\s+/).every((l) => ALLOWED.includes(l.trim())),
    );
const excepted = (key: string) =>
  Object.keys(EXCEPTIONS).some((p) => key.startsWith(p));
const bad = [...seen].filter(([k, l]) => !ok(l) && !excepted(k));

const notice = readFileSync(join(ROOT, "THIRD_PARTY_LICENSES.md"), "utf8");
const direct = Object.keys(
  JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).dependencies ??
    {},
);
const undocumented = direct.filter((d) => !notice.includes(d));

for (const [k, l] of bad) console.log(`✗ ${k}: ${l} is not on the allowlist`);
for (const d of undocumented)
  console.log(
    `✗ ${d}: direct dependency not listed in THIRD_PARTY_LICENSES.md`,
  );
console.log(`${seen.size} production packages checked`);
if (bad.length || undocumented.length) process.exit(1);
