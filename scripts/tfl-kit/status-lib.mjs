/**
 * tfl-kit status-lib: the status.yaml format every TFL product keeps, and the
 * request loop's writes to it (Rob, 2026-12-14). Read and written by the
 * studio hub (studio/hub), which keeps each product's file at
 * products/<id>/status.yaml; the format is products/status-format.md.
 *
 *   loadStatus(file)                     the parsed file
 *   validate(status, { requestsDir })    the rules every product keeps
 *   logFeedback(file, text, page)        Rob's note, as an inbox item
 *   decide(file, id, decision, reply, { marks })
 *                                        Rob's answer to a proposal, with
 *                                        notes pinned to spots on its pictures
 *   reply(file, id, by, text)            one message in an item's thread, from
 *                                        rob or claude; returns the entry
 *   settle(file, id, action, text)       Rob dealing with anything waiting on
 *                                        him: approve, changes, cancel or a
 *                                        question back to Claude
 *   waitingOnClaude(status)              items whose thread ends with Rob
 *
 * Writes touch one item's lines and the updated: line only, so the
 * hand-kept file keeps its shape, and a write that breaks a rule is refused.
 * Source of truth: ~/Dev/studio/kit. Needs the yaml package.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";

export const STATES = ["todo", "doing", "review", "blocked", "done"];
export const SIZES = { s: 1, m: 2, l: 3 };
export const DECISIONS = ["approved", "changes", "declined"];
/** Yes or No, Rob's answer to a confirm ask (the studio kit's ANSWERS). */
export const ANSWERS = ["yes", "no"];
/**
 * A decision the studio kit accepts: approved, changes, declined, yes, no, or
 * the id of one of the item's options (choose asks, decide-card-options).
 */
export const isDecision = (i, d) =>
  DECISIONS.includes(d) ||
  ANSWERS.includes(d) ||
  (Array.isArray(i.options) &&
    i.options.some((o) => String(o.id) === String(d)));
/** The request loop's rules hold for asks logged from this day on. */
/** Who writes in a thread, and when (UTC, to the minute). */
export const WHO = ["rob", "claude"];
const STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/;
export const stamp = (d = new Date()) => d.toISOString().slice(0, 16) + "Z";

export const LOOP_FROM = "2026-12-14";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[a-z0-9][a-z0-9-]*$/;

export const isOpen = (i) => i.state !== "done";
export const isInbox = (i) => isOpen(i) && !i.milestone;
export const points = (i) => SIZES[i.size] ?? 1;

export function loadStatus(file) {
  return YAML.parse(readFileSync(file, "utf8"));
}

export function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Every rule the format holds; an empty list means the file is good.
 * A product may add its own (Myrtle ties mocks to open items).
 */
