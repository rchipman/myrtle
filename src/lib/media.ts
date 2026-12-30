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
 * uses to the media host under /readings/<host><path>, made smaller as AAC,
 * so each .mp3 there is an .m4a here.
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
  const path = u.pathname.replace(/\.mp3$/i, ".m4a");
  return `${base}${READINGS}${u.hostname}${path}${u.search}${u.hash}`;
}

/** True when a path or URL is fetched from the media host. */
export function onMediaHost(src: string, base: string = MEDIA_BASE): boolean {
  return base !== "" && mediaUrl(src, base).startsWith(`${base}/`);
}

/**
 * The file the boot probe asks the media host for (media-fail-soft): the
 * hand of God mark, 7 KB, used on every God medallion, so it is always in the
 * bucket. A picture, not a fetch, so neither CORS nor the CSP's connect-src
 * stand in the way; a picture's error fires on a refused reply (a block, a
 * cap) as well as on a host that does not answer.
 */
export const MEDIA_PROBE = "/art/marks/god-hand.webp";

/** The boot script's queue of pictures that failed before hydration. */
const FAILED_QUEUE = "__myrtleFailedPictures";
/** Set once the app has mounted: from then on a failure is marked at once. */
const FAILED_LIVE = "__myrtleFailedLive";

/**
 * Once the app has mounted (MediaFailSoft, in the root layout): marks the
 * pictures that failed before hydration and has the boot script mark later
 * ones at once. One that has loaded since, or left the page, is let be.
 */
export function markFailedPictures(w: Window = window) {
  const g = w as unknown as Record<string, unknown>;
  g[FAILED_LIVE] = true;
  const q = (g[FAILED_QUEUE] as HTMLImageElement[] | undefined) ?? [];
  for (const img of q.splice(0))
    if (img.isConnected && !(img.complete && img.naturalWidth > 0))
      img.setAttribute("data-failed", "");
}

/**
 * Before first paint (media-fail-soft, Rob 2026-12-20: a spending cap or a
 * block must never break a page):
 * - every <img> that fails to load gets data-failed, which globals.css turns
 *   into the hatched "picture to come" slot (the same as AI art off), and
 *   loses it if a later source loads. Error events don't bubble, so the
 *   listener is on the capture phase, and it is there before the body parses.
 *   An attribute React didn't render is a hydration mismatch, so the
 *   pictures next/image draws (data-nimg) are left to FailSoftImage, which
 *   marks one once it has mounted, however late its part of the page
 *   hydrates; a plain <img> that fails before the app has mounted is queued
 *   and markFailedPictures marks it then.
 * - with a media host set, one small picture is asked of it, with an hourly
 *   query so a cached copy can't hide an outage; if it fails,
 *   <html data-listening="resting"> hides the controls marked data-listen
 *   (the audio Myrtle serves itself) and shows the quiet note in their place.
 */
export function mediaBootScript(base: string = MEDIA_BASE): string {
  const pictures = `var d=document,w=window,q=w.${FAILED_QUEUE}=[];d.addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="IMG"&&!t.hasAttribute("data-nimg")){if(w.${FAILED_LIVE})t.setAttribute("data-failed","");else q.push(t)}},true);d.addEventListener("load",function(e){var t=e.target;if(t&&t.tagName==="IMG"&&t.hasAttribute("data-failed"))t.removeAttribute("data-failed")},true);`;
  const probe = base
    ? `var i=new Image();i.onerror=function(){d.documentElement.dataset.listening="resting"};i.src=${JSON.stringify(base + MEDIA_PROBE + "?probe=")}+Math.floor(Date.now()/36e5);`
    : "";
  return `(()=>{try{${pictures}${probe}}catch(e){}})();`;
}
