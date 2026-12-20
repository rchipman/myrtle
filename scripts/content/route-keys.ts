/**
 * Writes .snapshot/route-keys.json, the keys the Proxy checks before a page
 * streams (soft-404-keys, src/lib/route-check.ts). Runs in prebuild after
 * content:snapshot, with --conditions=react-server for the server-only
 * content lookups.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ROUTE_KEYS_FILE } from "../../src/lib/route-check";
import { routeKeys } from "../../src/lib/route-keys";

const keys = routeKeys();
mkdirSync(dirname(ROUTE_KEYS_FILE), { recursive: true });
writeFileSync(ROUTE_KEYS_FILE, JSON.stringify(keys));
console.log(
  `route keys: ${keys.glossary.length} glossary, ${keys.reference.length} reference, ${keys.sessions.length} stops`,
);
