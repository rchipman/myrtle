/**
 * Builds one milestone review sitting from the reader's collected cards,
 * weighted to the weakest. Pure and seeded: the same seed gives the same
 * sitting, and each retake uses a new seed for a fresh draw.
 *
 * Questions due for spaced review come first (review-merge, Rob's mock A,
 * 2026-12-15: one review, "the ones due today first, then your weakest
 * cards"), then the weakest cards fill the sitting.
 *
 * Three item shapes, all from existing content:
 *  - verse:    the card's verse; which idea is it from?
 *  - summary:  the card's summary; which verse goes with it?
 *  - question: one question from the idea's own quiz.
 */

import type { SpeechSegment } from "@/lib/speech";

export type CardFace = {
  idea: string;
  book: string;
  bookTitle: string;
  title: string;
  summary: string;
  verse: {
    text: string;
    refLabel: string;
    /** The reference as the content gives it, for the other translation and the audio. */
    ref?: string;
    /** Words of God and of Jesus in the verse, for the gold. */
    segments?: SpeechSegment[];
  };
  href: string;
  questions: Array<{
    quiz: string;
    id: string;
    prompt: string;
    choices: string[];
    answer: number;
    explanation: string;
    refLabel: string;
  }>;
};

export type ReviewItem = {
  key: string;
  idea: string;
  kind: "verse" | "summary" | "question";
  prompt: string;
  /** For "verse" items, the verse's reference under the prompt. */
  promptRef?: string;
  /** For "verse" items, the prompt split for the words of God and Jesus. */
  promptSegments?: SpeechSegment[];
  choices: string[];
  answer: number;
  /** Shown after answering: where the answer comes from. */
  explanation: string;
  /** Set for "question" items, so the answer also feeds spaced review. */
  quiz?: { quiz: string; q: string };
  /** Why it is asked: due for spaced review today, or from a weak card. */
  why?: "due" | "weak";
  /** The book, when the item has no card to say it (a book's own quiz). */
  book?: string;
};

/** A question due for spaced review, as the review needs it. */
export type DueQuestion = {
  quiz: string;
  book?: string;
  /** The key idea it belongs to; a book's own quiz has none. */
  idea?: string;
  question: Pick<
    CardFace["questions"][number],
    "id" | "prompt" | "choices" | "answer" | "explanation" | "refLabel"
  >;
};

/** A due question as a review item. */
export function dueItem(d: DueQuestion): ReviewItem {
  const q = d.question;
  return {
    key: `${d.idea ?? d.quiz}|q|${q.id}`,
    idea: d.idea ?? "",
    kind: "question",
    prompt: q.prompt,
    choices: q.choices,
    answer: q.answer,
    explanation: `${q.explanation} See ${q.refLabel}.`,
    quiz: { quiz: d.quiz, q: q.id },
    why: "due",
    ...(d.book && { book: d.book }),
  };
}

export const REVIEW_MIN_ITEMS = 5;
export const REVIEW_MAX_ITEMS = 8;

/** A small seeded PRNG (mulberry32 over a string hash). */
export function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Weighted order without replacement: heavier items tend to come first. */
function weightedOrder<T>(
  xs: T[],
  weight: (x: T) => number,
  rand: () => number,
): T[] {
  return xs
    .map((x) => ({ x, k: Math.pow(rand(), 1 / Math.max(0.01, weight(x))) }))
    .sort((a, b) => b.k - a.k)
    .map((e) => e.x);
}

/** Three other cards for wrong choices: collected ones first, then any. */
function distractors(
  card: CardFace,
  collected: CardFace[],
  all: CardFace[],
  rand: () => number,
): CardFace[] {
  const others = (list: CardFace[]) => list.filter((c) => c.idea !== card.idea);
  const pool = [
    ...shuffle(others(collected), rand),
    ...shuffle(
      others(all).filter((c) => !collected.some((x) => x.idea === c.idea)),
      rand,
    ),
  ];
  return pool.slice(0, 3);
}

function withChoices(
  right: string,
  wrong: string[],
  rand: () => number,
): { choices: string[]; answer: number } {
  const choices = shuffle([right, ...wrong], rand);
  return { choices, answer: choices.indexOf(right) };
}

