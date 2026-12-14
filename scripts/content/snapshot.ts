/**
 * Writes the checked content to .snapshot/content.json for the production
 * server (see readContentSnapshot in src/lib/content/load.ts). Runs as the
 * prebuild step; stops the build if the content has errors.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  CONTENT_SNAPSHOT,
  loadContentOrThrow,
} from "../../src/lib/content/load";

const content = loadContentOrThrow();
mkdirSync(dirname(CONTENT_SNAPSHOT), { recursive: true });
writeFileSync(CONTENT_SNAPSHOT, JSON.stringify(content));
console.log(`content snapshot: ${CONTENT_SNAPSHOT}`);
