/**
 * The questions about an idea as a one-at-a-time Check (CheckRunner), with the
 * verse to hold on to after a miss: the question's own passage when it is
 * short (up to 3 verses), else the idea card's verse. Server side: reads the
 * Bible text.
 */
import type { CheckItem } from "@/components/path/check-runner";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import {
  expandRef,
  formatRef,
  isValidRef,
  parseRef,
} from "@/lib/bible/reference";
import { passageText } from "@/lib/bible/text";
import type { CardFaceView } from "@/lib/card-faces";
import { cardFaces, ideaQuiz, quizView } from "@/lib/content/site-content";
import { questionKey } from "@/lib/progress/rules";

type Quiz = NonNullable<ReturnType<typeof ideaQuiz>>;
type Verse = { text: string; refLabel: string };

/** Each question's own short passage, by question id. */
export function questionVerses(q: Quiz): Record<string, Verse> {
  return Object.fromEntries(
    q.questions.flatMap((x) =>
      isValidRef(x.ref) && expandRef(x.ref).length <= 3
        ? [
            [
              x.id,
              { text: passageText("BSB", x.ref), refLabel: formatRef(x.ref) },
            ],
          ]
        : [],
    ),
  );
}

/** The whole chapter a question's answer comes from, to read in the Bible. */
export function questionChapter(
  ref: string,
): { label: string; href: string } | undefined {
  const start = parseRef(ref)?.ranges[0]?.start;
  const book = start && BOOK_BY_OSIS.get(start.book);
  if (!start || !book) return undefined;
  return {
    label: `${book.name} ${start.chapter}`,
    href: bibleHref(start.book, start.chapter),
  };
}

/** Each question's chapter, by question id. */
export function questionChapters(
  q: Quiz,
): Record<string, { label: string; href: string }> {
  return Object.fromEntries(
    q.questions.flatMap((x) => {
      const c = questionChapter(x.ref);
      return c ? [[x.id, c]] : [];
    }),
  );
}

/** The idea card's verse, if it has a card. */
export function cardVerse(
  idea: string,
  faces: CardFaceView[] = cardFaces(),
): Verse | undefined {
  return faces.find((f) => f.idea === idea)?.verse;
}

/** An idea's quiz as Check items, or none if it has no quiz. */
export function ideaCheckItems(
  book: string,
  idea: { id: string; title: string },
): CheckItem[] {
  const q = ideaQuiz(book, idea.id);
  if (!q) return [];
  const view = quizView(q);
  const verses = questionVerses(q);
  const verse = cardVerse(idea.id);
  const chapters = questionChapters(q);
  return view.questions.map((question) => ({
    key: questionKey(view.id, question.id),
    quiz: { id: view.id, book: view.book, idea: view.idea },
    question,
    from: idea.title,
    verse: verses[question.id] ?? verse,
    chapter: chapters[question.id],
  }));
}