/**
 * One sitting: between REVIEW_MIN_ITEMS and REVIEW_MAX_ITEMS items (fewer only
 * when the cards can't make that many different items). The `due` questions
 * come first, in the order given; with no cards the sitting is those alone.
 * `weakness` maps idea to weight (from cardStandings); `all` supplies wrong
 * choices.
 */
export function buildReview({
  collected,
  all,
  weakness,
  seed,
  due = [],
}: {
  collected: CardFace[];
  all: CardFace[];
  weakness: Map<string, number>;
  seed: string;
  due?: DueQuestion[];
}): ReviewItem[] {
  const rand = seeded(seed);
  const size = Math.min(
    REVIEW_MAX_ITEMS,
    collected.length === 0
      ? due.length
      : Math.max(REVIEW_MIN_ITEMS, collected.length),
  );
  const order = weightedOrder(
    collected,
    (c) => weakness.get(c.idea) ?? 1,
    rand,
  );
  const used = new Set<string>();
  const items: ReviewItem[] = [];
  const make = (
    card: CardFace,
    kind: ReviewItem["kind"],
  ): ReviewItem | null => {
    if (kind === "question") {
      const q = shuffle(card.questions, rand).find(
        (x) => !used.has(`${card.idea}|q|${x.id}`),
      );
      if (!q) return null;
      return {
        key: `${card.idea}|q|${q.id}`,
        idea: card.idea,
        kind,
        prompt: q.prompt,
        choices: q.choices,
        answer: q.answer,
        explanation: `${q.explanation} See ${q.refLabel}.`,
        quiz: { quiz: q.quiz, q: q.id },
        why: "weak",
      };
    }
    const key = `${card.idea}|${kind}`;
    if (used.has(key)) return null;
    const wrong = distractors(card, collected, all, rand);
    if (wrong.length === 0) return null;
    if (kind === "verse")
      return {
        key,
        idea: card.idea,
        kind,
        prompt: card.verse.text,
        promptRef: `${card.verse.refLabel} (BSB)`,
        ...(card.verse.segments && { promptSegments: card.verse.segments }),
        ...withChoices(
          card.title,
          wrong.map((c) => c.title),
          rand,
        ),
        explanation: `This verse is on the card “${card.title}” (${card.bookTitle}).`,
      };
    return {
      key,
      idea: card.idea,
      kind,
      prompt: card.summary,
      ...withChoices(
        `${card.verse.text} (${card.verse.refLabel})`,
        wrong.map((c) => `${c.verse.text} (${c.verse.refLabel})`),
        rand,
      ),
      explanation: `That's the verse on the card “${card.title}”, ${card.verse.refLabel}.`,
    };
  };
  // The quiz questions the reader has already answered, asked again (Rob,
  // 2026-12-06: recycle answered questions rather than quiz the cards
  // themselves). One per card a round, weakest cards first, until the
  // sitting is full or the questions run out.
  for (const d of due) {
    if (items.length >= size) break;
    const item = dueItem(d);
    if (used.has(item.key)) continue;
    used.add(item.key);
    items.push(item);
  }
  const most = Math.max(0, ...collected.map((c) => c.questions.length));
  for (let round = 0; round < most && items.length < size; round++) {
    for (const card of order) {
      if (items.length >= size) break;
      const item = make(card, "question");
      if (!item) continue;
      used.add(item.key);
      items.push(item);
    }
  }
  return items;
}

/** The ideas shown and missed in a finished sitting, for its record. */
export function sittingResult(
  items: ReviewItem[],
  picked: Record<string, number>,
) {
  // a book's own quiz has no card to record
  const shown = [...new Set(items.map((i) => i.idea).filter(Boolean))];
  const missed = [
    ...new Set(
      items
        .filter((i) => picked[i.key] !== i.answer)
        .map((i) => i.idea)
        .filter(Boolean),
    ),
  ];
  const right = items.filter((i) => picked[i.key] === i.answer).length;
  // a book's own questions missed: no card to show, so their answers stand in
  const missedBook = items.filter((i) => !i.idea && picked[i.key] !== i.answer);
  return { shown, missed, missedBook, right, total: items.length };
}
