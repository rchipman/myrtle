/**
 * Checks shared by every picture record (BookArtImage): the licence its
 * credit names, and the nudity swap (Rob 2026-12-08). An artwork with nudity
 * is tagged `nudity: true` and carries a `swap`, the picture shown instead
 * when the reader turns on "Hide artworks with nudity". The swap is checked
 * like the image it stands in for, and never has nudity (or a swap) itself.
 */
import type { BookArtImage } from "../../src/lib/content/schema";

/** Open licences a picture may carry: public domain, CC0, CC BY, CC BY-SA. */
const OPEN =
  /public domain|no known copyright restrictions|\bCC0\b|\bCC BY(?:-SA)?\b/i;
/** Licences we can't use: non-commercial or no-derivatives. */
const CLOSED = /\bCC BY(?:-SA)?-(?:NC|ND)\b|\bCC BY-NC|all rights reserved/i;

export type PictureProblem = { path: string; message: string };

/**
 * A credit that names only its licence ("Public domain", "CC0, cropped"),
 * with no collection, artist or photographer. /how-we-built-this promises
 * historical art is credited to its collection beside the picture.
 */
export function namesOnlyLicence(credit: string): boolean {
  const rest = credit
    .replace(new RegExp(OPEN.source, "gi"), "")
    .replace(/via Wikimedia Commons|cropped|detail|\d+(?:\.\d+)?/gi, "")
    .replace(/[\s(),.;:-]/g, "");
  return rest === "";
}

function licence(
  img: { credit: string; sourceUrl: string },
  at: string,
): PictureProblem[] {
  const out: PictureProblem[] = [];
  if (!OPEN.test(img.credit) || CLOSED.test(img.credit))
    out.push({
      path: `${at}.credit`,
      message: `"${img.credit}" doesn't name an open licence (public domain, CC0, CC BY or CC BY-SA)`,
    });
  return out;
}

/**
 * Problems with one picture record at `at` (like "ruth.hero.image").
 * `exists` says whether a src is a file under public/. The image's own file
 * is checked by its caller, which words that message for its place.
 */
export function checkPicture(
  img: BookArtImage,
  at: string,
  exists: (src: string) => boolean,
): PictureProblem[] {
  const out = licence(img, at);
  if (img.nudity && !img.swap)
    out.push({
      path: `${at}.swap`,
      message:
        "an artwork marked nudity: true needs a swap (another picture to show when nudity is hidden)",
    });
  const swap = img.swap;
  if (!swap) return out;
  if (!img.nudity)
    out.push({
      path: `${at}.swap`,
      message: "a swap is only for an artwork marked nudity: true",
    });
  if (!exists(swap.src))
    out.push({
      path: `${at}.swap.src`,
      message: `image "${swap.src}" not found under public/`,
    });
  if (swap.src === img.src)
    out.push({
      path: `${at}.swap.src`,
      message: "the swap must be a different picture",
    });
  if ("nudity" in swap || "swap" in swap)
    out.push({
      path: `${at}.swap`,
      message:
        "a swap can't have nudity or a swap of its own: pick a picture without nudity",
    });
  if (img.status === "approved" && swap.status === "draft")
    out.push({
      path: `${at}.swap.status`,
      message: "an approved picture can't have a draft swap",
    });
  out.push(...licence(swap, `${at}.swap`));
  return out;
}
