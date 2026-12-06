/**
 * The questions about an idea as a one-at-a-time Check (CheckRunner), with the
 * verse to hold on to after a miss: the question's own passage when it is
 * short (up to 3 verses), else the idea card's verse. Server side: reads the
 * Bible text.
 */
import type { CheckItem } from "@/components/path/check-runner";
import { expandRef, formatRef, isValidRef } from "@/lib/bible/reference";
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
  return view.questions.map((question) => ({
    key: questionKey(view.id, question.id),
    quiz: { id: view.id, book: view.book, idea: view.idea },
    question,
    from: idea.title,
    verse: verses[question.id] ?? verse,
  }));
}
