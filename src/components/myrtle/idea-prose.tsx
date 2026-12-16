import "server-only";
import { splitDropCap } from "./drop-cap";
import { Cited } from "./footnote";
import { ProseText } from "./prose-text";
import type { KeyIdea } from "@/lib/content/schema";
import { restoreCites, type Notes } from "@/lib/content/footnotes";
import {
  ideaMentions,
  thenNowViews,
  visibleReference,
} from "@/lib/content/site-content";
import { chipParagraphs } from "@/lib/then-now";

/**
 * An idea's prose as `IdeaCards` shows it: Then & Now chips and mentions
 * (the people, places, objects and concepts it is tagged with), each marked
 * at its first appearance across the body and then "Go deeper". The drop-cap
 * initial is not part of the marked text; quotes are never marked. Shared by
 * the idea page, focus reading and Path sessions.
 *
 * Given `notes` (`ideaSources`), the idea's `[^source-id]` footnotes come
 * back as numbered superscripts where they were written
 * (idea-inline-sources); the chips are still found on the plain text.
 */
export function ideaProse(
  idea: Pick<KeyIdea, "body" | "deeper" | "tags" | "cited">,
  idPrefix: string,
  notes?: Notes,
) {
  const views = thenNowViews();
  const { mentions, views: mentionViews } = ideaMentions(idea.tags);
  const lead = (p: string) => splitDropCap(p).rest;
  const prose = [lead(idea.body[0]), ...idea.body.slice(1), ...idea.deeper];
  const cited =
    notes && idea.cited
      ? [
          lead(idea.cited.body[0]),
          ...idea.cited.body.slice(1),
          ...idea.cited.deeper,
        ]
      : undefined;
  const chipped = chipParagraphs(prose, visibleReference(), mentions).map(
    (segs, i) => (cited ? restoreCites(segs, (s) => s.text, cited[i]) : segs),
  );
  const text = (i: number) => (
    <ProseText
      key={i}
      segments={chipped[i]}
      views={views}
      mentions={mentionViews}
      idPrefix={idPrefix}
      text={
        cited && notes
          ? (t, k) => <Cited key={k} text={t} notes={notes} />
          : undefined
      }
    />
  );
  return {
    body: idea.body.map((_, i) => text(i)),
    deeper: idea.deeper.map((_, i) => text(idea.body.length + i)),
  };
}
