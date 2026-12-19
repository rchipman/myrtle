/**
 * Outside pictures' credit lines (r2-art-credits, 2026-12-19). A CC BY or
 * BY-SA picture is resized and usually cropped for the page, and the licence
 * asks that changes be indicated, so its credit says "adapted" (true of a
 * resized file shown whole in the lightbox too) when the record doesn't already (review finding 33: in the component, not per record). The
 * licence is found in the credit so a caption can link its deed.
 */

/** "CC BY-SA 3.0", or a ported one such as "CC BY-SA 3.0 AT". */
const CC = /\bCC BY(-SA)? (\d\.\d)(?: ([A-Za-z]{2})(?![A-Za-z]))?/;
const CHANGE_NOTED = /\b(cropped|adapted|detail|resized)\b/i;

/** The Creative Commons deed for a licence name such as "CC BY-SA 4.0". */
export function licenceUrl(licence: string): string | undefined {
  const m = CC.exec(licence);
  if (!m) return undefined;
  const port = m[3] ? `${m[3].toLowerCase()}/` : "";
  return `https://creativecommons.org/licenses/${m[1] ? "by-sa" : "by"}/${m[2]}/${port}`;
}

/** The credit with ", adapted" at its end when it has a CC licence and doesn't
 *  say how the picture was changed (as the records that do say it, at the end). */
export function creditLine(credit: string): string {
  if (!CC.test(credit) || CHANGE_NOTED.test(credit)) return credit;
  return `${credit.trim().replace(/\.$/, "")}, adapted`;
}

/**
 * The credit split around its licence, for a caption that links the deed:
 * text before, the licence and its url, and text after (with "adapted").
 */
export function creditParts(
  credit: string,
): { before: string; licence: string; url: string; after: string } | undefined {
  const line = creditLine(credit);
  const m = CC.exec(line);
  if (!m) return undefined;
  return {
    before: line.slice(0, m.index),
    licence: m[0],
    url: licenceUrl(m[0])!,
    after: line.slice(m.index + m[0].length),
  };
}
