/**
 * Dialogue in a chapter of the BSB: every quotation and who says it, so the
 * reader can set speech in bold, name the speaker on hover, and put the words
 * of God and of Jesus in gold. Found by scripts/speech/extract-quotes.ts,
 * then read through and `checked` (docs/plans/hydrate-book.md, step 5d).
 *
 *   content/speech/<book id>/<chapter>.json
 *
 * Pure: no file access, so it is unit-tested and shared by the validator.
 */

/** A verse and a UTF-16 offset into its BSB text. */
export type VerseAt = [verse: number, at: number];

export type TaggedQuote = {
  /** "q1", in order through the chapter. */
  id: string;
  /** The opening mark. */
  from: VerseAt;
  /** Just past the closing mark (or the paragraph's end, if `open`). */
  to: VerseAt;
  /** The words spanned, to read and to check the offsets against. */
  text: string;
  /** Who speaks: an id from the index of names ("lord" is God, "jesus"). */
  who?: string;
  /** Who speaks, where no single entry fits ("the builders"), or a better
   * name for the moment than the entry's ("the LORD's angel"). */
  label?: string;
  /** A quote inside a quote (‘…’), spoken by whoever is quoted. */
  within?: string;
  /** A new paragraph of the same speech (the BSB reopens it). */
  goesOn?: string;
  /** The speech runs on into the next paragraph without a closing mark. */
  open?: boolean;
  /** Read through and confirmed. */
  checked: boolean;
  /** Why the speaker is a judgement call, for the next reader. */
  note?: string;
};

export type SpeechFile = {
  book: string;
  chapter: number;
  quotes: TaggedQuote[];
};

/** Speakers whose words are set in gold. */
export const DIVINE: Record<string, "god" | "jesus"> = {
  lord: "god",
  jesus: "jesus",
};

/**
 * A label that names God or the Holy Spirit with no index id to go by ("the
 * Spirit", "God, as Moses puts it"): the speaker shows God's mark, the hand
 * from the cloud, never a figure (Rob, 2026-12-12). Not "God's people" or
 * "the LORD's angel".
 */
export const GOD_LABEL =
  /^(God(?![’'])\b|the LORD(?![’'])\b|the Lord(?![’'])\b|the (Holy )?Spirit\b|the wisdom of God)/;

/** A [start, end) range of one verse's text and who speaks it. */
export type VerseSpeech = {
  start: number;
  end: number;
  /** Shown on hover. */
  speaker?: string;
  /** The speaker's index id ("lord" for God), for the read-along's speaker. */
  who?: string;
  /** A stand-in sketch for a speaker named only by a label ("the crowd"). */
  portrait?: string;
  divine?: "god" | "jesus";
  /** God speaks (or the Holy Spirit): the speaker shows God's mark. */
  god?: true;
};

/**
 * Each verse's spoken ranges. Quotes within quotes come first (innermost
 * first), so the person
 * quoted claims their words (speechSegments keeps the first claim).
 */
/** What speechByVerse reads of a quote (a KJV carried quote has these too). */
export type SpokenRange = Pick<
  TaggedQuote,
  "id" | "from" | "to" | "who" | "label" | "within"
>;

export function speechByVerse(
  quotes: readonly SpokenRange[],
  lengths: ReadonlyMap<number, number>,
  nameOf: (id: string) => string | undefined,
): Map<number, VerseSpeech[]> {
  const out = new Map<number, VerseSpeech[]>();
  const byId = new Map(quotes.map((q) => [q.id, q]));
  const depth = (q: SpokenRange): number => {
    const up = q.within ? byId.get(q.within) : undefined;
    return up && up !== q ? 1 + depth(up) : 0;
  };
  // innermost first
  const ordered = [...quotes].sort((a, b) => depth(b) - depth(a));
  for (const q of ordered) {
    const speaker = q.label ?? (q.who ? nameOf(q.who) : undefined);
    const divine = q.who ? DIVINE[q.who] : undefined;
    const god =
      q.who === "lord" || (!q.who && q.label && GOD_LABEL.test(q.label));
    for (let v = q.from[0]; v <= q.to[0]; v++) {
      const len = lengths.get(v);
      if (len === undefined) continue;
      const start = v === q.from[0] ? q.from[1] : 0;
      const end = v === q.to[0] ? q.to[1] : len;
      if (end <= start) continue;
      const list = out.get(v) ?? [];
      list.push({
        start,
        end,
        ...(speaker && { speaker }),
        ...(q.who && { who: q.who }),
        ...(divine && { divine }),
        ...(god && { god: true as const }),
      });
      out.set(v, list);
    }
  }
  return out;
}
