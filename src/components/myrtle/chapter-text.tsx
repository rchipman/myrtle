import type { ReactNode } from "react";
import type { ChapterBlock, ChapterVerse } from "@/lib/content/bible-chapter";
import { MentionChip, type MentionView } from "./mention-chip";

/** Whether [start, end) lies inside one of the words-of-Jesus ranges. */
const spoken = (wj: ChapterVerse["wj"], start: number, end: number) =>
  !!wj?.some(([s, e]) => start >= s && end <= e);

/** Plain text, its words of Jesus in gold. */
function plain(
  text: string,
  from: number,
  wj: ChapterVerse["wj"],
  key: string,
) {
  if (!wj?.length) return text;
  const out: ReactNode[] = [];
  let at = 0;
  for (const [s, e] of wj) {
    const a = Math.max(0, s - from);
    const b = Math.min(text.length, e - from);
    if (b <= a) continue;
    if (a > at) out.push(text.slice(at, a));
    out.push(
      <span key={`${key}-${a}`} className="speech-divine" data-who="jesus">
        {text.slice(a, b)}
      </span>,
    );
    at = b;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

function Verse({
  verse,
  views,
  idPrefix,
}: {
  verse: ChapterVerse;
  views: Map<string, MentionView>;
  idPrefix: string;
}) {
  let at = 0;
  return verse.pieces.map((p, i) => {
    const from = at;
    const text = typeof p === "string" ? p : p.text;
    at += text.length;
    if (typeof p === "string") return plain(p, from, verse.wj, `${i}`);
    const view = views.get(p.id);
    if (!view) return plain(text, from, verse.wj, `${i}`);
    const chip = (
      <MentionChip
        key={i}
        text={text}
        view={view}
        popId={`${idPrefix}-${verse.v}-${p.id}`}
      />
    );
    return spoken(verse.wj, from, at) ? (
      <span key={i} className="speech-divine" data-who="jesus">
        {chip}
      </span>
    ) : (
      chip
    );
  });
}

/**
 * A chapter of scripture: section headings, then paragraphs of verses with
 * their numbers, the words of Jesus in gold and each name, the first time a
 * section names it, underlined with its card.
 */
export function ChapterText({
  blocks,
  views,
  idPrefix,
}: {
  blocks: ChapterBlock[];
  views: Map<string, MentionView>;
  /** Unique on the page (one per translation shown). */
  idPrefix: string;
}) {
  return (
    <div className="space-y-4">
      {blocks.map((b, i) =>
        b.type === "heading" ? (
          <h2
            key={i}
            className="pt-4 font-sans text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase"
          >
            {b.text}
          </h2>
        ) : (
          <p key={i}>
            {b.verses.map((v) => (
              <span key={v.v} id={`${idPrefix}-v${v.v}`}>
                <sup className="mr-0.5 font-sans text-[0.6em] font-semibold text-ink-muted tabular-nums">
                  {v.v}
                </sup>
                <Verse verse={v} views={views} idPrefix={idPrefix} />{" "}
              </span>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
