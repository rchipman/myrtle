// A deep dive's narration script, sitting by sitting, for Rob to read
// (dive-narration; the Path's is narration-script.ts): every line in heard
// order, the narrator's own words apart from the page's text, where a Bible
// reading plays and where the narrator waits.
//
//   node scripts/audio/dive-narration-script.mjs <dive> [out.md]
//
// Without out.md it writes to ~/Projects/tfl/product/myrtle/reports/
// narration-scripts/dive-<dive>.md.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { diveLines } from "./dive-lines.mjs";

const [diveId, outArg] = process.argv.slice(2);
if (!diveId) {
  console.error("usage: dive-narration-script.mjs <dive> [out.md]");
  process.exit(1);
}
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const d = read(`content/deep-dives/${diveId}.json`);
const manifestFile = `data/audio/narration/dive-${diveId}.json`;
const voiced = existsSync(manifestFile) ? read(manifestFile) : {};
const sittingOf = new Map(d.sittings.map((s, i) => [s.id, i + 1]));
const sectionOf = new Map(d.sections.map((s) => [s.id, s]));

const lines = diveLines(diveId);
// a slot's pictures are alternatives (sketch, painting, swap): a reader
// hears one, so the length counts the longest of each
const longest = new Map();
let ms = 0;
for (const l of lines) {
  const t = voiced[l.key]?.ms ?? 0;
  if (l.choice) longest.set(l.choice, Math.max(longest.get(l.choice) ?? 0, t));
  else ms += t;
}
for (const t of longest.values()) ms += t;
const choices = (g) => lines.filter((l) => l.choice === g).length;
const out = [
  `# ${d.id[0].toUpperCase()}${d.id.slice(1)}: deep dive narration script, in heard order`,
  "",
  "Every clip a reader hears on the dive's sitting pages, top to bottom (scripts/audio/dive-lines.mjs). **Narrator** is what the narrator adds (welcomes, picture descriptions, lead-ins, the quiz's invitation, the close); **Page** is the dive's own text, read word for word. [Verses] marks where the Bible reading plays in its own voice; [Waits] where the narrator stops until the reader answers or presses play.",
  "",
  `Written by scripts/audio/dive-narration-script.mjs on ${new Date().toISOString().slice(0, 10)}: ${lines.length} clips, ${lines.filter((l) => l.own).length} the narrator's own, ${lines.filter((l) => voiced[l.key]).length} voiced, up to ${Math.round(ms / 60000)} minutes heard (one description of each picture slot).`,
];
let section = "";
for (const l of lines) {
  const [owner, part] = l.key.split("/");
  if (sittingOf.has(owner) && part === "welcome") {
    const si = d.sittings.find((s) => s.id === owner);
    out.push("", "---", "", `# Sitting ${sittingOf.get(owner)}: ${si.title}`);
    section = "";
  }
  if (sectionOf.has(owner) && owner !== section) {
    section = owner;
    out.push("", `## ${sectionOf.get(owner).title}`);
  }
  const who = l.own
    ? l.picture
      ? `Narrator: picture (${l.picture}${l.choice ? `; one of ${choices(l.choice)} for this slot, the one the reader's settings show` : ""})`
      : `Narrator: ${part}`
    : `Page: ${part}`;
  out.push("", `**${who}**`, "", l.text);
  if (l.plays) out.push("", `[Verses: ${l.plays}]`);
  if (l.waits)
    out.push(
      "",
      l.waits === "answers"
        ? "[Waits for the answers]"
        : "[Waits: the reader tries it, then presses play]",
    );
}
const file =
  outArg ??
  join(
    homedir(),
    "Projects/tfl/product/myrtle/reports/narration-scripts",
    `dive-${diveId}.md`,
  );
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, out.join("\n") + "\n");
console.log(`${file}: ${lines.length} clips`);
