import type { ReactNode } from "react";
import type { ChapterBlock, ChapterVerse } from "@/lib/content/bible-chapter";
import { DropCapInitial, splitDropCap } from "./drop-cap";
import { MentionChip, type MentionView } from "./mention-chip";

type Said = NonNullable<ChapterVerse["speech"]>[number];

/** The speech a [start, end) run of the verse sits inside, if any. */
const saidAt = (speech: ChapterVerse["speech"], start: number, end: number) =>
  speech?.find((r) => start >= r.start && end <= r.end);

/** A spoken run: dialogue in the reader's chosen style, God's and Jesus's in gold, the speaker on hover. */
function Spoken({ said, children }: { said: Said; children: ReactNode }) {
  return (
    <span
      className={said.divine ? "speech-divine" : "dialogue"}
      data-who={said.divine}
      data-speaker={said.speaker}
    >
      {children}
    </span>
  );
}

/** Plain text, split into its spoken runs. `from` is its offset in the verse. */
function plain(
  text: string,
  from: number,
  speech: ChapterVerse["speech"],
  key: string,
) {
  if (!speech?.length) return text;
  // the run boundaries inside this piece; the first range to claim a character keeps it
  const owner: Array<Said | undefined> = Array.from(
    { length: text.length },
    (_, i) => speech.find((r) => from + i >= r.start && from + i < r.end),
  );
  const out: ReactNode[] = [];
  for (let i = 0; i < text.length;) {
    let j = i + 1;
    while (j < text.length && owner[j] === owner[i]) j++;
    const piece = text.slice(i, j);
    const said = owner[i];
    out.push(
      said ? (
        <Spoken key={`${key}-${i}`} said={said}>
          {piece}
        </Spoken>
      ) : (
        piece
      ),
    );
    i = j;
  }
  return out;
}

function Verse({
  verse,
  views,
  idPrefix,
  lead,
}: {
  verse: ChapterVerse;
  views: Map<string, MentionView>;
  idPrefix: string;
  /** Characters at the start already shown as the drop cap. */
  lead?: number;
}) {
  let at = lead ?? 0;
  return verse.pieces.map((p, i) => {
    let text = typeof p === "string" ? p : p.text;
    if (i === 0 && lead) text = text.slice(lead);
    const from = at;
    at += text.length;
    if (typeof p === "string") return plain(text, from, verse.speech, `${i}`);
    const view = views.get(p.id);
    if (!view) return plain(text, from, verse.speech, `${i}`);
    const chip = (
      <MentionChip
        key={i}
        text={text}
        view={view}
        popId={`${idPrefix}-${verse.v}-${p.id}`}
      />
    );
    const said = saidAt(verse.speech, from, at);
    return said ? (
      <Spoken key={i} said={said}>
        {chip}
      </Spoken>
    ) : (
      chip
    );
  });
}

/** The chapter's illuminated initial: the first letter of its first verse, when that verse opens with plain words. */
function opening(blocks: ChapterBlock[]) {
  const first = blocks.find((b) => b.type === "verses")?.verses[0];
  const p = first?.pieces[0];
  if (!first || typeof p !== "string") return undefined;
  const { lead } = splitDropCap(p);
  if (!/\p{L}/u.test(lead) || p.trimStart() !== p) return undefined;
  const said = saidAt(first.speech, 0, lead.length);
  return { v: first.v, lead, said };
}

/**
 * A chapter of scripture: section headings, then paragraphs of verses with
 * their numbers, an illuminated initial (Rob, 2026-12-07), dialogue set as
 * the reader chooses with the speaker on hover, the words of God and of Jesus
 * in gold, and each name, the first time a section names it, underlined with
 * its card.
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
  const initial = opening(blocks);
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
            {b.verses.map((v) => {
              const lead = initial?.v === v.v ? initial : undefined;
              return (
                <span key={v.v} id={`${idPrefix}-v${v.v}`}>
                  {lead && (
                    // with drop caps on, the initial stands for the verse number
                    <sup className="dropcap-verse mr-0.5 font-sans text-[0.6em] font-semibold text-ink-muted tabular-nums">
                      {v.v}
                    </sup>
                  )}
                  {lead ? (
                    lead.said ? (
                      <Spoken said={lead.said}>
                        <DropCapInitial lead={lead.lead} level="illuminated" />
                      </Spoken>
                    ) : (
                      <DropCapInitial lead={lead.lead} level="illuminated" />
                    )
                  ) : (
                    <sup className="mr-0.5 font-sans text-[0.6em] font-semibold text-ink-muted tabular-nums">
                      {v.v}
                    </sup>
                  )}
                  <Verse
                    verse={v}
                    views={views}
                    idPrefix={idPrefix}
                    lead={lead?.lead.length}
                  />{" "}
                </span>
              );
            })}
          </p>
        ),
      )}
    </div>
  );
}
