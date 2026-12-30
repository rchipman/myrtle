/**
 * Content validator (CI-blocking). Runs on top of the schema parse in
 * src/lib/content/load.ts and checks what a single-file schema can't:
 *
 *   - every scripture reference parses and exists
 *   - every quote is verbatim from its translation (only whitespace and
 *     quotation-mark style are normalised)
 *   - ids are unique; tags, sources, portraits, books and arcs resolve
 *   - idea-card tiles point at real ideas and at images that exist in public/
 *   - every picture names an open licence, and an artwork with nudity has a
 *     swap that exists, is openly licensed and has no nudity itself
 *   - original prose passes the style lint (docs/STYLE_GUIDE.md)
 *   - a path session's own facts from outside the Bible are sourced claims,
 *     like a key idea's (a warning on a draft session, an error once published)
 *
 * Usage: npm run validate [-- --strict]   (--strict turns warnings into failures)
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { findQuoteMismatch, passageText } from "../../src/lib/bible/text-core";
import { BOOK_BY_OSIS, BOOKS, bookSlug } from "../../src/lib/bible/books";
import {
  expandRef,
  isValidRef,
  parseRef,
  verseKey,
} from "../../src/lib/bible/reference";
import {
  loadContent,
  type Content,
  type Issue,
} from "../../src/lib/content/load";
import {
  CARD_QUOTE_MAX,
  DEEP_DIVE_LENSES,
  GOSPELS,
  PLACEHOLDER_KINDS,
  isWorkQuote,
  type Claim,
  type Entity,
  type GospelView,
  type Quote,
  type WorkQuote,
  type BookArtImage,
  type Status,
  type Tags,
} from "../../src/lib/content/schema";
import {
  lintProse,
  endsSentence,
  sentenceCount,
} from "../../src/lib/content/style";
import { portraitShelf } from "../../src/lib/art";
import {
  SHEETS,
  THEN,
  sectionKeys,
  sheetTypeOf,
  termSheetType,
  type SheetType,
} from "../../src/lib/one-sheet";
import { siteTarget } from "../../src/lib/content/targets";
import { emphasisBalanced, emphasisPhrases } from "../../src/lib/emphasis";
import { sessionStatus } from "../../src/lib/progress/path";
import { ERAS, ERA_YEARS, type EraId } from "../../src/lib/story";
import { onTimeline, storyBook } from "../../src/lib/content/era-timeline";
import { checkCues } from "./cues";
import { checkPicture, namesOnlyLicence } from "./pictures";
import { checkSpeech } from "./speech";
import { checkClipTails } from "./clip-tails";
import { checkNarrationRepeats } from "./narration-repeats";
import { pathWritingIssues } from "./path-writing";
import { checkNarrationKeys } from "./narration-keys";
import { checkMediaTracked } from "./media-tracked";
import { checkQuestionClips } from "./question-clips";
import { checkPronounce } from "./pronounce";
import { checkGlossaryTerms } from "../check/glossary-terms";
import { citedIds, stripCites } from "../../src/lib/content/footnotes";
import { namedPeople } from "../../src/lib/content/named-people";
import {
  outsideBibleHints,
  SESSION_TEXT_FIELDS,
  sessionText,
} from "./outside-bible";
import { deckTitleProblems, slideTitleProblems } from "./slide-titles";

export function validate(
  content: Content,
  {
    publicDir = join(process.cwd(), "public"),
    wholeLibrary = true,
  }: {
    /** Where served images live (card tiles are checked against it). */
    publicDir?: string;
    /** The whole library is here: every book has its award and every chapter its
     *  quiz file (off for small fixtures). */
    wholeLibrary?: boolean;
  } = {},
): Issue[] {
  const issues: Issue[] = [];
  const fileExists = (src: string) => existsSync(join(publicDir, src));
  const err = (file: string, path: string, message: string) =>
    issues.push({ file, path, message, level: "error" });
  const warn = (file: string, path: string, message: string) =>
    issues.push({ file, path, message, level: "warning" });
  /** Licence and nudity-swap checks for one picture record. */
  const picture = (file: string, at: string, img: BookArtImage) => {
    for (const x of checkPicture(img, at, fileExists))
      err(file, x.path, x.message);
  };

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
  // Beyond ideas share the idea namespace (a path names either by id), and
  // an era can't share a book's id (their quizzes name it in the same place).
  content.beyondIdeas.forEach((k) => unique("idea", k.id, k.file));
  content.beyondQuizzes.forEach((q) => unique("quiz", q.id, q.file));
  content.eras.forEach((e) => unique("book", e.id, e.file));
  content.facts.forEach((f) => unique("did-you-know", f.id, f.file));
  content.echoes.forEach((e) => unique("echo", e.id, e.file));
  content.quizzes.forEach((q) => unique("quiz", q.id, q.file));
  content.reference.forEach((t) => unique("reference", t.id, t.file));
  content.paths.forEach((p) => unique("path", p.id, p.file));
  content.journeys.forEach((j) => unique("journey", j.id, j.file));
  content.deepDives.forEach((d) => unique("deep-dive", d.id, d.file));
  content.stations.forEach((s) => unique("station", s.id, s.file));
  content.awards.forEach((a) => unique("award", a.id, a.file));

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
  const quote = (file: string, path: string, q: Quote) => {
    if (!isValidRef(q.ref))
      return err(
        file,
        `${path}.ref`,
        `"${q.ref}" is not a valid scripture reference`,
      );
    const n = parseRef(q.ref)!.ranges.length;
    if (n > 1)
      warn(file, `${path}.ref`, "a quote should be one continuous passage");
    const bad = findQuoteMismatch(q.translation, q.ref, q.text);
    if (bad !== null)
      err(
        file,
        `${path}.text`,
        `not verbatim ${q.translation} ${q.ref}; first mismatch near “${bad.slice(0, 60)}”`,
      );
    q.speech?.forEach((s, i) => {
      if (!q.text.includes(s.text))
        err(
          file,
          `${path}.speech.${i}.text`,
          `“${s.text.slice(0, 60)}” is not an exact excerpt of the quote text`,
        );
    });
  };
  /** `**key phrase**` emphasis: markers in pairs, short phrases. */
  const emphasis = (file: string, path: string, paragraphs: string[]) =>
    paragraphs.forEach((p, i) => {
      if (!emphasisBalanced(p))
        err(file, `${path}.${i}`, "unbalanced ** emphasis marker");
      for (const phrase of emphasisPhrases(p))
        if (phrase.trim().split(/\s+/).length > 8)
          warn(
            file,
            `${path}.${i}`,
            `bold phrase is long; keep it to a few words: “${phrase.slice(0, 40)}”`,
          );
    });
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
    // every portrait has a section on the generated art page (Rob, 2026-12-09)
    if (!portraitShelf(p))
      err(
        p.file,
        `${p.id}`,
        "no section of the generated art page shows it: give it one in portraitShelf (src/lib/art.ts)",
      );
    if (p.sketch && !content.portraits.some((q) => q.id === p.sketch))
      err(p.file, `${p.id}.sketch`, `no portrait "${p.sketch}"`);
    for (const [i, s] of (p.stages ?? []).entries()) {
      if (!BOOK_BY_OSIS.has(s.book))
        err(p.file, `${p.id}.stages[${i}].book`, `unknown book "${s.book}"`);
      if (s.from[0] * 1000 + s.from[1] > s.to[0] * 1000 + s.to[1])
        err(p.file, `${p.id}.stages[${i}]`, "ends before it starts");
    }
  }
  // A theme's sketch medallion (placeholder-theme-<theme>, Rob 2026-12-08)
  // is a stand-in too, for a theme that exists.
  const themeIds = new Set(
    content.entities.filter((e) => e.kind === "theme").map((e) => e.id),
  );
  for (const p of content.portraits.filter((p) => p.placeholder))
    if (
      !(PLACEHOLDER_KINDS as readonly string[]).includes(
        // another take of a kind (standInTake): placeholder-<kind>-b to -h
        p.id.replace(/^placeholder-/, "").replace(/-[b-h]$/, ""),
      ) &&
      !p.id.startsWith("placeholder-canon-") &&
      !p.id.startsWith("placeholder-hub-") &&
      // a named person's or place's own sketch (Rob, 2026-12-09)
      !p.id.startsWith("sketch-") &&
      !(
        p.kind === "theme" &&
        themeIds.has(p.id.replace(/^placeholder-theme-/, ""))
      )
    )
      err(
        p.file,
        p.id,
        `a placeholder's id must be placeholder-<kind>, one of ${PLACEHOLDER_KINDS.join(", ")}`,
      );
  for (const e of content.entities)
    if ((e.kind === "person" || e.kind === "place") && !e.placeholder)
      err(
        e.file,
        "placeholder",
        `say which stand-in medallion shows until there is a portrait: one of ${PLACEHOLDER_KINDS.join(", ")}`,
      );
  for (const e of content.entities)
    if (
      e.standInTake &&
      !content.portraits.some((p) => p.placeholder && p.id === e.standInTake)
    )
      err(e.file, "standInTake", `no stand-in portrait "${e.standInTake}"`);

  // ---- hero scenes
  for (const s of content.scenes) {
    if (s.era !== undefined && !eraIds.has(s.era))
      err(
        s.file,
        `${s.id}.era`,
        `unknown era "${s.era}" (see src/lib/story.ts)`,
      );
    s.refs.forEach((r, i) => ref(s.file, `${s.id}.refs.${i}`, r));
  }
  const scenes = new Map(content.scenes.map((s) => [s.id, s]));
  // The opening text sits beside the scenes, not over them (2026-12-07), so
  // any approved scene can rotate there.
  content.openingScenes.forEach((id, i) => {
    const s = scenes.get(id);
    const file = content.scenes[0]?.file ?? "content/art/scenes.json";
    if (!s) return err(file, `opening.${i}`, `unknown scene "${id}"`);
    if (s.review !== "approved")
      err(file, `opening.${i}`, `opening scene "${id}" is not approved`);
  });

  // ---- idea-card tiles: the idea exists, every image exists, no image twice
  const ideaKeys = new Set(content.ideas.map((k) => `${k.book}/${k.id}`));
  const tileSrcs = new Map<string, string>();
  for (const a of content.cardArt) {
    if (!ideaKeys.has(a.key))
      err(a.file, a.key, `unknown idea "${a.key}" (keys are "<book>/<idea>")`);
    a.tiles.forEach((t, i) => {
      const at = `${a.key}.${i}`;
      if (!fileExists(t.src))
        err(a.file, `${at}.src`, `image "${t.src}" not found under public/`);
      const prev = tileSrcs.get(t.src);
      if (prev)
        err(a.file, `${at}.src`, `image "${t.src}" is already used (${prev})`);
      else tileSrcs.set(t.src, at);
    });
  }

  // ---- opened-book pictures: the book exists, every image exists, no image twice
  // Any of the 66 books, so a cover can be chosen before its book is written.
  const bookIds = new Set([
    ...content.books.map((b) => b.id),
    ...BOOKS.map(bookSlug),
  ]);
  const bookSrcs = new Map<string, string>();
  for (const a of content.bookArt) {
    if (!bookIds.has(a.book)) err(a.file, a.book, `unknown book "${a.book}"`);
    for (const [slot, s] of Object.entries(a.slots)) {
      const img = s?.image;
      if (!img) continue;
      const at = `${a.book}.${slot}.image`;
      if (!fileExists(img.src))
        err(a.file, `${at}.src`, `image "${img.src}" not found under public/`);
      picture(a.file, at, img);
      for (const [pic, where] of [
        [img, at],
        [img.swap, `${at}.swap`],
      ] as const)
        if (pic && namesOnlyLicence(pic.credit))
          warn(
            a.file,
            `${where}.credit`,
            `"${pic.credit}" names no collection: add the museum or library that holds it (the Commons file's Institution field)`,
          );
      const prev = bookSrcs.get(img.src);
      if (prev)
        err(
          a.file,
          `${at}.src`,
          `image "${img.src}" is already used (${prev})`,
        );
      else bookSrcs.set(img.src, at);
    }
  }

  // ---- every book has a cover painting (the hero behind its page), Rob 2026-12-07,
  // once there are book pictures at all
  for (const b of content.bookArt.length ? content.books : []) {
    const art = content.bookArt.find((a) => a.book === b.id);
    if (!art?.slots.hero?.image)
      warn(
        b.file,
        "hero",
        `no cover painting: add a hero image for "${b.id}" in content/art/books.json`,
      );
  }

  // ---- chapter pictures: a real chapter, the image exists, used once, never also a book's
  for (const a of content.chapterArt) {
    const [osis, n] = a.chapter.split(" ");
    const info = BOOK_BY_OSIS.get(osis);
    if (!info)
      err(
        a.file,
        a.chapter,
        `unknown book "${osis}" (use its OSIS id, like "Gen")`,
      );
    else if (Number(n) > info.chapters)
      err(a.file, a.chapter, `${info.name} has ${info.chapters} chapters`);
    const at = `chapters.${a.chapter}`;
    // the verses its scene shows (further-picture-by-verses) are in the chapter
    const shows = a.image.verses;
    if (info && shows && !isValidRef(`${a.chapter}:${shows[1]}`))
      err(
        a.file,
        `${at}.verses`,
        `${a.chapter} has no verse ${shows[1]} (verses: [first, last] of the scene)`,
      );
    if (!fileExists(a.image.src))
      err(
        a.file,
        `${at}.src`,
        `image "${a.image.src}" not found under public/`,
      );
    picture(a.file, `${at}.image`, a.image);
    const prev = bookSrcs.get(a.image.src);
    if (prev)
      err(
        a.file,
        `${at}.src`,
        `image "${a.image.src}" is already used (${prev})`,
      );
    else bookSrcs.set(a.image.src, at);
  }

  // ---- key-idea page pictures: a real idea, every image exists, none twice among them
  const ideaArtKeys = new Set([
    ...content.ideas.map((i) => `${i.book}/${i.id}`),
    // Beyond ideas are keyed by their era: "second-temple/read-aloud-and-explained".
    ...content.beyondIdeas.map((i) => `${i.era}/${i.id}`),
  ]);
  const ideaSrcs = new Map<string, string>();
  for (const a of content.ideaArt) {
    if (!ideaArtKeys.has(a.idea))
      err(a.file, a.idea, `unknown idea "${a.idea}"`);
    a.slots.forEach((s, n) => {
      const img = s.image;
      if (!img) return;
      const at = `${a.idea}.${n}.image`;
      if (!fileExists(img.src))
        err(a.file, `${at}.src`, `image "${img.src}" not found under public/`);
      picture(a.file, at, img);
      const prev = ideaSrcs.get(img.src);
      if (prev)
        err(
          a.file,
          `${at}.src`,
          `image "${img.src}" is already used (${prev})`,
        );
      else ideaSrcs.set(img.src, at);
    });
  }

  // One sheet (an entity's or a Then & Now term's): sections, facts, callouts,
  // figures, era lines and hover lines all name sections of its outline,
  // and every footnote cites a real source.
  const sheetChecks = (
    file: string,
    type: SheetType,
    sheet: Entity["sheet"],
    claims: Claim[],
  ) => {
    const keys = sectionKeys(type);
    for (const [key, paras] of Object.entries(sheet?.sections ?? {})) {
      if (!keys.has(key))
        err(
          file,
          `sheet.sections.${key}`,
          `"${key}" is not a section of the ${type} sheet`,
        );
      prose(file, `sheet.sections.${key}`, paras.map(stripCites));
      // footnotes cite real sources (src/lib/content/footnotes.ts)
      paras.forEach((p, i) =>
        citedIds(p).forEach((id) =>
          source(file, `sheet.sections.${key}.${i}`, id),
        ),
      );
    }
    // quick facts and callouts: on a real section, sourced (Rob, 2026-12-08)
    for (const [key, stats] of Object.entries(sheet?.stats ?? {})) {
      if (!keys.has(key))
        err(
          file,
          `sheet.stats.${key}`,
          `"${key}" is not a section of the ${type} sheet`,
        );
      stats.forEach((x, i) =>
        source(file, `sheet.stats.${key}.${i}`, x.source),
      );
    }
    for (const [key, c] of Object.entries(sheet?.callouts ?? {})) {
      if (!keys.has(key))
        err(
          file,
          `sheet.callouts.${key}`,
          `"${key}" is not a section of the ${type} sheet`,
        );
      prose(file, `sheet.callouts.${key}`, [stripCites(c.text)]);
      if (citedIds(c.text).length === 0)
        err(
          file,
          `sheet.callouts.${key}`,
          "a callout cites its source with [^source-id]",
        );
      citedIds(c.text).forEach((id) =>
        source(file, `sheet.callouts.${key}`, id),
      );
    }
    for (const [key, img] of Object.entries(sheet?.figures ?? {})) {
      picture(file, `sheet.figures.${key}`, img);
      if (!keys.has(key))
        err(
          file,
          `sheet.figures.${key}`,
          `"${key}" is not a section of the ${type} sheet`,
        );
    }
    if (
      Object.keys(sheet?.eras ?? {}).length > 0 &&
      !SHEETS[type].hover.some(([k]) => k === THEN)
    )
      err(
        file,
        "sheet.eras",
        `the ${type} sheet has no "Then" line; era lines are for places, peoples and powers`,
      );
    for (const line of Object.values(sheet?.eras ?? {}))
      prose(file, "sheet.eras", [line]);
    for (const key of Object.keys(sheet?.hover ?? {}))
      if (!SHEETS[type].hover.some(([k]) => k === key))
        err(
          file,
          `sheet.hover.${key}`,
          `"${key}" is not a hover section of the ${type} sheet (${SHEETS[type].hover.map(([k]) => k).join(", ")})`,
        );
    claims.forEach((c, i) => {
      if (c.section && !keys.has(c.section))
        err(
          file,
          `claims.${i}.section`,
          `"${c.section}" is not a section of the ${type} sheet`,
        );
    });
  };

  // ---- entities
  for (const e of content.entities) {
    if (e.portrait && !portraitIds.has(e.portrait))
      err(e.file, "portrait", `unknown portrait "${e.portrait}"`);
    e.claims.forEach((c, i) => claim(e.file, `claims.${i}`, c));
    tags(e.file, e.tags);
    // its one sheet: sections and claims name sections of its outline
    sheetChecks(e.file, sheetTypeOf(e), e.sheet, e.claims);
    // every person and place sheet says how to say its name (Rob, 2026-12-08:
    // "one sheets should always have pronunciation")
    if ((e.kind === "person" || e.kind === "place") && !e.say)
      err(e.file, "say", "people and places need a pronunciation (`say`)");
    if (e.kind === "place")
      e.location?.sources.forEach((s, i) =>
        source(e.file, `location.sources.${i}`, s),
      );
    prose(e.file, "summary", [e.summary]);
  }

  // ---- books
  for (const b of content.books) {
    // Every book page and idea page draws the book's own sketch.
    if (!fileExists(`/art/covers/sketch/books/${b.id}.webp`))
      err(
        b.file,
        "sketch",
        `no sketch at public/art/covers/sketch/books/${b.id}.webp`,
      );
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
      if (a.era && !eraIds.has(a.era))
        err(
          b.file,
          `arcs[${i}].era`,
          `unknown era "${a.era}" (see src/lib/story.ts)`,
        );
      // an era's timeline sorts by `when` (era-timeline-prophets)
      const years = ERA_YEARS[(a.era ?? b.storyPlace) as EraId];
      if (a.story && storyBook(b.osis))
        err(
          b.file,
          `arcs.${i}.story`,
          "a story book's parts are on the timeline already: drop story",
        );
      if (years && onTimeline(b.osis, a) && a.when === undefined)
        err(
          b.file,
          `arcs.${i}.when`,
          "a part on its era's timeline needs a when (the year, BC negative)",
        );
      if (
        years &&
        a.when !== undefined &&
        (a.when < years[0] - 100 || a.when > years[1] + 100)
      )
        err(
          b.file,
          `arcs.${i}.when`,
          `${a.when} is far outside its era (${years[0]} to ${years[1]})`,
        );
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
  // The ideas a Lent reader or a leader's link reaches first open with one
  // line naming the passage and why it matters (idea-opening-lines; Rob: the
  // Whole Story's ideas now, the rest by book in mvp).
  const wholeStory = content.paths.find((p) => p.id === "whole-story");
  const needOpening = new Set(
    [...(wholeStory?.sessions ?? []), ...(wholeStory?.sideStops ?? [])].flatMap(
      (s) => s.ideas,
    ),
  );
  for (const k of content.ideas) {
    const b = books.get(k.book);
    if (k.opening) {
      prose(k.file, "opening", [k.opening]);
      // "Psalm 23" names Psalms
      if (b && !k.opening.includes(b.title.replace(/^Psalms$/, "Psalm")))
        warn(k.file, "opening", `name the passage: "${b.title}" isn't in it`);
    } else if (needOpening.has(k.id))
      err(
        k.file,
        "opening",
        "a Whole Story idea opens with one line: the passage and why it matters",
      );
    if (!b) err(k.file, "book", `unknown book "${k.book}"`);
    else {
      if (!k.file.includes(`/books/${b.id}/`))
        err(k.file, "book", `idea is filed outside content/books/${b.id}/`);
      if (!b.arcs.some((a) => a.id === k.arc))
        err(k.file, "arc", `book "${b.id}" has no arc "${k.arc}"`);
    }
    k.quotes.forEach((q, i) => quote(k.file, `quotes.${i}`, q));
    k.whereToRead.forEach((r, i) => ref(k.file, `whereToRead.${i}`, r));
    // Go further reads every passage aloud, so one held inside another of
    // the same idea is heard twice (further-slide-text-fixes, idea-226:
    // the-last-supper's Mark 14:17-21 after Mark 14:12-26)
    const read = k.whereToRead.map((r) =>
      isValidRef(r) ? new Set(expandRef(r).map(verseKey)) : undefined,
    );
    read.forEach((inner, i) => {
      const j = read.findIndex(
        (outer, j) =>
          j !== i &&
          inner &&
          outer &&
          // two identical passages: name the later one only
          (outer.size > inner.size || j < i) &&
          [...inner].every((v) => outer.has(v)),
      );
      if (j >= 0)
        err(
          k.file,
          `whereToRead.${i}`,
          `"${k.whereToRead[i]}" is inside "${k.whereToRead[j]}": Go further would read it twice`,
        );
    });
    k.verses?.forEach((r, i) => ref(k.file, `verses.${i}`, r));
    for (const problem of deckTitleProblems(k)) err(k.file, "heads", problem);
    if (k.verses && k.verses.length > k.body.length)
      err(k.file, "verses", "one verse per body paragraph, at most");
    if (k.heads && k.heads.length !== k.body.length - 1)
      err(k.file, "heads", "one heading per body paragraph after the first");
    k.claims.forEach((c, i) => claim(k.file, `claims.${i}`, c));
    tags(k.file, k.tags);
    prose(k.file, "body", k.body);
    if (k.deeper.length) prose(k.file, "deeper", k.deeper);
    emphasis(k.file, "body", k.body);
    emphasis(k.file, "deeper", k.deeper);
    // [^source-id] footnotes in the prose cite real sources (idea-inline-sources)
    (["body", "deeper"] as const).forEach((part) =>
      k.cited?.[part].forEach((p, i) =>
        citedIds(p).forEach((id) => source(k.file, `${part}.${i}`, id)),
      ),
    );
    // A paragraph that reads like a fact from outside the Bible needs a
    // [^source-id] cite, or a sourced claim that says the same thing
    // (idea-inline-sources; idea-check-apply pass 5 adds the cites).
    const backing = k.claims
      .filter(
        (c) =>
          c.sources.length > 0 || c.positions.some((p) => p.sources.length > 0),
      )
      .flatMap((c) => [c.text, ...c.positions.map((p) => p.text)])
      .join(" ")
      .toLowerCase();
    (["body", "deeper"] as const).forEach((part) =>
      (k.cited?.[part] ?? k[part]).forEach((p, i) => {
        if (citedIds(p).length > 0) return;
        const open = outsideBibleHints(p).filter(
          (h) => !backing.includes(h.toLowerCase()),
        );
        if (open.length > 0)
          warn(
            k.file,
            `${part}.${i}`,
            `reads like a fact from outside the Bible (${open.map((h) => `“${h}”`).join(", ")}): cite it with [^source-id] or back it with a sourced claim`,
          );
      }),
    );
    if (k.body[0]?.trimStart().startsWith("**"))
      err(k.file, "body.0", "don't bold the drop-cap opening; bold later");
    if ([...k.body, ...k.deeper].flatMap(emphasisPhrases).length > 1)
      warn(k.file, "body", "more than one bold phrase; bold one key phrase");
    if (!k.card) {
      if (k.status !== "draft")
        warn(k.file, "card", "an approved idea should have a collectible card");
    } else {
      const q = k.quotes[k.card.quote];
      if (!q)
        err(
          k.file,
          "card.quote",
          `no quote ${k.card.quote} (the idea has ${k.quotes.length})`,
        );
      else {
        const len = q.text.replace(/\s+/g, " ").trim().length;
        if (len > CARD_QUOTE_MAX)
          err(
            k.file,
            "card.quote",
            `quote ${k.card.quote} is ${len} characters; a card fits ${CARD_QUOTE_MAX} (add a shorter, trimmed quote)`,
          );
      }
      prose(k.file, "card.summary", [k.card.summary]);
    }
  }

  // ---- Beyond: eras, their ideas and quizzes
  const erasById = new Map(content.eras.map((e) => [e.id, e]));
  content.eras.forEach((e) => {
    if (!eraIds.has(e.story))
      err(e.file, "story", `unknown story era "${e.story}"`);
    prose(e.file, "summary", [e.summary]);
  });
  /** A quote from outside the Bible: a known, public-domain source. */
  const workQuote = (file: string, path: string, q: WorkQuote) => {
    const src = content.sources.find((x) => x.id === q.source);
    if (!src) err(file, `${path}.source`, `unknown source "${q.source}"`);
    else if (!/public domain/i.test(src.license ?? ""))
      err(
        file,
        `${path}.source`,
        `source "${q.source}" isn't marked public domain; quote only public-domain texts and translations`,
      );
    if (q.person && !people.has(q.person))
      err(file, `${path}.person`, `unknown person "${q.person}"`);
    if (q.kind === "person" && !q.person)
      err(file, `${path}.person`, "a person's quote names the person");
  };
  for (const k of content.beyondIdeas) {
    const e = erasById.get(k.era);
    if (!e) err(k.file, "era", `unknown Beyond era "${k.era}"`);
    else if (!k.file.includes(`/beyond/${e.id}/`))
      err(k.file, "era", `idea is filed outside content/beyond/${e.id}/`);
    k.quotes.forEach((q, i) =>
      isWorkQuote(q)
        ? workQuote(k.file, `quotes.${i}`, q)
        : quote(k.file, `quotes.${i}`, q),
    );
    if (k.heads && k.heads.length !== k.body.length - 1)
      err(k.file, "heads", "one heading per body paragraph after the first");
    k.claims.forEach((c, i) => claim(k.file, `claims.${i}`, c));
    tags(k.file, k.tags);
    prose(k.file, "body", k.body);
    if (k.deeper.length) prose(k.file, "deeper", k.deeper);
    emphasis(k.file, "body", k.body);
    emphasis(k.file, "deeper", k.deeper);
    // [^source-id] footnotes in the prose cite real sources (idea-inline-sources)
    (["body", "deeper"] as const).forEach((part) =>
      k.cited?.[part].forEach((p, i) =>
        citedIds(p).forEach((id) => source(k.file, `${part}.${i}`, id)),
      ),
    );
    if (k.card) {
      const q = k.quotes[k.card.quote];
      if (!q)
        err(
          k.file,
          "card.quote",
          `no quote ${k.card.quote} (the idea has ${k.quotes.length})`,
        );
      else if (q.text.replace(/\s+/g, " ").trim().length > CARD_QUOTE_MAX)
        err(
          k.file,
          "card.quote",
          `quote ${k.card.quote} is too long for a card (${CARD_QUOTE_MAX})`,
        );
      prose(k.file, "card.summary", [k.card.summary]);
    } else if (k.status !== "draft")
      warn(k.file, "card", "an approved idea should have a collectible card");
  }
  const beyondIdeasById = new Map(content.beyondIdeas.map((k) => [k.id, k]));
  for (const q of content.beyondQuizzes) {
    if (!erasById.has(q.era))
      err(q.file, "era", `unknown Beyond era "${q.era}"`);
    const k = beyondIdeasById.get(q.idea);
    if (!k) err(q.file, "idea", `unknown Beyond idea "${q.idea}"`);
    else if (k.era !== q.era)
      err(q.file, "era", `idea "${q.idea}" is in era "${k.era}"`);
    q.questions.forEach((x, i) => {
      if (x.ref) ref(q.file, `questions.${i}.ref`, x.ref);
      prose(q.file, `questions.${i}.explanation`, [x.explanation]);
    });
  }

  // ---- did you know?
  const referenceIds = new Set(content.reference.map((t) => t.id));
  for (const f of content.facts) {
    claim(f.file, "claim", f.claim);
    tags(f.file, f.tags);
    prose(f.file, "claim.text", [f.claim.text]);
    if (f.reference && !referenceIds.has(f.reference))
      err(f.file, "reference", `unknown Then & Now entry "${f.reference}"`);
    if (!fileExists(f.image.src))
      err(
        f.file,
        "image.src",
        `image "${f.image.src}" not found under public/`,
      );
    picture(f.file, "image", f.image);
    if (!siteTarget(f.from, content))
      err(f.file, "from", `"${f.from}" is not a page in Myrtle`);
  }

  // ---- verses for the Did you know card: exact BSB words, no repeats
  if (content.verses) {
    const { file, source, list } = content.verses;
    if (!content.sources.some((s) => s.id === source))
      err(file, "source", `unknown source "${source}"`);
    const seen = new Set<string>();
    list.forEach((v, i) => {
      const parsed = parseRef(v.ref);
      if (!parsed)
        return err(file, `verses.${i}.ref`, `"${v.ref}" does not parse`);
      if (seen.has(parsed.osis))
        err(file, `verses.${i}.ref`, `${v.ref} is listed twice`);
      seen.add(parsed.osis);
      if (!passageText("BSB", parsed).includes(v.text))
        err(file, `verses.${i}.text`, `not the BSB's words for ${v.ref}`);
    });
  }

  // ---- hard chapters: one whole chapter each, once, in plain words
  if (content.hardChapters) {
    const { file, list, page } = content.hardChapters;
    const dash = (path: string, text: string) => {
      if (text.includes("\u2014")) err(file, path, "no em dashes");
    };
    const seen = new Set<string>();
    list.forEach((h, i) => {
      const at = `chapters.${i}`;
      const p = parseRef(h.ref);
      if (!p || !/^\S+ \d+$/.test(h.ref.trim()) || p.ranges.length !== 1)
        err(file, `${at}.ref`, `"${h.ref}" is not one whole chapter`);
      else {
        const k = `${p.ranges[0].start.book} ${p.ranges[0].start.chapter}`;
        if (seen.has(k)) err(file, `${at}.ref`, `${h.ref} is noted twice`);
        seen.add(k);
      }
      dash(`${at}.note`, h.note);
      if (/trigger warning|content warning|\bskip\b|\brape/i.test(h.note))
        err(
          file,
          `${at}.note`,
          "no warning labels, no advice to skip; say 'forced himself on' or 'violated'",
        );
      prose(file, `${at}.note`, [h.note]);
    });
    dash("page.intro", page.intro);
    prose(file, "page.intro", [page.intro]);
    page.sections.forEach((sec, i) => {
      dash(`page.sections.${i}.heading`, sec.heading);
      sec.paragraphs.forEach((t, j) =>
        dash(`page.sections.${i}.paragraphs.${j}`, t),
      );
      prose(file, `page.sections.${i}.paragraphs`, sec.paragraphs);
    });
  }

  // ---- world events for the date card: sourced, unique, outside scripture
  if (content.worldEvents) {
    const { file, list } = content.worldEvents;
    const seen = new Set<string>();
    const powers = new Map<
      string,
      Extract<(typeof content.entities)[number], { kind: "place" }>
    >(
      content.entities.flatMap((p) =>
        p.kind === "place" && p.sheet?.type === "power" ? [[p.id, p]] : [],
      ),
    );
    list.forEach((e, i) => {
      const at = `events.${i}`;
      if (seen.has(e.id)) err(file, `${at}.id`, `"${e.id}" is listed twice`);
      seen.add(e.id);
      if (e.power) {
        const p = powers.get(e.power);
        if (!p)
          err(file, `${at}.power`, `"${e.power}" is not a power's place entry`);
        else if (
          p.years &&
          (e.year.from > p.years.to || e.year.to < p.years.from)
        )
          warn(file, `${at}.power`, `outside ${e.power}'s years`);
      }
      if (e.claim.certainty === "scripture")
        err(
          file,
          `${at}.claim.certainty`,
          "a world event is history outside the Bible: cite a source",
        );
      claim(file, `${at}.claim`, e.claim);
      prose(file, `${at}.claim.text`, [e.claim.text]);
      if (e.image) {
        if (!fileExists(e.image.src))
          err(
            file,
            `${at}.image.src`,
            `image "${e.image.src}" not found under public/`,
          );
        picture(file, `${at}.image`, e.image);
      }
      if (e.hero) {
        if (!fileExists(e.hero.src))
          err(
            file,
            `${at}.hero.src`,
            `hero "${e.hero.src}" not found under public/: npm run art:event-heroes -- ${e.id}`,
          );
        if (e.hero.from !== e.image?.sourceUrl)
          warn(
            file,
            `${at}.hero.from`,
            `made from another picture than the event's, so not shown: npm run art:event-heroes -- ${e.id}`,
          );
      }
    });
  }

  // ---- world event sheets (elsewhere-sheets): on a real event, every
  // paragraph footnoted to real sources, and not Wikipedia alone
  {
    const events = new Set(content.worldEvents?.list.map((e) => e.id) ?? []);
    const people = new Set(
      content.entities.flatMap((x) => (x.kind === "person" ? [x.id] : [])),
    );
    const persons = content.entities.flatMap((x) =>
      x.kind === "person" ? [{ id: x.id, name: x.name }] : [],
    );
    const placeNames = new Set(
      content.entities.flatMap((x) =>
        x.kind === "place" ? [x.name, ...(x.aliases ?? [])] : [],
      ),
    );
    const wiki = new Set(
      content.sources.flatMap((s) =>
        /wikipedia\.org/.test(s.url ?? "") ? [s.id] : [],
      ),
    );
    for (const s of content.eventSheets) {
      if (!events.has(s.id))
        err(s.file, "id", `"${s.id}" is not a world event`);
      const cited = new Set<string>();
      for (const [key, paras] of Object.entries(s.sections)) {
        prose(s.file, `sections.${key}`, paras.map(stripCites));
        paras.forEach((p, i) => {
          const ids = citedIds(p);
          if (ids.length === 0)
            err(
              s.file,
              `sections.${key}.${i}`,
              "each paragraph cites its source with [^source-id]",
            );
          ids.forEach((id) => {
            cited.add(id);
            source(s.file, `sections.${key}.${i}`, id);
          });
        });
      }
      if (cited.size > 0 && [...cited].every((id) => wiki.has(id)))
        err(
          s.file,
          "sections",
          "cite at least one source beyond Wikipedia (an ancient writer, the excavators, a historian)",
        );
      if (s.figure) {
        if (!fileExists(s.figure.src))
          err(
            s.file,
            "figure.src",
            `image "${s.figure.src}" not found under public/`,
          );
        picture(s.file, "figure", s.figure);
      }
      s.people.forEach((id, i) => {
        if (!people.has(id))
          err(s.file, `people.${i}`, `"${id}" is not a person entry`);
      });
      // the People rail reads only the people list, so everyone the text
      // names is in it (elsewhere-bible-links)
      const text = [
        s.what,
        s.where,
        s.who,
        s.why,
        ...Object.values(s.sections).flat(),
      ]
        .map(stripCites)
        .join("\n");
      const others = new Set(s.notPeople ?? []);
      for (const p of namedPeople(text, persons, placeNames))
        if (!s.people.includes(p.id) && !others.has(p.name))
          err(
            s.file,
            "people",
            `the text names ${p.name} ("${p.id}"): add the id to people, or the name to notPeople if it means someone else`,
          );
    }
  }

  // ---- the Atlas's powers: one card each, sourced, outside scripture, and
  // every power a world event names has one
  if (content.powers) {
    const { file, list } = content.powers;
    const seen = new Set<string>();
    list.forEach((p, i) => {
      const at = `powers.${i}`;
      if (seen.has(p.name))
        err(file, `${at}.name`, `"${p.name}" is listed twice`);
      seen.add(p.name);
      if (p.years.from > p.years.to)
        err(file, `${at}.years`, "from must come before to");
      const claims = [
        ["lasted", p.lasted],
        ["ruler", p.ruler],
        ["places", p.places],
        ...p.events.map((c, j) => [`events.${j}`, c] as const),
        ["fall", p.fall],
        ["story", p.story],
      ] as const;
      for (const [k, c] of claims) {
        if (!c) continue;
        if (c.certainty === "scripture")
          err(
            file,
            `${at}.${k}.certainty`,
            "a power's card is history: cite a source",
          );
        claim(file, `${at}.${k}`, c);
        prose(file, `${at}.${k}.text`, [c.text]);
      }
    });
    for (const e of content.worldEvents?.list ?? [])
      for (const r of e.realms ?? []) {
        const name = r.replace(/^\((.*)\)$/, "$1");
        if (!seen.has(name))
          warn(file, "powers", `"${name}" (named by ${e.id}) has no card`);
      }
  }

  // ---- Through the ages: sourced, attributed, plain, and in time order
  const entityIds = new Set(content.entities.map((e) => e.id));
  for (const r of content.receptions) {
    prose(r.file, "intro", [r.intro]);
    const seen = new Set<string>();
    r.entries.forEach((e, i) => {
      const at = `entries.${i}`;
      if (seen.has(e.id)) err(r.file, `${at}.id`, `duplicate entry "${e.id}"`);
      seen.add(e.id);
      if (e.entity && !entityIds.has(e.entity))
        err(r.file, `${at}.entity`, `unknown entity "${e.entity}"`);
      e.sources.forEach((s, j) => source(r.file, `${at}.sources.${j}`, s));
      if (e.quote) source(r.file, `${at}.quote.source`, e.quote.source);
      prose(r.file, `${at}.text`, [e.text]);
    });
  }

  // ---- echoes in modern media: sourced, and passages that parse
  for (const e of content.echoes) {
    if (e.claim.certainty === "scripture")
      err(
        e.file,
        "claim.certainty",
        "an echo is a claim about the work: cite a source, not scripture",
      );
    claim(e.file, "claim", e.claim);
    e.refs.forEach((r, i) => ref(e.file, `refs.${i}`, r));
    prose(e.file, "claim.text", [e.claim.text]);
  }

  // ---- quizzes
  /**
   * A chapter quiz: its file under chapters/, its id <book>-chapter-<n>, a
   * chapter the book has, no idea, three or four questions, and every
   * question's ref inside that chapter (so the test draws fairly).
   */
  function chapterQuizChecks(q: (typeof content.quizzes)[number]) {
    const n = q.chapter!;
    const b = books.get(q.book);
    if (!q.file.includes("/chapters/"))
      err(
        q.file,
        "chapter",
        "chapter quizzes live in the book's chapters/ folder",
      );
    if (q.id !== `${q.book}-chapter-${n}`)
      err(q.file, "id", `a chapter quiz's id is "${q.book}-chapter-${n}"`);
    if (q.idea) err(q.file, "idea", "a chapter quiz has no idea");
    const info = b && BOOK_BY_OSIS.get(b.osis);
    if (info && n > info.chapters)
      err(q.file, "chapter", `${info.name} has ${info.chapters} chapters`);
    if (q.questions.length < 3 || q.questions.length > 4)
      err(q.file, "questions", "a chapter quiz has three or four questions");
    if (q.summary) {
      if (sentenceCount(q.summary) !== 2 || !endsSentence(q.summary))
        err(q.file, "summary", "a chapter's summary is two sentences");
      prose(q.file, "summary", [q.summary]);
    } else err(q.file, "summary", "every chapter opens with a summary");
    q.questions.forEach((qq, i) => {
      // The Bible-text side is for study: four choices, all of them plausible.
      if (qq.choices.length !== 4)
        err(
          q.file,
          `questions.${i}.choices`,
          "a chapter question has four choices",
        );
      const p = parseRef(qq.ref);
      if (
        p &&
        b &&
        !p.ranges.every(
          (r) =>
            r.start.book === b.osis &&
            r.end.book === b.osis &&
            r.start.chapter === n &&
            r.end.chapter === n,
        )
      )
        err(
          q.file,
          `questions.${i}.ref`,
          `"${qq.ref}" is outside chapter ${n}`,
        );
    });
  }
  for (const q of content.quizzes) {
    if (q.file.includes("/chapters/") && q.chapter === undefined)
      err(q.file, "chapter", "a quiz in chapters/ needs its chapter number");
    if (q.summary && q.chapter === undefined)
      err(q.file, "summary", "only a chapter's quiz carries a summary");
    if (!books.has(q.book)) err(q.file, "book", `unknown book "${q.book}"`);
    if (q.idea && !ideaIds.has(q.idea))
      err(q.file, "idea", `unknown key idea "${q.idea}"`);
    q.questions.forEach((qq, i) => ref(q.file, `questions.${i}.ref`, qq.ref));
    const qids = new Set<string>();
    q.questions.forEach((qq, i) => {
      if (qids.has(qq.id))
        err(q.file, `questions.${i}.id`, `duplicate question id "${qq.id}"`);
      qids.add(qq.id);
    });
    if (q.chapter !== undefined) chapterQuizChecks(q);
    // A question's page is one of its idea's pages (body, then deeper).
    const idea = q.idea
      ? content.ideas.find((x) => x.id === q.idea && x.book === q.book)
      : undefined;
    q.questions.forEach((qq, i) => {
      if (qq.page === undefined) return;
      if (!idea)
        err(
          q.file,
          `questions.${i}.page`,
          "only a key idea's question has a page",
        );
      else if (qq.page > idea.body.length + idea.deeper.length)
        err(
          q.file,
          `questions.${i}.page`,
          `"${q.idea}" has ${idea.body.length + idea.deeper.length} pages`,
        );
    });
    if (q.status === "approved" && q.idea) {
      const k = content.ideas.find((x) => x.id === q.idea);
      if (k?.status === "draft")
        err(q.file, "status", `approved quiz for draft idea "${q.idea}"`);
    }
  }

  // Every chapter has its quiz file, which holds the summary it opens with.
  const quizzedChapters = new Set(
    content.quizzes.map((q) => `${q.book}/${q.chapter}`),
  );
  for (const b of wholeLibrary ? content.books : []) {
    const chapters = BOOK_BY_OSIS.get(b.osis)?.chapters ?? 0;
    for (let n = 1; n <= chapters; n++)
      if (!quizzedChapters.has(`${b.id}/${n}`))
        err(b.file, "chapters", `chapter ${n} has no quiz file, so no summary`);
  }

  // ---- then & now
  const terms = new Map<string, string>();
  for (const t of content.reference) {
    t.refs.forEach((r, i) => ref(t.file, `refs.${i}`, r));
    t.claims.forEach((c, i) => claim(t.file, `claims.${i}`, c));
    prose(t.file, "body", t.body);
    // its full sheet, written to the term outline (full-sheets)
    sheetChecks(t.file, termSheetType(t), t.sheet, t.claims);
    for (const f of [t.term, ...t.forms]) {
      const key = f.toLowerCase();
      const prev = terms.get(key);
      if (prev && prev !== t.id)
        err(t.file, "forms", `"${f}" is already a form of "${prev}"`);
      terms.set(key, t.id);
    }
  }

  // ---- paths
  // A session's effective status follows sessionStatus (a draft path makes
  // every session a draft). A published session may only point at published
  // content, or a reader would meet a hole in production.
  const quizzesById = new Map<string, { status: Status }>([
    ...content.quizzes.map((q) => [q.id, q] as const),
    ...content.beyondQuizzes.map((q) => [q.id, q] as const),
  ]);
  const factsById = new Map(content.facts.map((f) => [f.id, f]));
  const ideasById = new Map<
    string,
    { status: Status } & Parameters<typeof slideTitleProblems>[0][number]
  >([
    ...content.ideas.map((k) => [k.id, k] as const),
    ...content.beyondIdeas.map((k) => [k.id, k] as const),
  ]);
  const entitiesById = new Map(
    content.entities.map((e) => [`${e.kind}:${e.id}`, e]),
  );
  const onPath = new Set<string>();
  // Session ids are unique across every path: a session's URL is /path/<id>.
  const sids = new Set<string>();
  for (const p of content.paths) {
    const arcIds = new Set(p.arcs.map((a) => a.id));
    const roadIds = new Set(p.sessions.map((s) => s.id));
    // The bar for a path told as a story (path-own-content): a named
    // structure, a lesson, and a bridge into every stop but the first.
    if (p.lesson && !p.structure)
      err(p.file, "lesson", "a lesson needs the path's structure");
    if (p.structure) {
      if (!p.lesson)
        err(p.file, "lesson", "a path with a structure closes on its lesson");
      p.sessions.forEach((s, i) => {
        if (i > 0 && !s.bridge?.before)
          err(p.file, `sessions.${i}.bridge.before`, "bridge into this stop");
      });
      prose(p.file, "structure", [p.structure.why]);
      if (p.lesson) prose(p.file, "lesson", [p.lesson]);
    }
    p.arcs.forEach((a, i) => {
      if (a.award && !content.awards.some((w) => w.id === a.award))
        err(p.file, `arcs.${i}.award`, `unknown award "${a.award}"`);
    });
    p.sideStops.forEach((s, i) => {
      if (!roadIds.has(s.after))
        err(
          p.file,
          `sideStops.${i}.after`,
          `"${s.after}" is not a session on this path's road`,
        );
    });
    const stops = [
      ...p.sessions.map((s, i) => [s, `sessions.${i}`] as const),
      ...p.sideStops.map((s, i) => [s, `sideStops.${i}`] as const),
    ];
    stops.forEach(([s, at]) => {
      if (s.arc && !arcIds.has(s.arc))
        err(p.file, `${at}.arc`, `unknown arc "${s.arc}"`);
      if (s.stamp?.drawing && !fileExists(s.stamp.drawing))
        err(
          p.file,
          `${at}.stamp.drawing`,
          `drawing "${s.stamp.drawing}" not found under public/`,
        );
      const published = sessionStatus(p.status, s) === "approved";
      if (s.picture) {
        if (!fileExists(s.picture.src))
          err(
            p.file,
            `${at}.picture.src`,
            `image "${s.picture.src}" not found under public/`,
          );
        picture(p.file, `${at}.picture`, s.picture);
        if (published && s.picture.status === "draft")
          err(
            p.file,
            `${at}.picture`,
            `published session "${s.id}" uses a draft picture`,
          );
      }
      const check = (
        where: string,
        what: string,
        item: { status: Status } | undefined,
      ) => {
        if (!item) err(p.file, where, `unknown ${what}`);
        else if (published && item.status === "draft")
          err(p.file, where, `published session "${s.id}" uses draft ${what}`);
      };
      if (sids.has(s.id))
        err(
          p.file,
          `${at}.id`,
          `duplicate session "${s.id}" (session ids are shared by every path)`,
        );
      sids.add(s.id);
      if (s.id.startsWith("book-"))
        err(
          p.file,
          `${at}.id`,
          `session ids can't start with "book-" (end-of-book reflections use those keys)`,
        );
      if (!eraIds.has(s.era))
        err(p.file, `${at}.era`, `unknown era "${s.era}"`);
      s.ideas.forEach((id, j) => {
        onPath.add(id);
        check(`${at}.ideas.${j}`, `key idea "${id}"`, ideasById.get(id));
      });
      // Each card in the stop has its own heading (path-slide-titles-unique).
      for (const problem of slideTitleProblems(
        s.ideas.flatMap((id) => ideasById.get(id) ?? []),
      ))
        err(p.file, `${at}.ideas`, problem);
      s.quizzes.forEach((id, j) =>
        check(`${at}.quizzes.${j}`, `quiz "${id}"`, quizzesById.get(id)),
      );
      if (s.seeIt?.place)
        check(
          `${at}.seeIt.place`,
          `place "${s.seeIt.place}"`,
          entitiesById.get(`place:${s.seeIt.place}`),
        );
      if (s.seeIt?.ref) ref(p.file, `${at}.seeIt.ref`, s.seeIt.ref);
      if (s.spotlight) {
        const { kind, id } = s.spotlight;
        check(
          `${at}.spotlight`,
          `${kind} "${id}"`,
          kind === "fact"
            ? factsById.get(id)
            : entitiesById.get(`${kind}:${id}`),
        );
      }
      prose(p.file, `${at}.recap`, [s.recap]);
      if (s.world) prose(p.file, `${at}.world`, [s.world]);
      if (s.bridge)
        prose(
          p.file,
          `${at}.bridge`,
          [s.bridge.before, s.bridge.after].filter((t): t is string => !!t),
        );
      // Its own facts from outside the Bible are sourced claims, held to the
      // key ideas' standard, each naming the field it backs (Rob, 2026-12-11).
      s.claims.forEach((c, j) => {
        claim(p.file, `${at}.claims.${j}`, c);
        if (!c.section)
          err(
            p.file,
            `${at}.claims.${j}.section`,
            `name the field this claim backs (${SESSION_TEXT_FIELDS.join(", ")})`,
          );
        else if (!SESSION_TEXT_FIELDS.some((f) => f === c.section))
          err(
            p.file,
            `${at}.claims.${j}.section`,
            `"${c.section}" is not a session field (${SESSION_TEXT_FIELDS.join(", ")})`,
          );
      });
      const backed = new Set(s.claims.map((c) => c.section));
      for (const [field, text] of sessionText(s)) {
        const hints = outsideBibleHints(text);
        if (hints.length === 0 || backed.has(field)) continue;
        (published ? err : warn)(
          p.file,
          field === "seeIt" ? `${at}.seeIt.caption` : `${at}.${field}`,
          `reads like a fact from outside the Bible (${hints.map((h) => `“${h}”`).join(", ")}): back it with a sourced claim whose section is "${field}"`,
        );
      }
    });
  }
  // Echoed bridges, the Bible's words without quote marks and year spans
  // nothing backs, before a review agent reads the path (path-writing-checks).
  pathWritingIssues(content.paths).forEach((found, i) => {
    for (const { path, message } of found)
      warn(content.paths[i].file, path, message);
  });
  // ---- journeys (Atlas routes): a published journey may only use published
  // places and people, and every stop needs a place on the map.
  for (const j of content.journeys) {
    const live = j.status === "approved";
    if (!eraIds.has(j.era)) err(j.file, "era", `unknown era "${j.era}"`);
    j.people.forEach((id, i) => {
      const e = entitiesById.get(`person:${id}`);
      if (!e) err(j.file, `people.${i}`, `unknown person "${id}"`);
      else if (live && e.status === "draft")
        err(
          j.file,
          `people.${i}`,
          `published journey uses draft person "${id}"`,
        );
    });
    j.stops.forEach((st, i) => {
      const e = entitiesById.get(`place:${st.place}`);
      if (!e) err(j.file, `stops.${i}.place`, `unknown place "${st.place}"`);
      else {
        if (e.kind === "place" && !e.location)
          err(j.file, `stops.${i}.place`, `"${st.place}" has no location`);
        if (live && e.status === "draft")
          err(
            j.file,
            `stops.${i}.place`,
            `published journey uses draft place "${st.place}"`,
          );
      }
      ref(j.file, `stops.${i}.ref`, st.ref);
    });
    prose(j.file, "summary", [j.summary, ...j.stops.map((s) => s.note)]);
  }

  // ---- four Gospels, one life (MVP goal 14): every account's words verbatim
  // and from its own Gospel, every view sourced, and the prose plain.
  if (content.fourGospels) {
    const g = content.fourGospels;
    const f = g.file;
    const GOSPEL_OSIS = {
      matthew: "Matt",
      mark: "Mark",
      luke: "Luke",
      john: "John",
    };
    prose(f, "dek", [g.dek]);
    prose(f, "short", g.short);
    prose(f, "decide", [g.decide]);
    const views = (at: string, list: GospelView[]) =>
      list.forEach((v, i) => {
        prose(f, `${at}.${i}.text`, [v.text]);
        v.sources.forEach((id, j) => source(f, `${at}.${i}.sources.${j}`, id));
      });
    prose(f, "why.body", g.why.body);
    emphasis(f, "why.body", g.why.body);
    g.why.quotes.forEach((q, i) => quote(f, `why.quotes.${i}`, q));
    g.why.claims.forEach((c, i) => claim(f, `why.claims.${i}`, c));
    views("why.views", g.why.views);
    const ids = new Set<string>();
    g.differences.forEach((d, i) => {
      const at = `differences.${i}`;
      if (ids.has(d.id))
        err(f, `${at}.id`, `duplicate difference id "${d.id}"`);
      ids.add(d.id);
      prose(f, `${at}.short`, d.short);
      emphasis(f, `${at}.short`, d.short);
      if (d.stake) prose(f, `${at}.stake`, [d.stake]);
      d.claims.forEach((c, j) => claim(f, `${at}.claims.${j}`, c));
      views(`${at}.views`, d.views);
      let told = 0;
      for (const gospel of GOSPELS) {
        const a = d.accounts[gospel];
        const aat = `${at}.accounts.${gospel}`;
        prose(f, `${aat}.note`, [a.note]);
        if (!a.quote) continue;
        told++;
        quote(f, `${aat}.quote`, a.quote);
        const parsed = parseRef(a.quote.ref);
        if (parsed && parsed.ranges[0].start.book !== GOSPEL_OSIS[gospel])
          err(f, `${aat}.quote.ref`, `${a.quote.ref} is not in ${gospel}`);
      }
      if (told < 2)
        err(
          f,
          `${at}.accounts`,
          "a difference needs at least two Gospels' words to set side by side",
        );
    });
  }

  // ---- deep dives: all four lenses, everything they point at exists, quotes
  // verbatim, question ids unique across the dive, and exactly one award.
  const journeyIds = new Set(content.journeys.map((j) => j.id));
  for (const d of content.deepDives) {
    const live = d.status === "approved";
    const subject = entitiesById.get(d.entity);
    if (!subject) err(d.file, "entity", `unknown entity "${d.entity}"`);
    else if (live && subject.status === "draft")
      err(d.file, "entity", `published deep dive about draft "${d.entity}"`);
    tags(d.file, d.tags);
    prose(d.file, "dek", [d.dek]);
    const art = (at: string, a: { brief: string; scene?: string }) => {
      prose(d.file, `${at}.brief`, [a.brief]);
      if (a.scene && !scenes.has(a.scene))
        err(d.file, `${at}.scene`, `unknown scene "${a.scene}"`);
    };
    art("hero", d.hero);
    const timelines = d.sections.filter((s) => s.timeline);
    if (timelines.length !== 1)
      err(
        d.file,
        "sections",
        `a deep dive needs exactly one section with a timeline (found ${timelines.length})`,
      );
    if (
      subject?.kind === "theme" &&
      !d.sections.some((s) => (s.views?.length ?? 0) >= 3)
    )
      err(
        d.file,
        "sections",
        "a concept's deep dive needs a section showing how at least three traditions read it (views)",
      );
    const lenses = new Set(d.sections.map((s) => s.lens));
    for (const lens of DEEP_DIVE_LENSES)
      if (!lenses.has(lens))
        err(
          d.file,
          "sections",
          `no section looks at it through the ${lens} lens`,
        );
    const sectionIds = new Set<string>();
    const questionIds = new Set<string>();
    d.sections.forEach((s, i) => {
      const at = `sections.${i}`;
      if (sectionIds.has(s.id))
        err(d.file, `${at}.id`, `duplicate section id "${s.id}"`);
      sectionIds.add(s.id);
      prose(d.file, `${at}.body`, s.body);
      emphasis(d.file, `${at}.body`, s.body);
      s.quotes.forEach((q, j) => quote(d.file, `${at}.quotes.${j}`, q));
      s.claims.forEach((c, j) => claim(d.file, `${at}.claims.${j}`, c));
      if (s.art) art(`${at}.art`, s.art);
      // Inserts: placed within the body, sourced, and no long bare run.
      const cuts = new Set<number>([0, s.body.length]);
      s.inserts.forEach((x, j) => {
        const iat = `${at}.inserts.${j}`;
        if (x.after > s.body.length)
          err(
            d.file,
            `${iat}.after`,
            `after ${x.after} but the section has ${s.body.length} paragraphs`,
          );
        cuts.add(x.after);
        if (x.kind === "figure") {
          art(`${iat}.art`, x.art);
          prose(d.file, `${iat}.caption`, [x.caption]);
        }
        if (x.kind === "gallery")
          x.items.forEach((it, k) => {
            art(`${iat}.items.${k}.art`, it.art);
            prose(d.file, `${iat}.items.${k}.caption`, [it.caption]);
          });
        if (x.kind === "pull") prose(d.file, `${iat}.text`, [x.text]);
        if (x.kind === "fact" || x.kind === "primary") {
          // an ancient text is quoted word for word, so it is not held to our prose limits
          if (x.kind === "fact") prose(d.file, `${iat}.text`, [x.text]);
          else prose(d.file, `${iat}.note`, x.note ? [x.note] : []);
          x.sources.forEach((id, k) =>
            source(d.file, `${iat}.sources.${k}`, id),
          );
        }
        if (x.kind === "dating")
          x.positions.forEach((p, k) => {
            prose(d.file, `${iat}.positions.${k}`, [p.text]);
            p.sources.forEach((id, m) =>
              source(d.file, `${iat}.positions.${k}.sources.${m}`, id),
            );
          });
        if (x.kind === "tree") {
          const ids = new Set(x.people.map((p) => p.id));
          x.people.forEach((p, k) => {
            if (p.parent && !ids.has(p.parent))
              err(d.file, `${iat}.people.${k}.parent`, `unknown "${p.parent}"`);
            if (p.spouse && !ids.has(p.spouse))
              err(d.file, `${iat}.people.${k}.spouse`, `unknown "${p.spouse}"`);
            if (p.spouse && p.parent)
              err(
                d.file,
                `${iat}.people.${k}`,
                "set parent or spouse, not both: a spouse is drawn beside the person they married",
              );
            if (p.spouse && x.people.find((q) => q.id === p.spouse)?.spouse)
              err(
                d.file,
                `${iat}.people.${k}.spouse`,
                "set spouse on the one who married in only",
              );
            if (p.parent && x.people.find((q) => q.id === p.parent)?.spouse)
              err(
                d.file,
                `${iat}.people.${k}.parent`,
                "a child hangs under the parent born into the tree, not the one who married in",
              );
            p.refs.forEach((r, m) =>
              ref(d.file, `${iat}.people.${k}.refs.${m}`, r),
            );
          });
        }
      });
      // The magazine rule: about three paragraphs (250 words) at most between things to look at.
      {
        const marks = [...cuts].sort((a, b) => a - b);
        for (let m = 1; m < marks.length; m++) {
          const run = s.body.slice(marks[m - 1], marks[m]);
          const words = run.join(" ").split(/\s+/).length;
          if (run.length > 3 || words > 280)
            warn(
              d.file,
              `${at}.body`,
              `${run.length} paragraphs (${words} words) in a row without a picture, pull quote or sidebar`,
            );
        }
      }
      if (s.timeline) {
        const ev = s.timeline.events;
        ev.forEach((e, j) => {
          const eat = `${at}.timeline.events.${j}`;
          if (j > 0 && e.year < ev[j - 1].year)
            err(
              d.file,
              `${eat}.year`,
              `"${e.title}" is out of order (${e.year} before ${ev[j - 1].year})`,
            );
          prose(d.file, eat, [e.title, e.text]);
          e.refs.forEach((r, k) => ref(d.file, `${eat}.refs.${k}`, r));
          e.sources.forEach((id, k) =>
            source(d.file, `${eat}.sources.${k}`, id),
          );
        });
        const last = ev[ev.length - 1];
        if (s.timeline.ends === "today" && last.year < 1900)
          err(
            d.file,
            `${at}.timeline`,
            `a timeline that ends "today" must come up to modern times (last event is ${last.year}); if the trail goes cold, use ends: "lost"`,
          );
      }
      s.views?.forEach((v, j) => {
        prose(d.file, `${at}.views.${j}`, [v.text]);
        v.sources.forEach((id, k) =>
          source(d.file, `${at}.views.${j}.sources.${k}`, id),
        );
      });
      if (s.place) {
        const p = entitiesById.get(`place:${s.place}`);
        if (!p) err(d.file, `${at}.place`, `unknown place "${s.place}"`);
        else if (p.kind === "place" && !p.location)
          err(d.file, `${at}.place`, `"${s.place}" has no location`);
      }
      if (s.journey && !journeyIds.has(s.journey))
        err(d.file, `${at}.journey`, `unknown journey "${s.journey}"`);
      s.ideas.forEach((key, j) => {
        if (!ideaKeys.has(key))
          err(d.file, `${at}.ideas.${j}`, `unknown idea "${key}"`);
      });
      s.questions.forEach((q, j) => {
        if (questionIds.has(q.id))
          err(
            d.file,
            `${at}.questions.${j}.id`,
            `duplicate question id "${q.id}" (unique across the dive)`,
          );
        questionIds.add(q.id);
        ref(d.file, `${at}.questions.${j}.ref`, q.ref);
      });
    });
    if (d.sittings) {
      if (!d.dye)
        err(
          d.file,
          "dye",
          "a dive in sittings earns a weaving: name its dye (src/lib/weaving.ts)",
        );
      const seen = new Set<string>();
      d.sittings.forEach((si, i) => {
        art(`sittings.${i}.hero`, si.hero);
        prose(d.file, `sittings.${i}`, [si.title, si.question, si.bridge]);
        si.sections.forEach((id) => {
          if (!sectionIds.has(id))
            err(d.file, `sittings.${i}.sections`, `unknown section "${id}"`);
          if (seen.has(id))
            err(d.file, `sittings.${i}.sections`, `"${id}" is in two sittings`);
          seen.add(id);
        });
      });
      for (const id of sectionIds)
        if (!seen.has(id))
          err(d.file, "sittings", `section "${id}" is in no sitting`);
    }
    const awards = content.awards.filter(
      (a) => a.rule.type === "deep-dive-complete" && a.rule.dive === d.id,
    );
    if (awards.length !== 1)
      err(
        d.file,
        "",
        `a deep dive needs exactly one award with rule deep-dive-complete (found ${awards.length})`,
      );
  }

  // Coverage: once there is a path, name the ideas no session reaches yet.
  if (content.paths.length > 0)
    for (const b of content.books) {
      const off = content.ideas
        .filter((k) => k.book === b.id && !onPath.has(k.id))
        .map((k) => k.id);
      if (off.length)
        warn(
          b.file,
          "",
          `${off.length} key idea${off.length === 1 ? " is" : "s are"} on no path: ${off.join(", ")}`,
        );
    }

  // ---- journey stations: in order, XP rising from 0, quotes verbatim
  content.stations.forEach((s, i) => {
    const at = `${i}`;
    if (s.order !== i + 1)
      err(s.file, `${at}.order`, `station "${s.id}" should be number ${i + 1}`);
    const prev = content.stations[i - 1];
    if (i === 0 && s.xp !== 0)
      err(s.file, `${at}.xp`, "the first station must need 0 XP");
    if (prev && s.xp <= prev.xp)
      err(
        s.file,
        `${at}.xp`,
        `station "${s.id}" must need more XP than "${prev.id}"`,
      );
    if (!eraIds.has(s.era))
      err(s.file, `${at}.era`, `unknown era "${s.era}" (see src/lib/story.ts)`);
    s.refs.forEach((r, j) => ref(s.file, `${at}.refs.${j}`, r));
    quote(s.file, `${at}.quote`, s.quote);
    if (s.portrait && !portraitIds.has(s.portrait))
      err(s.file, `${at}.portrait`, `unknown portrait "${s.portrait}"`);
    prose(s.file, `${at}.text`, [s.text]);
  });

  // ---- awards. Every book of the Bible has one bookmark; a long book may
  // also have arc bookmarks, which then cover it in order with no gaps.
  const bibleBooks = new Map(BOOKS.map((b) => [bookSlug(b), b]));
  const bookmarked = new Map<string, number>();
  const arcs = new Map<string, { from: number; to: number }[]>();
  for (const a of content.awards) {
    if (a.rule.type === "bible-book")
      bookmarked.set(a.rule.book, (bookmarked.get(a.rule.book) ?? 0) + 1);
    if (a.rule.type === "bible-arc")
      arcs.set(a.rule.book, [...(arcs.get(a.rule.book) ?? []), a.rule]);
  }
  for (const b of bibleBooks.keys())
    if ((bookmarked.get(b) ?? 0) > 1 || (wholeLibrary && !bookmarked.get(b)))
      err(
        "content/journey/awards.json",
        "",
        `${b} needs exactly one bookmark (found ${bookmarked.get(b) ?? 0})`,
      );
  for (const [b, list] of arcs) {
    const info = bibleBooks.get(b);
    if (!info) continue;
    let next = 1;
    for (const r of [...list].sort((x, y) => x.from - y.from)) {
      if (r.from !== next)
        err(
          "content/journey/awards.json",
          "",
          `${b}'s arcs should continue at chapter ${next}, not ${r.from}`,
        );
      next = r.to + 1;
    }
    if (next !== info.chapters + 1)
      err(
        "content/journey/awards.json",
        "",
        `${b}'s arcs should end at chapter ${info.chapters}, not ${next - 1}`,
      );
  }
  content.awards.forEach((a, i) => {
    const at = `${i}`;
    if (a.rule.type === "book-complete" && !books.has(a.rule.book))
      err(a.file, `${at}.rule.book`, `unknown book "${a.rule.book}"`);
    if (a.rule.type === "bible-book" || a.rule.type === "bible-arc") {
      const info = bibleBooks.get(a.rule.book);
      if (!info)
        err(a.file, `${at}.rule.book`, `unknown book "${a.rule.book}"`);
      if (
        info &&
        a.rule.type === "bible-arc" &&
        (a.rule.from >= a.rule.to || a.rule.to > info.chapters)
      )
        err(
          a.file,
          `${at}.rule`,
          `an arc needs at least two chapters within ${info.name}'s ${info.chapters}`,
        );
      if (!a.reflect)
        err(
          a.file,
          `${at}.reflect`,
          "a bookmark needs its reflection question",
        );
    }
    if (a.reflect) prose(a.file, `${at}.reflect`, [a.reflect]);
    if (a.art && !fileExists(a.art.src))
      err(a.file, `${at}.art.src`, `no file at public${a.art.src}`);
    if (
      a.rule.type === "deep-dive-complete" &&
      !content.deepDives.some(
        (d) => a.rule.type === "deep-dive-complete" && d.id === a.rule.dive,
      )
    )
      err(a.file, `${at}.rule.dive`, `unknown deep dive "${a.rule.dive}"`);
    if (
      a.rule.type === "path-complete" &&
      !content.paths.some(
        (p) => a.rule.type === "path-complete" && p.id === a.rule.path,
      )
    )
      err(a.file, `${at}.rule.path`, `unknown path "${a.rule.path}"`);
    const kindFor = {
      "book-complete": "book",
      "bible-book": "bookmark",
      "bible-arc": "bookmark",
      "deep-dive-complete": "deep-dive",
      "path-complete": "path",
      marks: "marks",
    };
    if ((kindFor[a.rule.type as keyof typeof kindFor] ?? "habit") !== a.kind)
      err(
        a.file,
        `${at}.kind`,
        `kind "${a.kind}" doesn't match rule "${a.rule.type}"`,
      );
    if (a.quote) quote(a.file, `${at}.quote`, a.quote);
    prose(a.file, `${at}.meaning`, a.meaning);
  });

  // a progressive badge's tiers: one rule, rising, in order
  const series = new Map<string, typeof content.awards>();
  for (const a of content.awards)
    if (a.series) series.set(a.series, [...(series.get(a.series) ?? []), a]);
  for (const [id, tiers] of series) {
    const key = (a: (typeof tiers)[number]) =>
      a.rule.type === "marks" ? `marks:${a.rule.kind}` : a.rule.type;
    const size = (a: (typeof tiers)[number]) =>
      a.rule.type === "marks"
        ? a.rule.count
        : a.rule.type === "streak"
          ? a.rule.days
          : NaN;
    if (
      new Set(tiers.map(key)).size > 1 ||
      new Set(tiers.map((a) => a.kind)).size > 1
    )
      err(
        tiers[0].file,
        `series ${id}`,
        "a series' tiers need one rule and kind",
      );
    else if (tiers.some((a, i) => i > 0 && !(size(a) > size(tiers[i - 1]))))
      err(
        tiers[0].file,
        `series ${id}`,
        "a series' tiers must rise, in order (streak or marks)",
      );
  }

  return issues;
}

