// A deep dive's narration, every line in the order a sitting is heard
// (dive-narration): the sitting's opening, then each section top to bottom
// as the sitting page shows it (dive-page.tsx, dive-section.tsx), then the
// sitting's close. Text on the page is read from the dive itself, word for
// word, so it never drifts from what is shown; the narrator's own lines
// (welcome, picture descriptions, lead-ins, the quiz's invitation, the
// close) come from content/deep-dives/narration/<dive>.json.
//
// Keys: `<sitting>/<part>` and `<section>/<part>`. A Bible quote is heard in
// its chapter's own reading after its lead-in (as a Path's readings are), so
// it has no clip of its own. "How we know", the links and the quiz's
// questions are left to the eye; the quiz waits for answers after its
// invitation.
import { readFileSync } from "node:fs";

const read = (p) => JSON.parse(readFileSync(p, "utf8"));

export const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A picture's part, by its file: `art-<file without /art/ and extension>`. */
export const artKey = (src) =>
  `art-${slug(src.replace(/^\/art\//, "").replace(/\.\w+$/, ""))}`;

/** Every src a dive picture can show: Myrtle's sketch, the painting, its swap. */
export const artSrcs = (art) =>
  art
    ? [art.sketch?.src, art.image?.src, art.image?.swap?.src].filter(Boolean)
    : [];

/** A sentence ends: a title said as a sentence ('Who was Moses?', never '?.'). */
const sentence = (t) =>
  /[.?!]["'’”]?$/.test(t.trim()) ? t.trim() : `${t.trim()}.`;

/**
 * The lines of a dive in heard order: [{ key, text, own, ...after }], `own`
 * true for the narrator's own words, false for text read off the page;
 * `picture` names the file a description is of (shown while it is heard)
 * and `choice` the group its description is one of (the slot's other
 * files: only the one shown is heard),
 * `plays` the Bible quote whose reading follows a lead-in, and `waits`
 * what the narrator waits for after the line: "answers" (a quiz) or "play"
 * (an interactive part the reader tries first).
 * `missing` collects narrator slots the narration file leaves empty.
 */
export function diveLines(diveId, { missing } = {}) {
  const d = read(`content/deep-dives/${diveId}.json`);
  const n = read(`content/deep-dives/narration/${diveId}.json`);
  const out = [];
  const page = (key, text) => text && out.push({ key, text, own: false });
  const own = (key, text, need = true, after = {}) => {
    if (text) out.push({ key, text, own: true, ...after });
    else if (need) missing?.push(key);
  };
  // prefix: `<sitting>/`, `<section>/`, or an insert's key and a dash
  const art = (prefix, a) => {
    const srcs = artSrcs(a);
    for (const src of srcs)
      own(`${prefix}${artKey(src)}`, n.art?.[src], true, {
        picture: src,
        // one picture shown of several (sketch, painting, swap): the
        // reader's settings pick it, and only its description is heard
        ...(srcs.length > 1 ? { choice: `${prefix}${artKey(srcs[0])}` } : {}),
      });
  };
  const sections = new Map(d.sections.map((s) => [s.id, s]));
  d.sittings.forEach((si) => {
    const say = n.sittings?.[si.id] ?? {};
    own(`${si.id}/welcome`, say.welcome);
    page(`${si.id}/opening`, `${sentence(si.title)} ${sentence(si.question)}`);
    art(`${si.id}/`, si.hero);
    for (const id of si.sections) {
      const s = sections.get(id);
      if (!s)
        throw new Error(`${diveId}: sitting ${si.id} names no section ${id}`);
      const ns = n.sections?.[id] ?? {};
      const num = d.sections.indexOf(s) + 1;
      page(`${id}/title`, `Part ${num}. ${sentence(s.title)}`);
      own(`${id}/intro`, ns.intro, false);
      art(`${id}/`, s.art);
      // (the schema's defaults: a section may leave these out)
      const body = s.body ?? [];
      const inserts = s.inserts ?? [];
      for (let p = 0; p <= body.length; p++) {
        inserts.forEach((x, j) => {
          if (x.after !== p) return;
          insert(`${id}/insert-${j}`, x, ns.inserts?.[j]);
        });
        if (p < body.length) page(`${id}/p-${p + 1}`, body[p]);
      }
      if (s.timeline)
        own(`${id}/timeline`, ns.timeline, true, { waits: "play" });
      if (s.views?.length) {
        own(`${id}/views`, ns.views);
        s.views.forEach((v, i) =>
          page(`${id}/view-${i + 1}`, `${sentence(v.tradition)} ${v.text}`),
        );
      }
      for (const q of s.quotes ?? [])
        own(`${id}/lead-in-${slug(q.ref)}`, ns.leadIns?.[q.ref], true, {
          plays: q.ref,
        });
      if (s.questions?.length)
        own(`${id}/quiz-intro`, ns.quizIntro, true, { waits: "answers" });
    }
    own(`${si.id}/close`, say.close);
    page(`${si.id}/bridge`, si.bridge);
  });
  return out;

  /** An insert: the narrator's lead-in, then what the page shows read out. */
  function insert(key, x, lead) {
    switch (x.kind) {
      case "figure":
        own(`${key}-lead`, lead, false);
        art(`${key}-`, x.art);
        page(`${key}-caption`, x.caption);
        return;
      case "fact":
        own(`${key}-lead`, lead, false);
        page(key, `Did you know? ${sentence(x.title)} ${x.text}`);
        return;
      case "pull":
        own(`${key}-lead`, lead, false);
        page(key, x.by ? `${x.text} ${sentence(x.by)}` : x.text);
        return;
      case "primary":
        own(`${key}-lead`, lead);
        page(key, `${x.text} ${sentence(x.cite)}${x.note ? ` ${x.note}` : ""}`);
        return;
      case "dating":
      case "tree":
        // an interactive part: the narrator says what it is and what to
        // try, then waits for Play
        own(`${key}-lead`, lead, true, { waits: "play" });
        return;
      case "gallery":
        own(`${key}-lead`, lead);
        x.items.forEach((it, i) => {
          art(`${key}-item-${i + 1}-`, it.art);
          page(`${key}-item-${i + 1}`, `${sentence(it.year)} ${it.caption}`);
        });
        return;
      default:
        throw new Error(`${key}: no narration for insert kind ${x.kind}`);
    }
  }
}
