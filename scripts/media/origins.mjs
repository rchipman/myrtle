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
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  for (const o of extra) {
    if (!/^https?:\/\/[a-z0-9.:-]+$/i.test(o))
      throw new Error(`MEDIA_EXTRA_ORIGINS: ${o} is not an origin`);
  }
  return [...new Set([...SITE_ORIGINS, ...extra])];
}