export function validate(s, { requestsDir } = {}) {
  const p = [];
  if (!s || typeof s !== "object") return ["status.yaml is empty or not a map"];
  if (!s.project) p.push("project: missing");
  const ms = new Set();
  for (const m of s.milestones ?? []) {
    if (!m.id || ms.has(m.id))
      p.push(`milestone ${m.id}: missing or repeated id`);
    ms.add(m.id);
    if (!m.name || !m.goal)
      p.push(`milestone ${m.id}: needs a name and a goal`);
    for (const k of ["start", "target", "planned", "done"])
      if (m[k] !== undefined && !DATE.test(String(m[k])))
        p.push(`milestone ${m.id}: ${k} must be YYYY-MM-DD`);
  }
  const ss = new Set((s.streams ?? []).map((x) => x.id));
  if (!ss.size) p.push("streams: list at least one");
  const ids = new Set();
  for (const i of s.items ?? []) {
    const at = `item ${i.id ?? "(no id)"}`;
    if (!i.id || !ID.test(i.id))
      p.push(`${at}: id must be lower-case-with-dashes`);
    if (ids.has(i.id)) p.push(`${at}: id is used twice`);
    ids.add(i.id);
    if (!i.title) p.push(`${at}: needs a title`);
    if (!STATES.includes(i.state))
      p.push(`${at}: state must be one of ${STATES.join(", ")}`);
    if (!ss.has(i.stream)) p.push(`${at}: unknown stream "${i.stream}"`);
    if (i.milestone !== undefined && !ms.has(i.milestone))
      p.push(`${at}: unknown milestone "${i.milestone}"`);
    if (!(i.size in SIZES)) p.push(`${at}: size must be s, m or l`);
    if (!i.owner) p.push(`${at}: needs an owner`);
    if (i.state === "done" && !DATE.test(String(i.done ?? "")))
      p.push(`${at}: done items need done: YYYY-MM-DD`);
    if (i.state !== "done" && i.done !== undefined)
      p.push(`${at}: has a done date but is ${i.state}`);
    if (i.state === "blocked" && !i.why)
      p.push(`${at}: blocked items need a why`);
    if (i.waitingOn && !i.ask)
      p.push(`${at}: waiting on ${i.waitingOn}, so it needs an ask`);
    if (i.asked !== undefined && !DATE.test(String(i.asked)))
      p.push(`${at}: asked must be YYYY-MM-DD`);
    if (i.need !== undefined && !NEEDS.includes(i.need))
      p.push(`${at}: need must be one of ${NEEDS.join(", ")}`);
    if (i.waitingOn === "rob" && i.state !== "done" && !i.need)
      p.push(
        `${at}: waits on rob, so say what it needs from him (need: ${NEEDS.join(", ")})`,
      );
    if (i.need === "together" && !String(i.prompt ?? "").trim())
      p.push(
        `${at}: done together, so it needs a prompt Rob can start the session with`,
      );
    if (i.state === "review" && !i.waitingOn)
      p.push(`${at}: in review, so say who it waits on (waitingOn)`);
    // The request loop: every ask carries Rob's words, every answered ask
    // says what was done, and a proposal shows itself.
    if (i.decision !== undefined && !isDecision(i, i.decision))
      p.push(
        `${at}: decision must be one of ${DECISIONS.join(", ")}, yes, no or one of its options`,
      );
    if (!!i.decision !== (i.decided !== undefined))
      p.push(`${at}: a decision and its decided date go together`);
    if (i.decided !== undefined && !DATE.test(String(i.decided)))
      p.push(`${at}: decided must be YYYY-MM-DD`);
    if (i.decision === "changes" && !i.reply && !i.marks?.length)
      p.push(
        `${at}: asked for changes, so keep Rob's reply or his pinned notes`,
      );
    for (const key of ["marks", "pins"]) {
      const list = i[key];
      if (list === undefined) continue;
      if (!Array.isArray(list)) p.push(`${at}: ${key} is a list`);
      else
        for (const m of list)
          if (
            !m ||
            (m.pic !== i.before && m.pic !== i.after) ||
            !(m.x >= 0 && m.x <= 1 && m.y >= 0 && m.y <= 1) ||
            !String(m.note ?? "").trim()
          )
            p.push(
              `${at}: each of ${key} has pic (the before or after), x and y from 0 to 1, and a note`,
            );
    }
    if (i.thread !== undefined) {
      if (!Array.isArray(i.thread)) p.push(`${at}: thread is a list`);
      else
        for (const m of i.thread)
          if (
            !m ||
            !WHO.includes(m.by) ||
            !STAMP.test(String(m.at ?? "")) ||
            !String(m.text ?? "").trim()
          )
            p.push(
              `${at}: each thread entry has by (rob or claude), at (YYYY-MM-DDTHH:MMZ) and text`,
            );
    }
    if (i.proposal && i.state !== "done" && !i.waitingOn && !i.decision)
      p.push(`${at}: a proposal waits on rob (state: review, waitingOn: rob)`);
    if (
      (i.before || i.after) &&
      !i.proposal &&
      !["done", "doing", "review"].includes(i.state)
    )
      p.push(
        `${at}: before and after go with a proposal, an item being built or in review, or a done item`,
      );
    for (const k of ["before", "after"]) {
      const v = i[k];
      if (v && !v.startsWith("/") && !v.startsWith("http"))
        if (
          !/^[\w.-]+$/.test(v) ||
          (requestsDir && !existsSync(join(requestsDir, v)))
        )
          p.push(`${at}: ${k} ${v} is not a file in the requests folder`);
    }
    if (
      String(i.asked ?? "") >= LOOP_FROM ||
      String(i.done ?? "") >= LOOP_FROM
    ) {
      if (i.asked && !i.quote && !i.ref)
        p.push(`${at}: an ask keeps Rob's words (quote) or its source (ref)`);
      if (i.quote && !i.asked)
        p.push(`${at}: a quote needs the day it was asked`);
      if (i.state === "done" && i.asked && !i.detail && !i.decision)
        p.push(`${at}: done, so say what was done (detail) to close the loop`);
    }
  }
  return p;
}

