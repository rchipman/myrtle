/**
 * Prints a passage from the local Bible text, one verse per line, so quotes can
 * be copied verbatim:  npm run verse -- "Ruth 1:16-17" [--kjv]
 */
import { isValidRef } from "../../src/lib/bible/reference";
import { getPassage } from "../../src/lib/bible/text-core";

const args = process.argv.slice(2);
const translation = args.includes("--kjv") ? "KJV" : "BSB";
const refs = args.filter((a) => !a.startsWith("--"));
if (!refs.length) {
  console.error('usage: npm run verse -- "Gen 1:1-3" [more refs] [--kjv]');
  process.exit(1);
}
for (const ref of refs) {
  if (!isValidRef(ref)) {
    console.error(`not a valid reference: ${ref}`);
    process.exitCode = 1;
    continue;
  }
  console.log(`# ${ref} (${translation})`);
  for (const v of getPassage(translation, ref))
    console.log(
      `${v.chapter}:${v.verse} ${v.omitted ? "[omitted in this translation]" : v.text}`,
    );
}
