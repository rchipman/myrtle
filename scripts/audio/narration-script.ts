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
import { isValidRef } from "../../src/lib/bible/reference";
import { isWorkQuote } from "../../src/lib/content/schema";
import { visiblePath } from "../../src/lib/content/paths";
import {
  stopScript,
  type NarrationPart,
} from "../../src/lib/content/stop-narration";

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
 * and a side stop's next. */
const LATER = ["see-it", "spotlight", "review", "reflect", "next"];
const rank = (id: string) => {
  if (id === "where") return 0;
  const m = /^(read|check)-(\d+)$/.exec(id);
  if (m) return 2 + Number(m[2]) * 2 + (m[1] === "check" ? 1 : 0);
  const later = LATER.indexOf(id);
  return 1000 + (later < 0 ? LATER.length : later);
};

/** What a clip is, from its file name: `<stop>--welcome`, `_idea--babel`. */
function label(p: Extract<NarrationPart, { kind: "clip" }>) {
  const file = p.src
    .split("/")
    .pop()!
    .replace(/\.mp3$/, "");
  const [owner, part] = file.split("--");
  const who = owner === "_idea" ? "Slide text" : "Narrator's frame";
  const mode =
    p.mode === "explorer"
      ? " (Explorer only)"
      : p.mode === "scholar"
        ? " (Scholar only)"
        : "";
  const fresh = p.welcome ? " (only when arriving fresh)" : "";
  const earned = p.further ? " (once the card is earned)" : "";
  return `**${who}: ${part}**${mode}${fresh}${earned}`;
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
    const arcAfter = road[i + 1]?.arc;
    const script = stopScript({
      path: pathId,
      stop: s.id,
      arc: s.arc,
      arcEnds: !side && !!s.arc && arcAfter !== s.arc,
      last: !side && i === road.length - 1,
      side,
      ideas: s.ideaViews.map((k) => ({
        id: k.id,
        verses: k.verses,
        whereToRead: k.whereToRead,
        quotes: k.quotes.flatMap((q) =>
          !isWorkQuote(q) && isValidRef(q.ref) ? [q.ref] : [],
        ),
        // as idea-cards' hasFurther: its invitation is heard once the card
        // is earned
        further:
          k.whereToRead.length > 0 ||
          k.deeper.length > 0 ||
          k.claims.length > 0,
      })),
      seeRef: s.seeIt?.ref,
    });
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
        if (p.kind === "clip") out.push("", label(p), "", p.text);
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