function main() {
  const strict = process.argv.includes("--strict");
  const { content, issues: loadIssues } = loadContent();
  const issues = [
    ...loadIssues,
    ...validate(content),
    ...checkSpeech(),
    ...checkCues(),
    ...checkClipTails(),
    ...checkNarrationRepeats(),
    ...checkNarrationKeys(),
    ...checkPronounce(),
    ...checkMediaTracked(),
    ...checkQuestionClips(),
    ...checkGlossaryTerms(),
  ];
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  for (const i of issues)
    console.log(
      `${i.level === "error" ? "✗" : "!"} ${i.file}${i.path ? ` [${i.path}]` : ""}: ${i.message}`,
    );
  const counts = `${content.sources.length} sources, ${content.entities.length} entities, ${content.books.length} books, ${content.ideas.length} key ideas, ${content.quizzes.length} quizzes, ${content.reference.length} Then & Now entries, ${content.echoes.length} echoes, ${content.paths.length} paths, ${content.journeys.length} journeys, ${content.deepDives.length} deep dives, ${content.stations.length} journey stations, ${content.awards.length} awards`;
  const drafts = [
    ...content.entities,
    ...content.books,
    ...content.ideas,
    ...content.quizzes,
    ...content.facts,
    ...content.echoes,
    ...content.reference,
    ...content.paths,
    ...content.journeys,
    ...content.deepDives,
    ...content.stations,
    ...content.awards,
    ...content.receptions,
  ].filter((x) => x.status === "draft").length;
  console.log(`\n${counts}; ${drafts} awaiting approval (status: draft)`);
  console.log(`${errors.length} error(s), ${warnings.length} warning(s)`);
  if (errors.length || (strict && warnings.length)) process.exit(1);
}

if (import.meta.filename === process.argv[1]) main();
