/**
 * The request loop's writes to status.yaml (Rob, 2026-12-14): his feedback
 * from any /tfl page becomes an inbox item in his own words, and his answer
 * to a proposal (approve, ask for changes, decline) is written onto its item.
 * Claude reads both the next time it works.
 *
 * Each write touches one item's block and the `updated:` line only: the rest
 * of the file stays byte for byte as it was, so diffs stay small and the
 * hand-kept formatting survives. Dev only (the /tfl routes call it).
 */
import { readFileSync, writeFileSync } from "node:fs";
import YAML from "yaml";
import {
  DECISIONS,
  loadStatus,
  STATUS_FILE,
  validate,
  type Decision,
  type Item,
} from "./status";

const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** One item as a block of status.yaml's text (the "  - id:" line to the next). */
function findBlock(text: string, id: string) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l === `  - id: ${id}`);
  if (start < 0) return null;
  let end = start + 1;
  while (end < lines.length && !/^ {2}- |^\S/.test(lines[end])) end++;
  return { lines, start, end };
}

/** An item as status.yaml writes it: a list entry indented under items. */
function toBlock(item: Record<string, unknown>) {
  const out = YAML.stringify([item], { lineWidth: 0 }).trimEnd();
  return out.split("\n").map((l) => `  ${l}`);
}

function save(text: string, file: string) {
  const next = text.replace(/^updated: .*$/m, `updated: ${today()}`);
  // Never write a file the commit hook would refuse.
  const problems = validate(YAML.parse(next));
  if (problems.length) throw new Error(problems.join("; "));
  writeFileSync(file, next);
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .split("-")
    .slice(0, 6)
    .join("-") || "note";

/**
 * Rob's note from a /tfl page, logged as an inbox item (no milestone) for
 * Claude: his words as the quote, the page as its ref. Returns the new id.
 */
export function logFeedback(
  text: string,
  page: string,
  file = STATUS_FILE,
): string {
  const words = text.trim().replace(/\s+/g, " ");
  if (!words) throw new Error("empty note");
  const s = loadStatus(file);
  const taken = new Set(s.items.map((i) => i.id));
  const base = `note-${slug(words)}`;
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  const first = words.split(/(?<=[.!?])\s/)[0];
  const item: Item = {
    id,
    title: first.length > 90 ? `${first.slice(0, 87)}…` : first,
    state: "todo",
    stream: s.streams.some((x) => x.id === "tooling")
      ? "tooling"
      : s.streams[0].id,
    size: "s",
    owner: "claude",
    asked: today(),
    quote: words,
    ref: page,
  };
  const text0 = readFileSync(file, "utf8");
  save(`${text0.trimEnd()}\n${toBlock(item).join("\n")}\n`, file);
  return id;
}

/**
 * Rob's answer to a proposal. Approved or changes: back to Claude as to do,
 * the reply kept. Declined: done, nothing built. Either way it stops waiting.
 */
export function decide(
  id: string,
  decision: Decision,
  reply: string,
  file = STATUS_FILE,
) {
  if (!DECISIONS.includes(decision)) throw new Error("unknown decision");
  if (decision === "changes" && !reply.trim())
    throw new Error("say what to change");
  const text = readFileSync(file, "utf8");
  const b = findBlock(text, id);
  if (!b) throw new Error(`no item ${id}`);
  const item = YAML.parse(
    b.lines
      .slice(b.start, b.end)
      .map((l) => l.slice(2))
      .join("\n"),
  )[0];
  if (!item || item.state !== "review" || item.waitingOn !== "rob")
    throw new Error(`${id} is not waiting on Rob`);
  delete item.waitingOn;
  item.decision = decision;
  item.decided = today();
  if (reply.trim()) item.reply = reply.trim().replace(/\s+/g, " ");
  if (decision === "declined") {
    item.state = "done";
    item.done = today();
  } else {
    item.state = "todo";
    item.owner = "claude";
  }
  b.lines.splice(b.start, b.end - b.start, ...toBlock(item));
  save(b.lines.join("\n"), file);
}
