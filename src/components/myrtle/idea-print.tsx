import { Fragment } from "react";
import type { Notes } from "@/lib/content/footnotes";
import type { Source } from "@/lib/content/schema";
import type { QuizView } from "@/components/progress/quiz";
import { SITE_URL } from "@/lib/site";
import { PageCode } from "./page-code";
import { accessedOn } from "./sources-list";

/**
 * What a key idea's printed sheets say in their own way (idea-one-page-print,
 * mock B): the sources in full as plain lines, the questions with their
 * choices, and the foot with the answers. Each sits in a holder that is
 * `hidden print:…`, beside the part of the page it stands in for.
 */

const LETTERS = "ABCDEFGH";

/** An answer or title as a sentence: a full stop unless it has its own. */
export const sentence = (s: string) => (/[.!?][”’"')]*$/.test(s) ? s : `${s}.`);

export function PrintedSources({
  sources,
  notes,
}: {
  sources: Source[];
  notes: Notes;
}) {
  return (
    <ol className="font-reading text-[9.5pt] leading-[1.35]">
      {sources.map((s) => (
        <li key={s.id} className="break-inside-avoid">
          {notes[s.id]?.n}. {sentence(s.title)}{" "}
          {[...new Set([s.author, s.year, s.publisher])]
            .filter(Boolean)
            .join(", ")}
          , accessed {accessedOn(s.accessed)}.
        </li>
      ))}
    </ol>
  );
}

export function PrintedQuestions({
  questions,
}: {
  questions: QuizView["questions"];
}) {
  return (
    <ol className="space-y-[5pt] font-reading text-[11pt] leading-[1.3]">
      {questions.map((q, i) => (
        <li key={q.id} className="break-inside-avoid">
          {i + 1}. {q.prompt}
          <span className="block pl-[12pt] text-[10.5pt]">
            {q.choices.map((c, j) => (
              // a choice keeps its letter; the space between two may break
              <Fragment key={c}>
                <span className="mr-[10pt] inline-block">
                  {LETTERS[j]}. {c}
                </span>{" "}
              </Fragment>
            ))}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The foot of the last sheet: the answers, the code and the address. */
export function PrintedFoot({
  questions,
  href,
}: {
  questions: QuizView["questions"];
  /** The page's own path on the site. */
  href: string;
}) {
  const address = `${SITE_URL}${href}`.replace(/^https:\/\//, "").split("/");
  return (
    // clear of the last question, and never on a sheet without the questions
    <div className="mt-[14pt] hidden break-before-avoid break-inside-avoid items-center gap-[14pt] border-t-[0.5pt] border-rule pt-[10pt] print:flex">
      <div className="flex-1 font-reading text-[10pt] leading-[1.35]">
        {questions.length > 0 && (
          <>
            <p className="font-semibold">Answers</p>
            <ol>
              {questions.map((q, i) => (
                <li key={q.id}>
                  {i + 1}. {LETTERS[q.answer]}, {sentence(q.choices[q.answer])}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
      <PageCode href={href} />
      <p className="w-[130pt] font-ui text-[8.5pt] leading-[1.35]">
        Myrtle, free with no sign-up:{" "}
        <strong className="font-semibold">
          {address.map((part, i) => (
            <Fragment key={i}>
              {i > 0 && "/"}
              {i > 0 && <wbr />}
              {part}
            </Fragment>
          ))}
        </strong>
      </p>
    </div>
  );
}
