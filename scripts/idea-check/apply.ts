/**
 * Apply the key-idea check (idea-check-apply). The findings live in
 * docs/idea-check/<book>.json; this tool feeds them to the writer, records
 * what was done with each, runs the mechanical checks on the edits and reruns
 * the README totals.
 *
 *   npm run idea-check -- list --pass 1 [--book exodus]     open findings, with the text as it is now
 *   npm run idea-check -- mark <book>/<idea>#<key> --pass 1 --action fixed|kept|stale --note "..."
 *   npm run idea-check -- verify <book>/<idea>#<key> --pass 1 --ok|--fail --by sonnet --note "..."
 *   npm run idea-check -- mech --base <rev> [--no-qwen] [--pass n] checks every idea changed since rev
 *   npm run idea-check -- totals                             rewrites the README totals with what is still open
 *
 * Passes (the item's order): 1 scripture fixes and inaccurate statements,
 * 2 wrong labels, 3 weak or wrong sources, 4 small scripture notes,
 * 5 unsourced statements (waits for idea-inline-sources).
 *
 * A finding's key is s<n> (its scripture[n]) or o<n> (its outside[n]). What
 * was done goes on the finding as resolved[pass] = { action, note, by, at,
 * verified }. It stops counting as open once verified.ok is true.
 *
 * Stale findings: the check recorded the commit it read (<book>.json
 * "commit"). A finding whose field has changed since that commit is shown as
 * possibly stale, so the writer reads it against the current text first.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "docs/idea-check";
const IDEAS = (book: string) => `content/books/${book}/ideas`;

type Resolution = {
  action: "fixed" | "kept" | "stale";
  note: string;
  by: string;
  at: string;
  verified?: { ok: boolean; by: string; note: string; at: string };
};
type Scripture = {
  kind: "fix" | "small";
  where: string;
  text?: string;
  issue: string;
  suggestedFix?: string;
  resolved?: Record<string, Resolution>;
};
type Outside = {
  where: string;
  statement: string;
  claim: number | null;
  sourced: boolean;
  assessment: string;
  labelOk: boolean;
  sourceFit: string;
  note?: string;
  suggestedSource?: unknown;
  suggestedSourceExistingId?: string | null;
  resolved?: Record<string, Resolution>;
};
type IdeaFindings = {
  id: string;
  title: string;
  scripture: Scripture[];
  outside: Outside[];
};
type BookFindings = {
  book: string;
  checked: string;
  commit: string;
  ideas: IdeaFindings[];
};
type Finding = (Scripture | Outside) & { key: string };

export const PASS_NAMES: Record<number, string> = {
  1: "scripture fixes and inaccurate statements",
  2: "wrongly labelled statements",
  3: "weak or wrong sources",
  4: "small scripture notes",
  5: "unsourced statements",
};

/** The passes a finding belongs to. */
export function passesOf(f: Finding): number[] {
  if ("kind" in f) return [f.kind === "fix" ? 1 : 4];
  const o = f as Outside;
  const p: number[] = [];
  if (o.assessment === "inaccurate") p.push(1);
  if (o.labelOk === false) p.push(2);
  if (o.sourceFit === "weak" || o.sourceFit === "wrong") p.push(3);
  if (o.sourced === false) p.push(5);
  return p;
}

export const isOpen = (f: Finding, pass: number) =>
  passesOf(f).includes(pass) && !f.resolved?.[pass]?.verified?.ok;

const findingsOf = (i: IdeaFindings): Finding[] => [
  ...i.scripture.map((s, n) => ({ ...s, key: `s${n}` })),
  ...i.outside.map((o, n) => ({ ...o, key: `o${n}` })),
];

