/**
 * A path's narration script, in path order, for Rob to read
 * (Rob, 2026-12-21: "when a path's narration is written or re-voiced, write
 * its script to ~/Projects/tfl/product/myrtle/reports/narration-scripts/
 * <path>.md"). Every clip a reader hears, stop by stop and step by step, as
 * the stop page plays it (stopScript): the narrator's frame apart from the
 * slide text, the Bible readings marked, side stops inline after the stop
 * they leave from.
 *
 *   npx tsx --conditions=react-server scripts/audio/narration-script.ts <path> [out.md]
 *
 * Without out.md it writes to the reports folder above.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { findSession, visiblePath } from "../../src/lib/content/paths";
import { scriptFor } from "../../src/lib/content/path-scripts";
import { type NarrationPart } from "../../src/lib/content/stop-narration";

const [pathId, outArg] = process.argv.slice(2);
if (!pathId) {
  console.error("usage: narration-script.ts <path> [out.md]");
  process.exit(1);
}
const path = visiblePath(pathId);
if (!path) throw new Error(`no path ${pathId}`);

const STEP: Record<string, string> = {
  where: "Where we are",
  "see-it": "See it",
  spotlight: "Spotlight",
  review: "Review (when due)",
  reflect: "Reflect",
  next: "Next",
};
const stepName = (id: string) =>
  STEP[id] ??
  id.replace(
    /^(\w)(\w*)-(\d+)$/,
    (_, a, b, n) => `${a.toUpperCase()}${b} ${n}`,
  );

/** Steps in the order the stop shows them (path/[session]/page.tsx): where,
 * each read and its check, see it, spotlight, review (when due), reflect,
 * the stamp, and a side stop's next. */
const LATER = ["see-it", "spotlight", "review", "reflect", "stamp", "next"];
const rank = (id: string) => {
  if (id === "where") return 0;
  const m = /^(read|check)-(\d+)$/.exec(id);
  if (m) return 2 + Number(m[2]) * 2 + (m[1] === "check" ? 1 : 0);
  const later = LATER.indexOf(id);
  return 1000 + (later < 0 ? LATER.length : later);
};

/** A part's own words: a piece of an idea's clip says its slides' alone
 * (picture-told-after-its-own-slide). */
function said1(p: Extract<NarrationPart, { kind: "clip" }>) {
  const from = p.words?.find((w) => w[2] >= (p.start ?? 0))?.[0];
  const next = p.end && p.words?.find((w) => w[2] >= p.end!)?.[0];
  return p.text.slice(p.start ? from : 0, next || undefined).trim();
}

/** What a clip is, from its file name: `<stop>--welcome`, `_idea--babel`. */
function label(p: Extract<NarrationPart, { kind: "clip" }>) {
  const file = p.src
    .split("/")
    .slice(-2)
    .join("/")
    .replace(/\.mp3(\?.*)?$/, "");
  // a Go further read aloud is a folder of its own: _further--<idea>/claim-2
  // (go-further-narrated); anything else is <owner>--<part> in the path's
  const [dir, base] = file.split("/");
  const further = dir.startsWith("_further--");
  const [owner, part] = further
    ? [dir.split("--")[0], `${dir.split("--")[1]}, ${base}`]
    : base.split("--");
  const who =
    owner === "_idea" || (further && /^(deeper|claim)-\d+$/.test(base))
      ? "Slide text"
      : p.picture
        ? `Picture (${p.picture}${p.view ? `, AI art ${p.view === "ai" ? "on" : "off"} only` : ""}${p.modest === undefined ? "" : `, nudity ${p.modest ? "hidden" : "shown"}`})`
        : "Narrator's frame";
  const mode =
    p.mode === "explorer"
      ? " (Explorer only)"
      : p.mode === "scholar"
        ? " (Scholar only)"
        : "";
  const fresh = p.welcome ? " (only when arriving fresh)" : "";
  const earned = p.further ? " (once the card is earned)" : "";
  const asides = p.aside
    ? " (with Asides on)"
    : p.noAsides
      ? " (with Asides off)"
      : "";
  return `**${who}: ${part}**${mode}${fresh}${earned}${asides}`;
}

const out: string[] = [
  `# ${path.title}: narration script, in path order`,
  "",
  "Every clip a reader hears, stop by stop and step by step, as the stop page plays it (lib/content/stop-narration.ts). **Narrator's frame** is what the narrator says around the slides (welcome, arc intro, picture, bridges, the world around the story, lead-ins to verses, recaps, quiz intro, reflect, handoff); **Slide text** is the idea itself, read from the deck. [Verses] marks where the Bible reading plays. Side stops sit after the stop they leave from.",
  "",
  `Written by scripts/audio/narration-script.ts from data/audio/narration/${pathId}.json on ${new Date().toISOString().slice(0, 10)}.`,
];

const road = path.sessions;
let missing = 0;
road.forEach((session, i) => {
  const stops = [
    { s: session, side: false, n: i + 1 },
    ...(path.sideStops ?? [])
      .filter((x) => x.after === session.id)
      .map((s) => ({ s, side: true, n: 0 })),
  ];
  for (const { s, side, n } of stops) {
    // as the stop's page builds it, slide pictures placed (path-scripts.ts)
    const found = findSession(s.id);
    const script = found ? scriptFor(found) : undefined;
    out.push(
      "",
      "---",
      "",
      side ? `# Side stop: ${s.title}` : `# Stop ${n}: ${s.title}`,
    );
    // a partial manifest still gives every stop a script (Reflect's
    // pause), so a stop counts as voiced only with a clip in it
    if (
      !script ||
      !Object.values(script)
        .flat()
        .some((p) => p.kind === "clip")
    ) {
      out.push("", "(no narration voiced yet)");
      missing++;
      continue;
    }
    const steps = Object.entries(script).sort(([a], [b]) => rank(a) - rank(b));
    for (const [step, parts] of steps) {
      const said = parts.filter((p) => p.kind !== "pause");
      if (!said.length) continue;
      out.push("", `## ${stepName(step)}`);
      for (const p of said) {
        if (p.kind === "clip") out.push("", label(p), "", said1(p));
        else if (p.kind === "verses") out.push("", `[Verses: ${p.ref}]`);
      }
    }
  }
});

const file =
  outArg ??
  join(
    homedir(),
    "Projects/tfl/product/myrtle/reports/narration-scripts",
    `${pathId}.md`,
  );
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, out.join("\n") + "\n");
console.log(
  `${file}: ${road.length} stops${missing ? `, ${missing} with no narration yet` : ""}`,
);
