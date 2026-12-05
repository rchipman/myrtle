/**
 * Content validator (CI-blocking). Runs on top of the schema parse in
 * src/lib/content/load.ts and checks what a single-file schema can't:
 *
 *   - every scripture reference parses and exists
 *   - every quote is verbatim from its translation (only whitespace and
 *     quotation-mark style are normalised)
 *   - ids are unique; tags, sources, portraits, books and arcs resolve
 *   - original prose passes the style lint (docs/STYLE_GUIDE.md)
 *
 * Usage: npm run validate [-- --strict]   (--strict turns warnings into failures)
 */
import { findQuoteMismatch } from "../../src/lib/bible/text-core";
import { isValidRef, parseRef } from "../../src/lib/bible/reference";
import {
  loadContent,
  type Content,
  type Issue,
} from "../../src/lib/content/load";
import type { Claim, Tags } from "../../src/lib/content/schema";
import { lintProse } from "../../src/lib/content/style";
import { ERAS } from "../../src/lib/story";

export function validate(content: Content): Issue[] {
  const issues: Issue[] = [];
  const err = (file: string, path: string, message: string) =>
    issues.push({ file, path, message, level: "error" });
  const warn = (file: string, path: string, message: string) =>
    issues.push({ file, path, message, level: "warning" });

  // ---- ids are unique within their namespace
  const seen = new Map<string, string>();
  const unique = (ns: string, id: string, file: string) => {
    const key = `${ns}:${id}`;
    const prev = seen.get(key);
    if (prev) err(file, "id", `duplicate ${ns} id "${id}" (also in ${prev})`);
    else seen.set(key, file);
  };
  content.sources.forEach((s) => unique("source", s.id, s.file));
  content.portraits.forEach((p) => unique("portrait", p.id, p.file));
  content.scenes.forEach((s) => unique("scene", s.id, s.file));
  content.entities.forEach((e) => unique(e.kind, e.id, e.file));
  content.books.forEach((b) => unique("book", b.id, b.file));
  content.ideas.forEach((k) => unique("idea", k.id, k.file));
  content.facts.forEach((f) => unique("did-you-know", f.id, f.file));
  content.quizzes.forEach((q) => unique("quiz", q.id, q.file));

  const sourceIds = new Set(content.sources.map((s) => s.id));
  const portraitIds = new Set(content.portraits.map((p) => p.id));
  const ids = (kind: string) =>
    new Set(content.entities.filter((e) => e.kind === kind).map((e) => e.id));
  const people = ids("person"),
    places = ids("place"),
    objects = ids("object"),
    themes = ids("theme");
  const books = new Map(content.books.map((b) => [b.id, b]));
  const ideaIds = new Set(content.ideas.map((k) => k.id));
  const eraIds = new Set<string>(ERAS.map((e) => e.id));

  // ---- shared checks
  const ref = (file: string, path: string, r: string) => {
    if (!isValidRef(r))
      err(file, path, `"${r}" is not a valid scripture reference`);
  };
  const source = (file: string, path: string, id: string) => {
    if (!sourceIds.has(id))
      err(
        file,
        path,
        `unknown source "${id}" (add it to content/sources.json)`,
      );
  };
  const claim = (file: string, path: string, c: Claim) => {
    c.refs.forEach((r, i) => ref(file, `${path}.refs.${i}`, r));
    c.sources.forEach((s, i) => source(file, `${path}.sources.${i}`, s));
    c.positions.forEach((p, i) =>
      p.sources.forEach((s, j) =>
        source(file, `${path}.positions.${i}.sources.${j}`, s),
      ),
    );
    if (
      c.certainty === "debated" &&
      c.positions.some((p) => p.sources.length === 0)
    )
      warn(
        file,
        `${path}.positions`,
        "each debated position should cite who holds it",
      );
  };
  const tags = (file: string, t: Tags) => {
    t.passages.forEach((r, i) => ref(file, `tags.passages.${i}`, r));
    const check = (
      list: string[],
      set: Set<string>,
      dir: string,
      noun: string,
    ) =>
      list.forEach(
        (id, i) =>
          set.has(id) ||
          err(
            file,
            `tags.${dir}.${i}`,
            `unknown ${noun} "${id}" (no content/${dir}/${id}.json)`,
          ),
      );
    check(t.people, people, "people", "person");
    check(t.places, places, "places", "place");
    check(t.objects, objects, "objects", "object");
    check(t.themes, themes, "themes", "theme");
    t.time?.sources.forEach((s, i) =>
      source(file, `tags.time.sources.${i}`, s),
    );
  };
  const prose = (file: string, path: string, paragraphs: string[]) => {
    for (const i of lintProse(paragraphs))
      issues.push({
        file,
        path,
        message: i.excerpt ? `${i.message}: “${i.excerpt}”` : i.message,
        level: i.level,
      });
  };

  // ---- portraits
  for (const p of content.portraits) {
    const [kind, id] = p.entity.split(":");
    if (kind !== p.kind)
      err(
        p.file,
        `${p.id}.kind`,
        `kind "${p.kind}" doesn't match entity "${p.entity}"`,
      );
    void id; // portraits may be drawn ahead of the entity's content file
  }

  // ---- hero scenes
  for (const s of content.scenes) {
    if (!eraIds.has(s.era))
      err(
        s.file,
        `${s.id}.era`,
        `unknown era "${s.era}" (see src/lib/story.ts)`,
      );
    s.refs.forEach((r, i) => ref(s.file, `${s.id}.refs.${i}`, r));
  }
  const scenes = new Map(content.scenes.map((s) => [s.id, s]));
  const calm = new Set<string>();
  content.openingScenes.forEach((id, i) => {
    const s = scenes.get(id);
    const file = content.scenes[0]?.file ?? "content/art/scenes.json";
    if (!s) return err(file, `opening.${i}`, `unknown scene "${id}"`);
    if (s.review !== "approved")
      err(file, `opening.${i}`, `opening scene "${id}" is not approved`);
    if (s.calm === "none")
      err(
        file,
        `opening.${i}`,
        `opening scene "${id}" has no calm area for text`,
      );
    calm.add(s.calm);
  });
  if (calm.size > 1)
    err(
      content.scenes[0].file,
      "opening",
      "opening scenes must share one calm area, so the text doesn't jump",
    );

  // ---- entities
  for (const e of content.entities) {
    if (e.portrait && !portraitIds.has(e.portrait))
      err(e.file, "portrait", `unknown portrait "${e.portrait}"`);
    e.claims.forEach((c, i) => claim(e.file, `claims.${i}`, c));
    tags(e.file, e.tags);
    if (e.kind === "place")
      e.location?.sources.forEach((s, i) =>
        source(e.file, `location.sources.${i}`, s),
      );
    prose(e.file, "summary", [e.summary]);
  }

  // ---- books
  for (const b of content.books) {
    if (!parseRef(b.osis) || parseRef(b.osis)!.ranges[0].start.book !== b.osis)
      err(b.file, "osis", `"${b.osis}" is not an OSIS book id`);
    if (!eraIds.has(b.storyPlace))
      err(
        b.file,
        "storyPlace",
        `unknown era "${b.storyPlace}" (see src/lib/story.ts)`,
      );
    for (const [k, c] of Object.entries(b.context))
      if (c) claim(b.file, `context.${k}`, c);
    const arcIds = new Set<string>();
    b.arcs.forEach((a, i) => {
      if (arcIds.has(a.id))
        err(b.file, `arcs.${i}.id`, `duplicate arc id "${a.id}"`);
      arcIds.add(a.id);
      ref(b.file, `arcs.${i}.range`, a.range);
      const p = parseRef(a.range);
      if (
        p &&
        p.ranges.some((r) => r.start.book !== b.osis || r.end.book !== b.osis)
      )
        err(
          b.file,
          `arcs.${i}.range`,
          `arc range "${a.range}" is outside ${b.osis}`,
        );
    });
    tags(b.file, b.tags);
    prose(b.file, "bigIdea", [b.bigIdea]);
  }

  // ---- key ideas
  for (const k of content.ideas) {
    const b = books.get(k.book);
    if (!b) err(k.file, "book", `unknown book "${k.book}"`);
    else {
      if (!k.file.includes(`/books/${b.id}/`))
        err(k.file, "book", `idea is filed outside content/books/${b.id}/`);
      if (!b.arcs.some((a) => a.id === k.arc))
        err(k.file, "arc", `book "${b.id}" has no arc "${k.arc}"`);
    }
    k.quotes.forEach((q, i) => {
      const path = `quotes.${i}`;
      if (!isValidRef(q.ref))
        return err(
          k.file,
          `${path}.ref`,
          `"${q.ref}" is not a valid scripture reference`,
        );
      const n = parseRef(q.ref)!.ranges.length;
      if (n > 1)
        warn(k.file, `${path}.ref`, "a quote should be one continuous passage");
      const bad = findQuoteMismatch(q.translation, q.ref, q.text);
      if (bad !== null)
        err(
          k.file,
          `${path}.text`,
          `not verbatim ${q.translation} ${q.ref}; first mismatch near “${bad.slice(0, 60)}”`,
        );
    });
    k.whereToRead.forEach((r, i) => ref(k.file, `whereToRead.${i}`, r));
    k.claims.forEach((c, i) => claim(k.file, `claims.${i}`, c));
    tags(k.file, k.tags);
    prose(k.file, "body", k.body);
    if (k.deeper.length) prose(k.file, "deeper", k.deeper);
  }

  // ---- did you know?
  for (const f of content.facts) {
    claim(f.file, "claim", f.claim);
    tags(f.file, f.tags);
    prose(f.file, "claim.text", [f.claim.text]);
  }

  // ---- quizzes
  for (const q of content.quizzes) {
    if (!books.has(q.book)) err(q.file, "book", `unknown book "${q.book}"`);
    if (q.idea && !ideaIds.has(q.idea))
      err(q.file, "idea", `unknown key idea "${q.idea}"`);
    q.questions.forEach((qq, i) => ref(q.file, `questions.${i}.ref`, qq.ref));
  }

  return issues;
}

function main() {
  const strict = process.argv.includes("--strict");
  const { content, issues: loadIssues } = loadContent();
  const issues = [...loadIssues, ...validate(content)];
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  for (const i of issues)
    console.log(
      `${i.level === "error" ? "✗" : "!"} ${i.file}${i.path ? ` [${i.path}]` : ""}: ${i.message}`,
    );
  const counts = `${content.sources.length} sources, ${content.entities.length} entities, ${content.books.length} books, ${content.ideas.length} key ideas, ${content.quizzes.length} quizzes`;
  const drafts = [
    ...content.entities,
    ...content.books,
    ...content.ideas,
    ...content.quizzes,
  ].filter((x) => x.status === "draft").length;
  console.log(`\n${counts}; ${drafts} awaiting approval (status: draft)`);
  console.log(`${errors.length} error(s), ${warnings.length} warning(s)`);
  if (errors.length || (strict && warnings.length)) process.exit(1);
}

if (import.meta.filename === process.argv[1]) main();
