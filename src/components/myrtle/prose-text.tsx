import type { ReactNode } from "react";
import { emphasise, markDialogue } from "@/lib/emphasis";
import {
  isDate,
  isMention,
  mentionKey,
  withPossessives,
  type Segment,
} from "@/lib/then-now";
import { DateChip } from "./date-chip";
import { GlossChip } from "./gloss-chip";
import { MentionChip, type MentionView } from "./mention-chip";
import { ThenNowChip, type ThenNowView } from "./then-now-chip";

/**
 * An idea paragraph as the reader sees it: its one `**key phrase**` in bold
 * (`.key-phrase`), its dialogue in bold (`.dialogue`: what someone says, in
 * curly quotes) and, when given, its Then & Now chips and its mentions (names
 * with a card). A chip inside a bold run is bold with it. Without chips, pass the paragraph as one string.
 */
export function ProseText({
  segments,
  views,
  mentions,
  idPrefix = "",
  plain = false,
  text = (t) => t,
}: {
  segments: Segment[] | string;
  views?: Map<string, ThenNowView>;
  mentions?: Map<string, MentionView>;
  idPrefix?: string;
  /** No bold key phrase or dialogue: a one sheet's research prose. */
  plain?: boolean;
  /** How a plain run of text shows: a one sheet's turns its `[^id]` citations into footnotes. */
  text?: (t: string, key: number) => ReactNode;
}) {
  const list =
    typeof segments === "string" ? [segments] : withPossessives(segments);
  const runs = plain
    ? list.map((part) => ({ part, strong: false, dialogue: false }))
    : markDialogue(emphasise(list), (s) => s.text);
  const kind = (r: (typeof runs)[number]) =>
    r.strong ? "key-phrase" : r.dialogue ? "dialogue" : "";
  const render = (s: Segment, key: number): ReactNode => {
    if (typeof s === "string") return text(s, key);
    if (isDate(s.entry))
      return (
        <DateChip
          key={key}
          text={s.text}
          popId={`${idPrefix}-d-${s.text.replace(/\W+/g, "-")}`}
        />
      );
    if (isMention(s.entry)) {
      const key = mentionKey(s.entry);
      const m = mentions?.get(key);
      if (!m) return s.text;
      return (
        <GlossChip key={key} text={s.text}>
          <MentionChip text={s.text} view={m} popId={`${idPrefix}-m-${key}`} />
        </GlossChip>
      );
    }
    const view = views?.get(s.entry);
    if (!view) return s.text;
    return (
      <GlossChip key={key} text={s.text}>
        <ThenNowChip
          text={s.text}
          view={view}
          popId={`${idPrefix}-tn-${s.entry}`}
        />
      </GlossChip>
    );
  };
  // Group neighbouring runs of the same kind, so a bold run is one <strong>.
  const out: ReactNode[] = [];
  for (let i = 0; i < runs.length;) {
    const k = kind(runs[i]);
    if (!k) {
      out.push(render(runs[i].part, i));
      i++;
      continue;
    }
    const start = i;
    const inner: ReactNode[] = [];
    while (i < runs.length && kind(runs[i]) === k) {
      inner.push(render(runs[i].part, i));
      i++;
    }
    out.push(
      <strong key={`s${start}`} className={k}>
        {inner}
      </strong>,
    );
  }
  return out;
}
