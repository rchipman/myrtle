/**
 * An entry's one sheet, ready to show (docs/plans/one-sheets.md): the filled
 * sections of its outline in order, each with its prose and its sourced
 * facts, and the two or three facts its hover card lifts. Sections with
 * nothing in them are left out.
 */
import type { Claim, Entity } from "./schema";
import { SHEETS, sheetTypeOf, type SheetType } from "../one-sheet";

export type SheetSectionView = {
  key: string;
  title: string;
  paragraphs: string[];
  claims: Claim[];
};

export type SheetView = {
  type: SheetType;
  label: string;
  sections: SheetSectionView[];
  /** Facts not yet placed in a section. */
  loose: Claim[];
};

export type HoverFact = { label: string; text: string };

export function sheetView(e: Entity): SheetView {
  const type = sheetTypeOf(e);
  const outline = SHEETS[type];
  const written = e.sheet?.sections ?? {};
  const sections = outline.sections
    .map((s) => ({
      key: s.key,
      title: s.title,
      paragraphs: written[s.key] ?? [],
      claims: e.claims.filter((c) => c.section === s.key),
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
 * filled, its first sentence (or its first fact), at most three.
 */
export function hoverFacts(e: Entity): HoverFact[] {
  const type = sheetTypeOf(e);
  const outline = SHEETS[type];
  const written = e.sheet?.sections ?? {};
  return outline.hover
    .flatMap((key) => {
      const title = outline.sections.find((s) => s.key === key)?.title ?? key;
      const para = written[key]?.[0];
      const claim = e.claims.find((c) => c.section === key);
      const text = para ? firstSentence(para) : claim?.text;
      return text ? [{ label: title, text }] : [];
    })
    .slice(0, 3);
}

/** Whether a sheet has anything beyond the summary to show. */
export const hasSheet = (e: Entity) =>
  (e.sheet && Object.keys(e.sheet.sections).length > 0) || e.claims.length > 0;
