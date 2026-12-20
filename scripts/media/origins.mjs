// The sites allowed to use the media host's files (media-to-r2,
// media-bot-guard): the CORS rules the sync sets on the bucket and the
// Cloudflare rule that refuses other sites' embeds read the same list.
// MEDIA_EXTRA_ORIGINS adds more, comma-separated (the studio hub's review
// copy on the tailnet, say), without putting a private name in the repo.

export const SITE_ORIGINS = [
  "https://myrtlebible.org",
  "https://www.myrtlebible.org",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

/** @param {Record<string, string | undefined>} [env] */
export function mediaOrigins(env = process.env) {
  const extra = (env.MEDIA_EXTRA_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(canonical);
  return [...new Set([...SITE_ORIGINS, ...extra])];
}

/**
 * An origin as a browser writes it (lower case, no default port), since the
 * Referer prefix and the CORS match are exact; anything more is refused.
 */
function canonical(s) {
  let u;
  try {
    u = new URL(s);
  } catch {
    throw new Error(`MEDIA_EXTRA_ORIGINS: ${s} is not an origin`);
  }
  if (
    !["http:", "https:"].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    (u.pathname !== "/" && u.pathname !== "") ||
    // a plain host name or address: no wildcard, nothing XML would trip on
    !/^[a-z0-9.-]+$/.test(u.hostname)
  )
    throw new Error(`MEDIA_EXTRA_ORIGINS: ${s} is not an origin`);
  return u.origin;
}
