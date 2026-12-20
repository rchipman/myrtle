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
 * blob: and data: URLs, the site's own pages and fonts).
 */
export function mediaUrl(path: string, base: string = MEDIA_BASE): string {
  return base && isMediaPath(path) ? `${base}${path}` : path;
}
