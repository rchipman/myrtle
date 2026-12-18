/**
 * An entry's one sheet, ready to show (docs/plans/one-sheets.md): the filled
 * sections of its outline in order, each with its prose and its sourced
 * facts, and the two or three facts its hover card lifts. Sections with
 * nothing in them are left out.
 */
import type { BookArtImage, Claim, Entity } from "./schema";
import { stripCites } from "./footnotes";
import { SHEETS, THEN, sheetTypeOf, type SheetType } from "../one-sheet";
import { ERAS, type EraId } from "../story";

export type SheetSectionView = {
  key: string;
  title: string;
  paragraphs: string[];
  claims: Claim[];
  stats: { value: string; label: string; source: string }[];
  callout?: { kind: CalloutKind; text: string };
  figure?: BookArtImage;
};

export type CalloutKind = "did-you-know" | "in-dispute" | "look-closer";
export const CALLOUT_TITLE: Record<CalloutKind, string> = {
  "did-you-know": "Did you know?",
  "in-dispute": "Scholars disagree",
  "look-closer": "Look closer",
};

export type SheetView = {
  type: SheetType;
  label: string;
  sections: SheetSectionView[];
  /** Facts not yet placed in a section. */
  loose: Claim[];
};

export type HoverFact = { label: string; text: string };

export function sheetView(
  e: Pick<Entity, "sheet" | "claims">,
  type: SheetType = sheetTypeOf(e as Entity),
): SheetView {
  const outline = SHEETS[type];
  const written = e.sheet?.sections ?? {};
  const sections = outline.sections
    .map((s) => ({
      key: s.key,
      title: s.title,
      paragraphs: written[s.key] ?? [],
      claims: e.claims.filter((c) => c.section === s.key),
      stats: e.sheet?.stats[s.key] ?? [],
      callout: e.sheet?.callouts[s.key],
      figure: e.sheet?.figures[s.key],
    }))
    .filter((s) => s.paragraphs.length > 0 || s.claims.length > 0);
  return {
    type,
    label: outline.label,
    sections,
    loose: e.claims.filter((c) => !c.section),
  };
}

/** The first sentence of a paragraph: what a card has room for. */
const firstSentence = (p: string) => {
  const m = p.match(/^.+?[.!?](?=\s+[A-Z“"(]|\s*$)/);
  return (m ? m[0] : p).trim();
};

/**
 * The hover card's facts: for each of the sheet's hover sections that is
 * filled, its short hover line, else its first sentence (or first fact), at
 * most three. The card shows each on one line. "Then" is the entry's line
 * for `era` (the chapter being read), else its earliest one.
 */
export function hoverFacts(
  e: Pick<Entity, "sheet" | "claims">,
  era?: EraId,
  type: SheetType = sheetTypeOf(e as Entity),
): HoverFact[] {
  const outline = SHEETS[type];
  const written = e.sheet?.sections ?? {};
  return outline.hover
    .flatMap(([key, title]) => {
      if (key === THEN) {
        const line = thenLine(e, era);
        return line ? [{ label: title, text: line }] : [];
      }
      const short = e.sheet?.hover[key];
      const para = written[key]?.[0];
      const claim = e.claims.find((c) => c.section === key);
      const text =
        short ?? (para ? firstSentence(stripCites(para)) : claim?.text);
      return text ? [{ label: title, text }] : [];
    })
    .slice(0, 3);
}

/** Whether a sheet has anything beyond the summary to show. */
export const hasSheet = (e: Entity) =>
  (e.sheet && Object.keys(e.sheet.sections).length > 0) || e.claims.length > 0;

/** Its line for an era, else (no era, or none written for it) its earliest. */
export function thenLine(
  e: Pick<Entity, "sheet">,
  era?: EraId,
): string | undefined {
  const eras = e.sheet?.eras ?? {};
  if (era && eras[era]) return eras[era];
  return ERAS.map((x) => eras[x.id]).find(Boolean);
}

/** Every era line it has, in story order, for the sheet page. */
export const eraLines = (e: Entity) =>
  ERAS.flatMap((x) => {
    const text = e.sheet?.eras?.[x.id];
    return text ? [{ era: x.id, label: x.label, text }] : [];
  });
