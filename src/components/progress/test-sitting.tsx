"use client";
import Link from "@/components/myrtle/link";
import { Check } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/myrtle/button";
import { QuestionCard, type QuizView } from "@/components/progress/quiz";
import { TestTally } from "@/components/progress/test-parts";
import { isPass } from "@/lib/progress/rules";

/*
 * A test's three screens, the same for a book's, a path's and a testament's:
 * what it is, its questions one at a time, and how it went.
 */

/** A question drawn for a sitting, with the quiz it comes from. */
export type TestItem = { quiz: QuizView; q: QuizView["questions"][0] };

/** Before a sitting: the test's name, then what it asks or what opens it. */
export function TestIntro({
  kind,
  title,
  children,
}: {
  /** "Book test" */
  kind: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby="test-title" className="mt-8 max-w-2xl">
      <p className="type-kicker text-ink">{kind}</p>
      <h1 id="test-title" className="mt-1 type-headline-l">
        {title}
      </h1>
      <div className="mt-4 font-ui text-base leading-relaxed">{children}</div>
    </section>
  );
}

/** The sitting: one question at a time, each answer recorded as it is given. */
export function TestSitting<I extends TestItem>({
  name,
  items,
  from,
  onDone,
}: {
  /** "Ruth test" */
  name: string;
  items: I[];
  /** Where a question comes from: "Ruth 2". */
  from: (item: I) => string;
  /** The last question answered: right or not, one for each item. */
  onDone: (results: boolean[]) => void;
}) {
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState<Record<number, boolean>>({});
  const item = items[index];
  const n = items.length;
  return (
    <section aria-label={name} className="mt-8 max-w-2xl">
      <p className="type-kicker text-ink">
        {name} · Question {index + 1} of {n}
      </p>
      <TestTally
        className="mt-3"
        results={items.map((_, i) => right[i])}
        current={index}
      />
      <p className="mt-6 type-ui-caption text-ink-muted">From {from(item)}</p>
      <QuestionCard
        key={index}
        className="mt-2"
        keys
        quiz={item.quiz}
        question={item.q}
        onAnswer={(ok) => setRight((r) => ({ ...r, [index]: ok }))}
      />
      {index in right && (
        <div className="mt-5 flex justify-end">
          <Button
            onClick={() =>
              index + 1 < n
                ? setIndex(index + 1)
                : onDone(items.map((_, i) => !!right[i]))
            }
          >
            {index + 1 < n ? "Next question" : "See how you did"}
          </Button>
        </div>
      )}
    </section>
  );
}

/** How a sitting went, then the questions missed, under the place each came from. */
export function TestResult<I extends TestItem>({
  name,
  items,
  results,
  place,
  back,
  onRetry,
  busy,
  children,
}: {
  name: string;
  /** In the order asked, which is the order of the book, path or testament. */
  items: I[];
  results: boolean[];
  /** Where a missed question is read again. */
  place: (item: I) => { href: string; label: string };
  back: { href: string; label: string };
  onRetry: () => void;
  /** The next sitting is on its way. */
  busy?: boolean;
  /** What the sitting raised, and where the reader stands. */
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const right = results.filter(Boolean).length;
  const total = results.length;
  const passed = isPass({ right, total });
  const missed = new Map<string, { label: string; items: I[] }>();
  items.forEach((x, i) => {
    if (results[i]) return;
    const { href, label } = place(x);
    const at = missed.get(href);
    if (at) at.items.push(x);
    else missed.set(href, { label, items: [x] });
  });
  return (
    <section aria-labelledby="result-title" className="mt-8 max-w-2xl">
      <p className="type-kicker text-ink">{name}</p>
      <h1
        ref={heading}
        id="result-title"
        tabIndex={-1}
        className="mt-1 type-headline-l outline-none"
      >
        {passed ? "Test passed" : "Let’s go over these once more"}
      </h1>
      <div className="mt-5 flex items-baseline gap-3" role="status">
        <p className="font-reading text-5xl leading-none tabular-nums">
          {right}
          <span className="text-ink-muted"> / {total}</span>
        </p>
        <p className="font-ui text-base text-ink-muted">
          {right === total
            ? "Every one right."
            : passed
              ? "Well remembered."
              : "Four in five passes."}
        </p>
      </div>
      <TestTally className="mt-4" results={results} />
      {children}
      {missed.size > 0 && (
        <section aria-labelledby="again-title" className="mt-8">
          <h2 id="again-title" className="type-headline-s">
            Worth another look
          </h2>
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {[...missed].map(([href, m]) => (
              <li key={href} className="py-3 font-ui">
                <Link
                  href={href}
                  className="text-sm font-semibold underline-offset-4 hover:underline"
                >
                  {m.label}
                </Link>
                {m.items.map((x) => (
                  <div
                    key={`${x.quiz.id}.${x.q.id}`}
                    className="mt-1.5 text-sm leading-snug"
                  >
                    <p className="text-ink-muted">{x.q.prompt}</p>
                    <p className="mt-0.5 flex items-start gap-1.5">
                      <Check
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0"
                        strokeWidth={2.5}
                      />
                      <span>
                        <span className="sr-only">Answer: </span>
                        {x.q.choices[x.q.answer]}
                      </span>
                    </p>
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button
          onClick={onRetry}
          disabled={busy}
          variant={passed ? "secondary" : "primary"}
        >
          {busy ? "Getting the questions…" : "Take a fresh test"}
        </Button>
        <ButtonLink href={back.href} variant={passed ? "primary" : "secondary"}>
          {back.label}
        </ButtonLink>
      </div>
    </section>
  );
}
