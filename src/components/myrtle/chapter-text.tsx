import type { ReactNode } from "react";
import type { ChapterBlock, ChapterVerse } from "@/lib/content/bible-chapter";
import { trailingMarks } from "@/lib/then-now";
import { DropCapInitial, splitDropCap } from "./drop-cap";
import { placeMap, type MentionView } from "./mention-chip";
import { MentionCards } from "./mention-cards";
import { HeldChip } from "./mark-glyph";
import { MentionButton, MentionEntries } from "./mention-button";
import { GlossChip } from "./gloss-chip";
import { TextNoteMark } from "./text-note";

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
  scope,
  lead,
}: {
  verse: ChapterVerse;
  views: Map<string, MentionView>;
  scope: string;
  /** Characters at the start already shown as the drop cap. */
  lead?: number;
}) {
  let at = lead ?? 0;
  // the marks a name has taken off the front of the piece after it
  let taken = 0;
  return verse.pieces.map((p, i) => {
    let text = typeof p === "string" ? p : p.text;
    if (i === 0 && lead) text = text.slice(lead);
    text = text.slice(taken);
    taken = 0;
    const from = at;
    at += text.length;
    if (typeof p === "string") return plain(text, from, verse.speech, `${i}`);
    const view = views.get(p.id);
    if (!view) return plain(text, from, verse.speech, `${i}`);
    const chip = (
      <GlossChip key={i} text={text}>
        <MentionButton
          popId={mentionPop(scope, p.id)}
          mention={view.key}
          map={view.map?.focus}
          mark={view.mark}
        >
          {text}
        </MentionButton>
      </GlossChip>
    );
    const said = saidAt(verse.speech, from, at);
    const name = said ? (
      <Spoken key={i} said={said}>
        {chip}
      </Spoken>
    ) : (
      chip
    );
    const next = verse.pieces[i + 1];
    const [marks] = typeof next === "string" ? trailingMarks(next) : [""];
    if (!marks) return name;
    taken = marks.length;
    const tail = plain(marks, at, verse.speech, `${i}t`);
    at += marks.length;
    return <HeldChip key={i} chip={name} tail={tail} />;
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
 * The sheet a name opens: one per name in the chapter, whatever the
 * translation. `scope` is the chapter ("gen-36"): a page left stays mounted,
 * hidden, and its sheets must not answer this page's names.
 */
const mentionPop = (scope: string, id: string) => `mention-${scope}-${id}`;

/**
 * The names a chapter's translations mention, each once: its panel entry for
 * the chips to look up, and its hover card and sheet (Rob, 2026-12-07:
 * switching chapters was slow; a name said thirty times carried thirty
 * copies of its cards, in each translation). Outside the translations, so a
 * hidden one never hides a sheet.
 */
export function ChapterMentions({
  texts,
  scope,
  children,
}: {
  scope: string;
  texts: { blocks: ChapterBlock[]; views: Map<string, MentionView> }[];
  children: ReactNode;
}) {
  const used = new Map<string, MentionView>();
  for (const { blocks, views } of texts)
    for (const b of blocks)
      if (b.type === "verses")
        for (const v of b.verses)
          for (const p of v.pieces) {
            if (typeof p === "string" || used.has(p.id)) continue;
            const view = views.get(p.id);
            if (view) used.set(p.id, view);
          }
  const maps = new Map(
    [...used].map(([id, view]) => [id, placeMap(view, mentionPop(scope, id))]),
  );
  const entries = Object.fromEntries(
    [...used].map(([id, view]) => [view.key, { view, placeMap: maps.get(id) }]),
  );
  return (
    <MentionEntries entries={entries}>
      {children}
      {[...used].map(([id, view]) => (
        <MentionCards
          key={id}
          view={view}
          popId={mentionPop(scope, id)}
          map={maps.get(id)}
        />
      ))}
    </MentionEntries>
  );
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
  scope,
}: {
  blocks: ChapterBlock[];
  views: Map<string, MentionView>;
  /** The chapter ("gen-36"), as given to ChapterMentions. */
  scope: string;
  /** Unique on the page (one per translation shown). */
  idPrefix: string;
}) {
  const initial = opening(blocks);
  return (
    <div className="space-y-4">
      {blocks.map((b, i) =>
        b.type === "heading" ? (
          <h2 key={i} className="pt-4 type-passage-heading text-ink-muted">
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
                    scope={scope}
                    lead={lead?.lead.length}
                  />
                  {v.note && (
                    <TextNoteMark
                      id={`${idPrefix}-note-${v.v}`}
                      verse={v.v}
                      text={v.note}
                    />
                  )}{" "}
                </span>
              );
            })}
          </p>
        ),
      )}
    </div>
  );
}
