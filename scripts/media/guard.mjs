#!/usr/bin/env node
// Keeps bots and other sites from running up the media host
// (media-bot-guard, Rob 2026-12-20: "I don't want to get blindsided with a
// bill"). Puts two rules on myrtlebible.org's Cloudflare zone, both scoped
// to the media host and named "myrtle-media: ..." so a second run replaces
// them and leaves any other rule on the zone alone:
//
// 1. Embeds from other sites are refused: a request whose Referer is set and
//    isn't one of Myrtle's own origins (origins.mjs) is blocked. An empty
//    Referer passes: Vercel's image resizer, a reader opening a file's
//    link, and apps send none.
// 2. A per-visitor rate limit on audio: more than AUDIO_PER_10S requests in
//    10 seconds from one address is blocked for 10 seconds (the Free plan's
//    only window). Playing a chapter with its sound beds is a few range
//    requests per file, far below it; a loop on one file hits it in seconds.
//    Art is left out: pictures reach readers through Vercel's resizer, whose
//    few addresses fetch for everyone and must never be throttled.
//
// Bot Fight Mode stays off on purpose: on the Free plan no rule can exempt
// Vercel's resizer from its challenge, so it would break every picture.
//
//   npm run media:guard              apply the rules
//   npm run media:guard -- --dry-run print what it would send
//
// Settings as media:sync reads them: NEXT_PUBLIC_MEDIA_BASE (the host),
// CF_ZONE_ID and CF_API_TOKEN (Zone WAF Edit on myrtlebible.org), and
// MEDIA_EXTRA_ORIGINS for more allowed sites.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { mediaOrigins } from "./origins.mjs";
import { ENV_FILES } from "./sync-r2.mjs";

const ROOT = new URL("../../", import.meta.url).pathname;
export const TAG = "myrtle-media:";
export const AUDIO_PER_10S = 120;

const quote = (s) => JSON.stringify(s);

/** The two rules for a media host, as the Rulesets API takes them. */
export function guardRules(host, origins) {
  const ours = origins
    .map((o) => `starts_with(http.referer, ${quote(`${o}/`)})`)
    .join(" or ");
  return {
    http_request_firewall_custom: {
      description: `${TAG} refuse other sites' embeds`,
      expression: `(http.host eq ${quote(host)} and http.referer ne "" and not (${ours}))`,
      action: "block",
      enabled: true,
    },
    http_ratelimit: {
      description: `${TAG} audio per visitor`,
      // The Free plan lets a rate limit read the path only, not the host.
      // Zone-wide is still the media host alone: myrtlebible.org and www
      // are DNS-only (grey cloud), so their traffic never passes Cloudflare.
      expression: `(starts_with(http.request.uri.path, "/audio/"))`,
      action: "block",
      enabled: true,
      ratelimit: {
        characteristics: ["ip.src", "cf.colo.id"],
        period: 10,
        requests_per_period: AUDIO_PER_10S,
        mitigation_timeout: 10,
      },
    },
  };
}

/**
 * A phase's rules now, or null when the reply doesn't say. The PUT replaces
 * the whole phase, so it starts empty only on Cloudflare's 404 (no ruleset
 * yet), never from a reply whose rules aren't a list.
 */
export function currentRules(status, json) {
  if (status === 404) return [];
  const rules = json?.result?.rules;
  return status === 200 && Array.isArray(rules) ? rules : null;
}

/** A phase's rules with ours replaced and everyone else's kept as they were. */
export function merge(existing, rule) {
  const keep = (existing ?? [])
    .filter((r) => !String(r.description ?? "").startsWith(TAG))
    .map(
      ({
        id,
        action,
        expression,
        description,
        enabled,
        action_parameters,
        ratelimit,
        logging,
      }) =>
        Object.fromEntries(
          Object.entries({
            id,
            action,
            expression,
            description,
            enabled,
            action_parameters,
            ratelimit,
            logging,
          }).filter(([, v]) => v !== undefined),
        ),
    );
  return [...keep, rule];
}

async function api(method, path, body) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.CF_API_TOKEN}`,
      "content-type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function main() {
  for (const f of ENV_FILES) {
    if (existsSync(join(ROOT, f))) process.loadEnvFile(join(ROOT, f));
  }
  const dry = process.argv.includes("--dry-run");
  const base = (process.env.NEXT_PUBLIC_MEDIA_BASE ?? "").trim();
  const host = base
    ? new URL(base).hostname
    : (process.env.MEDIA_HOST ?? "media.myrtlebible.org");
  const rules = guardRules(host, mediaOrigins());
  if (dry) {
    console.log(JSON.stringify(rules, null, 2));
    return;
  }
  const zone = process.env.CF_ZONE_ID;
  if (!zone || !process.env.CF_API_TOKEN) {
    console.error(
      "media:guard: CF_ZONE_ID and CF_API_TOKEN are needed (in .env, never committed)",
    );
    process.exit(1);
  }
  for (const [phase, rule] of Object.entries(rules)) {
    const path = `/zones/${zone}/rulesets/phases/${phase}/entrypoint`;
    const got = await api("GET", path);
    if (got.status !== 200 && got.status !== 404)
      throw new Error(
        `${phase}: ${got.status} ${JSON.stringify(got.json?.errors ?? got.json)}`,
      );
    const before = currentRules(got.status, got.json);
    if (!before)
      throw new Error(
        `${phase}: the current rules didn't read; nothing changed`,
      );
    const put = await api("PUT", path, { rules: merge(before, rule) });
    if (put.status !== 200)
      throw new Error(
        `${phase}: ${put.status} ${JSON.stringify(put.json?.errors ?? put.json)}`,
      );
    console.log(`media:guard: ${rule.description} on ${host}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(`media:guard: ${e.message}`);
    process.exit(1);
  });
}