const books = (): BookFindings[] =>
  readdirSync(DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")));
const loadBook = (book: string): BookFindings =>
  JSON.parse(readFileSync(join(DIR, `${book}.json`), "utf8"));
/** Written in the repo's Prettier style, so the format check stays green. */
function saveBook(b: BookFindings) {
  const file = join(DIR, `${b.book}.json`);
  writeFileSync(file, JSON.stringify(b, null, 2) + "\n");
  execFileSync("npx", ["prettier", "--write", file], { stdio: "ignore" });
}

/** "claims[3].position[0]" -> ["claims", 3, "position", 0]. */
export const parseWhere = (where: string): (string | number)[] =>
  [...where.matchAll(/([A-Za-z]+)|\[(\d+)\]/g)].map((m) =>
    m[1] !== undefined ? m[1] : Number(m[2]),
  );

export function at(obj: unknown, where: string): unknown {
  let cur: unknown = obj;
  for (const k of parseWhere(where)) {
    if (cur == null) return undefined;
    cur = (cur as Record<string | number, unknown>)[k];
  }
  return cur;
}

/** The field a where names, at top level with its index: "claims[3].position[0]" -> "claims[3]". */
export const topOf = (where: string) => {
  const [k, n] = parseWhere(where);
  return typeof n === "number" ? `${k}[${n}]` : String(k);
};

const idea = (book: string, id: string) =>
  JSON.parse(readFileSync(join(IDEAS(book), `${id}.json`), "utf8"));
const git = (args: string[]) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
function ideaAt(rev: string, book: string, id: string): unknown {
  try {
    return JSON.parse(git(["show", `${rev}:${IDEAS(book)}/${id}.json`]));
  } catch {
    return null;
  }
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
}
const flag = (name: string) => process.argv.includes(`--${name}`);

function parseKey(ref: string) {
  const m = ref.match(/^([a-z0-9-]+)\/([a-z0-9-]+)#([so]\d+)$/);
  if (!m)
    throw new Error(`a finding is <book>/<idea>#s<n> or #o<n>, not ${ref}`);
  return { book: m[1], id: m[2], key: m[3] };
}

function locate(b: BookFindings, id: string, key: string) {
  const i = b.ideas.find((x) => x.id === id);
  if (!i) throw new Error(`${b.book} has no idea ${id} in the findings`);
  const n = Number(key.slice(1));
  const f = key[0] === "s" ? i.scripture[n] : i.outside[n];
  if (!f) throw new Error(`${b.book}/${id} has no finding ${key}`);
  return f;
}

function list() {
  const pass = Number(arg("pass"));
  if (!PASS_NAMES[pass]) throw new Error("--pass 1 to 5");
  const only = arg("book");
  const out = [];
  for (const b of books()) {
    if (only && b.book !== only) continue;
    for (const i of b.ideas) {
      for (const f of findingsOf(i).filter((x) => isOpen(x, pass))) {
        const now = idea(b.book, i.id);
        const then = ideaAt(b.commit, b.book, i.id);
        const field = topOf(f.where);
        const changed =
          then != null &&
          JSON.stringify(at(then, field)) !== JSON.stringify(at(now, field));
        const { resolved, key, ...rest } = f;
        out.push({
          ref: `${b.book}/${i.id}#${key}`,
          passes: passesOf(f),
          ...rest,
          current: at(now, f.where),
          ...(changed
            ? {
                possiblyStale: `${field} has changed since the check read it (${b.commit})`,
              }
            : {}),
          ...(resolved?.[pass] ? { earlier: resolved[pass] } : {}),
        });
      }
    }
  }
  console.log(JSON.stringify(out, null, 1));
  console.error(`${out.length} open in pass ${pass} (${PASS_NAMES[pass]})`);
}

function mark() {
  const { book, id, key } = parseKey(process.argv[3] ?? "");
  const passes = String(arg("pass") ?? "")
    .split(",")
    .map(Number)
    .filter(Boolean);
  const action = arg("action") as Resolution["action"];
  const note = arg("note") ?? "";
  if (!passes.length || !["fixed", "kept", "stale"].includes(action) || !note)
    throw new Error(
      'mark needs --pass n[,n] --action fixed|kept|stale --note "what was done"',
    );
  const b = loadBook(book);
  const f = locate(b, id, key);
  for (const p of passes) {
    if (!passesOf({ ...f, key }).includes(p))
      throw new Error(`${book}/${id}#${key} is not in pass ${p}`);
    f.resolved = {
      ...f.resolved,
      [p]: {
        action,
        note,
        by: arg("by") ?? "opus",
        at: new Date().toISOString(),
      },
    };
  }
  saveBook(b);
}

function verify() {
  const { book, id, key } = parseKey(process.argv[3] ?? "");
  const passes = String(arg("pass") ?? "")
    .split(",")
    .map(Number)
    .filter(Boolean);
  const ok = flag("ok") ? true : flag("fail") ? false : null;
  const note = arg("note") ?? "";
  if (!passes.length || ok === null || !note)
    throw new Error(
      'verify needs --pass n --ok|--fail --by sonnet --note "why"',
    );
  const b = loadBook(book);
  const f = locate(b, id, key);
  for (const p of passes) {
    const r = f.resolved?.[p];
    if (!r)
      throw new Error(
        `${book}/${id}#${key} has no pass ${p} resolution to verify`,
      );
    r.verified = {
      ok,
      by: arg("by") ?? "sonnet",
      note,
      at: new Date().toISOString(),
    };
  }
  saveBook(b);
}

/** Leaf-level differences between two values, as top-level fields: body[1], claims[3], card. */
export function changedFields(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
): string[] {
  const out = new Set<string>();
  for (const k of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    const x = a?.[k];
    const y = b?.[k];
    if (JSON.stringify(x) === JSON.stringify(y)) continue;
    if (Array.isArray(x) && Array.isArray(y)) {
      for (let n = 0; n < Math.max(x.length, y.length); n++)
        if (JSON.stringify(x[n]) !== JSON.stringify(y[n]))
          out.add(`${k}[${n}]`);
    } else out.add(k);
  }
  return [...out];
}

async function qwen(prompt: string): Promise<string> {
  const r = await fetch("http://localhost:11434/api/generate", {
    method: "POST",
    body: JSON.stringify({
      model: "qwen3.5:9b",
      prompt,
      stream: false,
      think: false,
      options: { temperature: 0 },
    }),
  });
  if (!r.ok) throw new Error(`Ollama: ${r.status}`);
  return String(
    ((await r.json()) as { response?: string }).response ?? "",
  ).trim();
}

function record(entry: Record<string, unknown>) {
  try {
    execFileSync(
      "node",
      [
        join(process.env.HOME ?? "", "Dev/studio/hub/record.mjs"),
        "admin",
        JSON.stringify(entry),
      ],
      { stdio: "ignore" },
    );
  } catch {
    /* the log is a nicety; a missing hub never fails the check */
  }
}

/**
 * The mechanical checks on every idea changed since --base: still draft, no
 * field added or dropped, nothing changed outside the fields its resolved
 * findings name, and (unless --no-qwen) Qwen's yes or no on whether each
 * edit answers its finding. Quotes and source ids are checked by
 * `npm run validate`, which this runs last. Fails loud; never edits.
 */
async function mech() {
  const base = arg("base");
  if (!base) throw new Error("mech needs --base <rev>");
  const files = git(["diff", "--name-only", base, "--", "content/books"])
    .split("\n")
    .filter((f) => /^content\/books\/[^/]+\/ideas\/[^/]+\.json$/.test(f));
  const problems: string[] = [];
  let asked = 0;
  for (const file of files) {
    const [, , book, , name] = file.split("/");
    const id = name.replace(/\.json$/, "");
    const before = ideaAt(base, book, id) as Record<string, unknown> | null;
    const after = idea(book, id);
    const ref = `${book}/${id}`;
    if (!before) {
      problems.push(
        `${ref}: a new idea file; the check only edits existing ones`,
      );
      continue;
    }
    if (after.status !== "draft")
      problems.push(`${ref}: status is ${after.status}, not draft`);
    const keys = (o: object) => Object.keys(o).sort().join(",");
    if (keys(before) !== keys(after))
      problems.push(
        `${ref}: its fields changed (${keys(before)} -> ${keys(after)})`,
      );
    let fs: BookFindings | null = null;
    try {
      fs = loadBook(book);
    } catch {}
    const findings = fs?.ideas.find((i) => i.id === id);
    const resolved = findings
      ? findingsOf(findings).filter((f) =>
          Object.values(f.resolved ?? {}).some((r) => r.action === "fixed"),
        )
      : [];
    const allowed = new Set<string>();
    for (const f of resolved) {
      allowed.add(topOf(f.where));
      // A note may name other fields with the same problem ("body[2] says it too").
      const text = "kind" in f ? f.issue : ((f as Outside).note ?? "");
      for (const m of text.matchAll(/\b(body|deeper|claims)\[\d+\]|\bcard\b/g))
        allowed.add(m[0]);
      const o = f as Outside;
      if (typeof o.claim === "number") allowed.add(`claims[${o.claim}]`);
    }
    // A source added for a statement may come as a new claim at the end.
    const addsClaims = resolved.some((f) =>
      Object.keys(f.resolved ?? {}).some((p) => p === "3" || p === "5"),
    );
    const beforeClaims = (before.claims as unknown[] | undefined)?.length ?? 0;
    for (const c of changedFields(before, after)) {
      if (allowed.has(c)) continue;
      const m = c.match(/^claims\[(\d+)\]$/);
      if (m && addsClaims && Number(m[1]) >= beforeClaims) continue;
      problems.push(`${ref}: ${c} changed, but no fixed finding names it`);
    }
    if (flag("no-qwen")) continue;
    for (const f of resolved) {
      // One question per finding, covering every pass a fix still awaits.
      const passes = Object.entries(f.resolved ?? {})
        .filter(([, r]) => r.action === "fixed" && !r.verified)
        .map(([p]) => p);
      const only = arg("pass")?.split(",");
      if (only && !passes.some((p) => only.includes(p))) continue;
      if (!passes.length) continue;
      const o = f as Outside;
      const fields = new Set([topOf(f.where)]);
      if (typeof o.claim === "number") fields.add(`claims[${o.claim}]`);
      const changed = changedFields(before, after);
      for (const c of changed) {
        const m = c.match(/^claims\[(\d+)\]$/);
        if (m && Number(m[1]) >= beforeClaims) fields.add(c);
      }
      const shown = [...fields].filter((c) => changed.includes(c));
      if (!shown.length) shown.push(topOf(f.where));
      const what =
        "kind" in f
          ? `${f.issue}${f.suggestedFix ? ` Suggested: ${f.suggestedFix}` : ""}`
          : `${f.statement} Problem: ${f.note ?? ""}`;
      const texts = shown
        .map(
          (c) =>
            `${c} before: ${JSON.stringify(at(before, c)) ?? "(none)"}\n${c} after: ${JSON.stringify(at(after, c))}`,
        )
        .join("\n\n");
      const prompt = `You check an edit to a Bible-study text. Answer YES or NO on the first line, then one short line why.\n\nThe finding: ${what}\n\nThe fields the edit changed:\n\n${texts}\n\nDoes the edit address the finding?`;
      let answer = "";
      try {
        answer = await qwen(prompt);
      } catch (e) {
        problems.push(
          `Qwen is not answering (${(e as Error).message}); run with --no-qwen and say so`,
        );
        break;
      }
      asked++;
      const yes = /^\W*yes/i.test(answer);
      record({
        item: "idea-check-apply",
        job: `pass ${passes.join(",")} ${ref}#${f.key}`,
        model: "qwen3.5:9b",
        answer: yes ? "yes" : "no",
        note: answer.slice(0, 200),
      });
      if (!yes)
        problems.push(
          `${ref}#${f.key} (pass ${passes.join(",")}): Qwen says the edit may not answer the finding: ${answer.replace(/\s+/g, " ").slice(0, 200)}`,
        );
    }
  }
  console.log(
    `${files.length} ideas changed since ${base}; ${asked} edits put to Qwen.`,
  );
  if (problems.length) {
    console.log(problems.map((p) => `- ${p}`).join("\n"));
    process.exitCode = 1;
  } else console.log("No problems.");
}

/** Open counts per book, by the README's columns. */
export function openCounts(b: BookFindings) {
  const c = {
    ideas: b.ideas.length,
    scriptureFix: 0,
    scriptureSmall: 0,
    outside: 0,
    unsourced: 0,
    inaccurate: 0,
    labelIssues: 0,
    weakSources: 0,
  };
  for (const i of b.ideas) {
    i.scripture.forEach((s, n) => {
      const f = { ...s, key: `s${n}` };
      if (s.kind === "fix" && isOpen(f, 1)) c.scriptureFix++;
      if (s.kind === "small" && isOpen(f, 4)) c.scriptureSmall++;
    });
    i.outside.forEach((o, n) => {
      const f = { ...o, key: `o${n}` };
      c.outside++;
      if (o.assessment === "inaccurate" && isOpen(f, 1)) c.inaccurate++;
      if (isOpen(f, 2)) c.labelIssues++;
      if (isOpen(f, 3)) c.weakSources++;
      if (isOpen(f, 5)) c.unsourced++;
    });
  }
  return c;
}

function totals() {
  const readme = readFileSync(join(DIR, "README.md"), "utf8");
  const all = books();
  const order = [
    ...readme.matchAll(/^\| \[([^\]]+)\]\(([a-z0-9-]+)\.md\)/gm),
  ].map((m) => ({ name: m[1], book: m[2] }));
  const sum = {
    ideas: 0,
    scriptureFix: 0,
    scriptureSmall: 0,
    outside: 0,
    unsourced: 0,
    inaccurate: 0,
    labelIssues: 0,
    weakSources: 0,
  };
  const rows = order.map(({ name, book }) => {
    const b = all.find((x) => x.book === book);
    if (!b)
      throw new Error(`README lists ${book} but there is no ${book}.json`);
    const c = openCounts(b);
    for (const k of Object.keys(sum) as (keyof typeof sum)[]) sum[k] += c[k];
    return `| [${name}](${book}.md) | done | ${c.ideas} | ${c.scriptureFix} / ${c.scriptureSmall} | ${c.outside} | ${c.unsourced} | ${c.inaccurate} | ${c.labelIssues} | ${c.weakSources} |`;
  });
  const line = `**Totals (still open):** ${sum.ideas} ideas checked; scripture ${sum.scriptureFix} fix and ${sum.scriptureSmall} small; ${sum.outside} statements beyond the Bible, of which ${sum.unsourced} have no source, ${sum.inaccurate} are inaccurate, ${sum.labelIssues} are labelled wrongly and ${sum.weakSources} rest on a weak or wrong source. A finding stops counting once its fix is made and a second agent has verified it (\`npm run idea-check -- totals\`).`;
  const next = readme
    .replace(/^\*\*Totals[^\n]*$/m, line)
    .replace(
      /(\|---\|[^\n]*\n)(\|[^\n]*\n?)+/,
      (_, head) => `${head}${rows.join("\n")}\n`,
    );
  writeFileSync(join(DIR, "README.md"), next);
  console.log(line);
}

const commands: Record<string, () => void | Promise<void>> = {
  list,
  mark,
  verify,
  mech,
  totals,
};
const cmd = commands[process.argv[2] ?? ""];
if (import.meta.url === `file://${process.argv[1]}`) {
  if (!cmd) {
    console.error(
      "usage: npm run idea-check -- list|mark|verify|mech|totals (see the top of scripts/idea-check/apply.ts)",
    );
    process.exit(1);
  }
  Promise.resolve()
    .then(cmd)
    .catch((e) => {
      console.error((e as Error).message);
      process.exit(1);
    });
}
