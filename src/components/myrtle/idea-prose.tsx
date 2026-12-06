import "server-only";
import { splitDropCap } from "./drop-cap";
import { ProseText } from "./prose-text";
import type { KeyIdea } from "@/lib/content/schema";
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
 */
export function ideaProse(
  idea: Pick<KeyIdea, "body" | "deeper" | "tags">,
  idPrefix: string,
) {
  const views = thenNowViews();
  const { mentions, views: mentionViews } = ideaMentions(idea.tags);
  const prose = [
    splitDropCap(idea.body[0]).rest,
    ...idea.body.slice(1),
    ...idea.deeper,
  ];
  const chipped = chipParagraphs(prose, visibleReference(), mentions);
  const text = (i: number) => (
    <ProseText
      key={i}
      segments={chipped[i]}
      views={views}
      mentions={mentionViews}
      idPrefix={idPrefix}
    />
  );
  return {
    body: idea.body.map((_, i) => text(i)),
    deeper: idea.deeper.map((_, i) => text(idea.body.length + i)),
  };
}
