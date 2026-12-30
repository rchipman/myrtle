import { Fragment } from "react";
import type { Notes } from "@/lib/content/footnotes";
import type { Source } from "@/lib/content/schema";
import type { QuizView } from "@/components/progress/quiz";
import { cn } from "@/lib/cn";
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

/** Choices this short, in characters, stand two to a line. */
const SHORT_CHOICE = 32;

/** Each choice on its own line with a circle to mark, in two even columns when
 * all are short (Rob, 2026-12-29). A question never splits across sheets. */
export function PrintedQuestions({
  questions,
}: {
  questions: QuizView["questions"];
}) {
  return (
    <ol className="font-reading text-[11pt] leading-[1.3]">
      {questions.map((q, i) => (
        <li key={q.id} className="break-inside-avoid pb-[9pt] last:pb-0">
          {i + 1}. {q.prompt}
          <ul
            className={cn(
              "mt-[2pt] grid gap-x-[12pt] gap-y-[2pt] pl-[12pt] text-[10.5pt]",
              q.choices.every((c) => c.length <= SHORT_CHOICE) && "grid-cols-2",
            )}
          >
            {q.choices.map((c, j) => (
              <li key={c} className="flex gap-[5pt]">
                <span
                  aria-hidden
                  className="mt-[2.5pt] size-[8pt] shrink-0 rounded-full border-[0.75pt] border-ink"
                />
                <span>
                  {LETTERS[j]}. {c}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/**
 * The idea's title and passage in one small line at the top of every sheet
 * after the first, so a loose sheet can be placed. It is the header group of
 * the printed table (print:table on the article), which Chrome repeats on
 * every sheet; on the first, the title block is drawn up over it
 * (OVER_RUNNING_LINE). iPhone Safari (iOS 26.5) repeats no table header, so
 * its later sheets go without.
 */
export function PrintedRunningLine({
  title,
  passage,
}: {
  title: string;
  passage: string;
}) {
  return (
    <div className="hidden break-inside-avoid print:table-header-group">
      <p className="h-[24pt] truncate font-reading text-[9.5pt] leading-[14pt]">
        {title} · {passage}
      </p>
    </div>
  );
}

/** For the first block after PrintedRunningLine: as high as the line and a
 * hair wider, in the paper's white. */
export const OVER_RUNNING_LINE =
  "handout:relative handout:-mx-[3pt] handout:-mt-[24pt] handout:bg-page handout:px-[3pt] handout:[print-color-adjust:exact]";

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
      <p className="flex-1 font-reading text-[10pt] leading-[1.35]">
        {questions.length > 0 &&
          `Answers: ${questions.map((q, i) => `${i + 1} ${LETTERS[q.answer]}`).join(", ")}`}
      </p>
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