/** One item as a block of the file's lines (its "  - id:" line to the next). */
export function findBlock(text, id) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l === `  - id: ${id}`);
  if (start < 0) return null;
  let end = start + 1;
  while (end < lines.length && !/^ {2}- |^\S/.test(lines[end])) end++;
  return { lines, start, end };
}

/** An item as status.yaml writes it: a list entry indented under items. */
export function toBlock(item) {
  const out = YAML.stringify([item], { lineWidth: 0 }).trimEnd();
  return out.split("\n").map((l) => `  ${l}`);
}

function save(file, text, opts) {
  const next = text.replace(/^updated: .*$/m, `updated: ${today()}`);
  const problems = validate(YAML.parse(next), opts);
  if (problems.length) throw new Error(problems.join("; "));
  writeFileSync(file, next);
}

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .split("-")
    .slice(0, 6)
    .join("-") || "note";

/**
 * Rob's note, logged as an inbox item (no milestone) for Claude: his words
 * as the quote, the page as its ref. Returns the new id.
 */
export function logFeedback(file, text, page, opts = {}) {
  const words = String(text ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!words) throw new Error("empty note");
  if (words.length > 4000) throw new Error("a note is at most 4000 characters");
  const s = loadStatus(file);
  const taken = new Set(s.items.map((i) => i.id));
  const base = `note-${slug(words)}`;
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  const first = words.split(/(?<=[.!?])\s/)[0];
  const item = {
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
    ...(page ? { ref: page } : {}),
  };
  const text0 = readFileSync(file, "utf8");
  save(file, `${text0.trimEnd()}\n${toBlock(item).join("\n")}\n`, opts);
  return id;
}

/**
 * Rob's answer to a proposal. Approved or changes: back to Claude as to do,
 * the reply kept. Declined: done, nothing built. Either way it stops waiting.
 */
/**
 * Notes pinned to a spot on a proposal's picture: Rob's answer writes them as
 * marks, and Claude may add its own as pins when it proposes, to point at
 * what changed. Each says which picture, where
 * (x and y as a share of its width and height from the top left, 0 to 1,
 * three places), and what he said there. Written as the item's marks.
 */
export function cleanMarks(list) {
  if (list == null) return [];
  if (!Array.isArray(list) || list.length > 30)
    throw new Error("marks must be a list of at most 30");
  const at = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 1)
      throw new Error("a mark's x and y run from 0 to 1");
    return Math.round(n * 1000) / 1000;
  };
  return list.map((m) => {
    const note = String(m?.note ?? "")
      .trim()
      .replace(/\s+/g, " ");
    if (!note) throw new Error("every pin needs a note");
    if (note.length > 500)
      throw new Error("a pin's note is at most 500 characters");
    if (!/^[\w.-]+$/.test(String(m?.pic ?? "")))
      throw new Error("a mark names one of the item's pictures");
    return { pic: m.pic, x: at(m.x), y: at(m.y), note };
  });
}

