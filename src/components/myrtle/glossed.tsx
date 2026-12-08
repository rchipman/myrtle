import type { ReactNode } from "react";
import {
  textMentions,
  thenNowViews,
  visibleReference,
} from "@/lib/content/site-content";
import { chipParagraphs } from "@/lib/then-now";
import { ProseText } from "./prose-text";

/**
 * Any page's prose with its glossary names and Then & Now words marked, each
 * with its card (Rob, 2026-12-08: "or just everywhere maybe, as a rule"). Pass
 * every run of text on the page (or in one section) together: each name is
 * marked once, at its first appearance across them all. Server only; the
 * reader picks how they are marked, or none (lib/prefs.ts, marks).
 *
 *   const say = glossed([a.text, b.text], "how");
 *   <p>{say[0]}</p> <p>{say[1]}</p>
 */
export function glossed(
  texts: string[],
  idPrefix: string,
  opts: { self?: string } = {},
): ReactNode[] {
  const { mentions, views } = textMentions(texts, {}, opts.self);
  const chipped = chipParagraphs(texts, visibleReference(), mentions);
  const terms = thenNowViews();
  return chipped.map((segments, i) => (
    <ProseText
      key={i}
      segments={segments}
      views={terms}
      mentions={views}
      idPrefix={`${idPrefix}-${i}`}
      plain
    />
  ));
}
