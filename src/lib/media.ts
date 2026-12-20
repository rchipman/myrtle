/**
 * Where art and narration are served from (media-to-r2, 2026-12-20).
 *
 * NEXT_PUBLIC_MEDIA_BASE names the media host, e.g.
 * "https://media.myrtlebible.org": a Cloudflare R2 bucket that holds the
 * same files as public/art and public/audio under the same paths, uploaded
 * by scripts/media/sync-r2.mjs. R2 charges nothing for downloads, so a busy
 * month costs no more than a quiet one. Empty or unset, every path stays as
 * it is and the files come from Vercel as before.
 *
 * Paths in content and code stay site-relative ("/art/books/ruth/hero.webp")
 * so checks that read them (schema, the hero's book art, the AI art filter in
 * globals.css) are unchanged; the host goes on only where a file is fetched:
 * MediaImage (next/image), artBg, and the audio players.
 */
export const MEDIA_BASE = mediaBase(process.env.NEXT_PUBLIC_MEDIA_BASE);

/** The folders under public/ that live on the media host. */
export const MEDIA_DIRS = ["art", "audio"] as const;

/**
 * The media host's origin from the setting, or "" when unset. Only a bare
 * https origin passes (http on this Mac, for a local stand-in host): a typo
 * here would break every picture, so it stops the build instead.
 */
export function mediaBase(v: string | undefined): string {
  const s = (v ?? "").trim();
  if (!s) return "";
  let u: URL | null = null;
  try {
    u = new URL(s);
  } catch {}
  const local = u?.hostname === "127.0.0.1" || u?.hostname === "localhost";
  const ok =
    u &&
    (u.protocol === "https:" || (local && u.protocol === "http:")) &&
    !u.username &&
    !u.search &&
    !u.hash &&
    (u.pathname === "/" || u.pathname === "");
  if (!ok || !u) {
    throw new Error(
      `NEXT_PUBLIC_MEDIA_BASE must be an origin like https://media.myrtlebible.org, not ${JSON.stringify(v)}`,
    );
  }
  return u.origin;
}

/** True for a site path that lives on the media host when one is set. */
export function isMediaPath(path: string): boolean {
  return MEDIA_DIRS.some((d) => path.startsWith(`/${d}/`));
}

/**
 * The URL to fetch a site path from: on the media host when one is set and
 * the path is art or audio, otherwise the path unchanged (other sites' URLs,
 * blob: and data: URLs, the site's own pages and fonts). With the readings
 * mirror on, a Bible reading from openbible.com or archive.org comes from
 * the media host's copy too.
 */
export function mediaUrl(
  path: string,
  base: string = MEDIA_BASE,
  mirror: boolean = READINGS_MIRROR,
): string {
  if (!base) return path;
  if (isMediaPath(path)) return `${base}${path}`;
  return mirror ? (mirroredUrl(path, base) ?? path) : path;
}

/**
 * The Bible readings' own hosts (readings-mirror-r2): Bob Souer's BSB and
 * openbible.com's other voices, and LibriVox's KJV on archive.org, all
 * public domain. scripts/media/mirror-readings.mjs copies the files Myrtle
 * uses to the media host under /readings/<host><path>.
 */
export const READING_HOSTS = [
  "openbible.com",
  "archive.org",
  "www.archive.org",
] as const;

/**
 * NEXT_PUBLIC_READINGS_MIRROR=1 plays the readings from the media host's
 * copies. Its own switch, turned on once the mirror is filled, so the media
 * host can go live before every reading is copied.
 */
export const READINGS_MIRROR =
  process.env.NEXT_PUBLIC_READINGS_MIRROR === "1" && MEDIA_BASE !== "";

const READINGS = "/readings/";

/** A reading's URL on the media host, or null for anything else. */
export function mirroredUrl(url: string, base: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (!(READING_HOSTS as readonly string[]).includes(u.hostname)) return null;
  if (!/\.mp3$/i.test(u.pathname)) return null;
  return `${base}${READINGS}${u.hostname}${u.pathname}${u.search}${u.hash}`;
}

/** The source of a mirrored reading's URL, or null when it isn't one. */
export function readingSource(
  url: string,
  base: string = MEDIA_BASE,
): string | null {
  if (!base || !url.startsWith(`${base}${READINGS}`)) return null;
  const rest = url.slice(base.length + READINGS.length);
  const host = rest.split("/")[0];
  if (!(READING_HOSTS as readonly string[]).includes(host)) return null;
  return `https://${rest}`;
}

/**
 * If a mirrored reading fails to load (a file the mirror hasn't copied, the
 * media host down), play it from its source instead, resuming if the reader
 * had pressed play. Once per element; later failures are left to the player.
 */
export function fallBackToSource(el: HTMLAudioElement) {
  if (!READINGS_MIRROR || el.dataset.fallback) return;
  el.dataset.fallback = "1";
  let wanted = false;
  el.addEventListener("play", () => (wanted = true));
  el.addEventListener("pause", () => (wanted = false));
  el.addEventListener("error", () => {
    const from = readingSource(el.currentSrc || el.src);
    if (!from) return;
    el.src = from;
    el.load();
    if (wanted) void el.play().catch(() => {});
  });
}