export function decide(file, id, decision, reply = "", opts = {}) {
  if (!DECISIONS.includes(decision)) throw new Error("unknown decision");
  const words = String(reply ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const marks = cleanMarks(opts.marks);
  if (decision === "changes" && !words && !marks.length)
    throw new Error("say what to change, in words or pinned notes");
  const { item, write } = openItem(file, id);
  if (item.state !== "review" || item.waitingOn !== "rob")
    throw new Error(`${id} is not waiting on Rob`);
  delete item.waitingOn;
  item.decision = decision;
  item.decided = today();
  if (words) item.reply = words;
  for (const m of marks)
    if (m.pic !== item.before && m.pic !== item.after)
      throw new Error(`${m.pic} is not one of ${id}'s pictures`);
  if (marks.length) item.marks = marks;
  if (decision === "declined") {
    item.state = "done";
    item.done = today();
  } else {
    item.state = "todo";
    item.owner = "claude";
  }
  write(item, opts);
}

/** One item of the file to change, and how to write it back in its place. */
function openItem(file, id) {
  const b = findBlock(readFileSync(file, "utf8"), id);
  if (!b) throw new Error(`no item ${id}`);
  const item = YAML.parse(
    b.lines
      .slice(b.start, b.end)
      .map((l) => l.slice(2))
      .join("\n"),
  )[0];
  if (!item) throw new Error(`no item ${id}`);
  return {
    item,
    write(next, opts) {
      b.lines.splice(b.start, b.end - b.start, ...toBlock(next));
      save(file, b.lines.join("\n"), opts);
    },
  };
}

/**
 * A message in an item's thread: Rob and Claude talking about it (its pins,
 * its question, anything) between sessions. The thread waits on whoever did
 * not write last. Rob answering a question Claude asked (waitingOn: rob)
 * hands the item back: it stops waiting on him.
 */
export function reply(file, id, by, text, opts = {}) {
  if (!WHO.includes(by)) throw new Error("a reply is from rob or claude");
  const words = String(text ?? "")
    .trim()
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n");
  if (!words) throw new Error("empty reply");
  if (words.length > 2000)
    throw new Error("a reply is at most 2000 characters");
  const { item, write } = openItem(file, id);
  const entry = { by, at: stamp(), text: words };
  item.thread = [...(item.thread ?? []), entry];
  if (by === "rob" && item.waitingOn === "rob" && !item.proposal) {
    if (item.state === "review") item.state = "todo";
    delete item.waitingOn;
  }
  // Claude answering a question Rob sent back (settle's "question") puts the
  // item in his queue again.
  if (by === "claude" && item.waitingOn === "claude") item.waitingOn = "rob";
  write(item, opts);
  return entry;
}

/**
 * What an item waiting on Rob needs from him (Rob, 2026-12-14: "we should
 * label the tasks"). The hub's queue shows it and picks the buttons by it.
 *   together  a session with Claude; prompt holds the words to start it with
 *   review    Claude built or wrote something: look, then yes or changes
 *   decide    a yes or no, or a pick between options
 *   answer    Claude needs his words (a fact, a sentence, a list) to go on
 *   do        something only he can do, outside the studio (a click, a login)
 */
export const NEEDS = ["together", "review", "decide", "answer", "do"];

export const SETTLE = ["approve", "changes", "cancel", "question", "done"];

/**
 * Rob dealing with an item waiting on him, one at a time from the hub's
 * queue (Rob, 2026-12-14: "approve them, cancel them, ask a question").
 * Unlike decide it takes any item waiting on him, a question as much as a
 * proposal:
 *   approve   yes: back to Claude to do, his words kept as the reply
 *   changes   not like this: back to Claude with what to change (words needed)
 *   cancel    no: done, nothing built
 *   done      he did it (need: do) or it was done together: closed
 *   question  his question goes in the thread and the item waits on Claude;
 *             Claude's answer puts it back in his queue
 */
export function settle(file, id, action, text = "", opts = {}) {
  if (!SETTLE.includes(action)) throw new Error("unknown action");
  const words = String(text ?? "")
    .trim()
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n");
  if (words.length > 2000) throw new Error("at most 2000 characters");
  if ((action === "changes" || action === "question") && !words)
    throw new Error(
      action === "changes" ? "say what to change" : "write the question",
    );
  const { item, write } = openItem(file, id);
  if (item.waitingOn !== "rob") throw new Error(`${id} is not waiting on Rob`);
  if (action === "approve" && item.need === "answer" && !words)
    throw new Error("write your answer");
  if (action === "question") {
    item.thread = [
      ...(item.thread ?? []),
      { by: "rob", at: stamp(), text: words },
    ];
    item.waitingOn = "claude";
    write(item, opts);
    return;
  }
  delete item.waitingOn;
  delete item.need;
  item.decision = {
    approve: "approved",
    changes: "changes",
    cancel: "declined",
    done: "approved",
  }[action];
  item.decided = today();
  if (words) item.reply = words.replace(/\s+/g, " ");
  if (action === "cancel" || action === "done") {
    item.state = "done";
    item.done = today();
  } else {
    item.state = "todo";
    item.owner = "claude";
  }
  write(item, opts);
}

/** Open or recent items whose thread ends with Rob: Claude owes him an answer. */
export const waitingOnClaude = (s) =>
  (s.items ?? []).filter((i) => i.thread?.at(-1)?.by === "rob");
