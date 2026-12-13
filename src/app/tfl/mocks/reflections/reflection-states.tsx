"use client";

import { GuidedForm, type Saved } from "@/components/bible/guided-reflection";
import type { GuidedSet } from "@/lib/content/reflection-sets";
import { guidedKey } from "@/lib/progress/rules";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { States } from "@/app/tfl/design-system/kit";

const KEY = "book-ruth-2";
const EARLIER = Date.UTC(2026, 10, 2);

function saved(n: number, fill: (key: string, i: number) => Saved[string]) {
  const out: Saved = { [KEY]: fill(KEY, n) };
  for (let i = 0; i < n; i++)
    out[guidedKey(KEY, i + 1)] = fill(guidedKey(KEY, i + 1), i);
  return out;
}

const ANSWERS = [
  "He tells the young men to leave her alone, gives her water and bread, and lets extra grain fall for her.",
  "",
  "She moved from bitterness to hope. Something kind happened and she reads it as God's kindness.",
  "",
  "A teacher who stayed after class for me when I was failing.",
];

export function ReflectionStates({ set }: { set: GuidedSet }) {
  const n = set.questions.length;
  const card = (s: Saved) => (
    <div className={cn(CARD, "max-w-3xl font-ui")}>
      <p className="type-kicker text-ink">Ruth 2 read</p>
      <h2 className="mt-1 font-reading text-xl leading-tight">{set.title}</h2>
      <div className="mt-5 border-t border-rule pt-5">
        <GuidedForm session={KEY} set={set} saved={s} save={() => {}} />
      </div>
    </div>
  );
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="font-reading text-3xl">Guided reflection</h1>
      <p className="mt-2 max-w-prose font-ui text-ink-muted">
        At the end of an arc (5 questions) or a book (8), then &ldquo;Any other
        thoughts?&rdquo;. The reader can switch to a blank page. Every box is
        optional; answers are dated, and a later read stacks a new answer over
        the old one. Saving here does nothing.
      </p>
      <div className="mt-8">
        <States
          label="Reflection"
          states={[
            {
              id: "fresh",
              label: "Fresh",
              node: card(saved(n, () => ({ today: "" }))),
            },
            {
              id: "today",
              label: "Answered today",
              node: card(saved(n, (_, i) => ({ today: ANSWERS[i] ?? "" }))),
            },
            {
              id: "again",
              label: "Answered on an earlier read",
              node: card(
                saved(n, (_, i) => ({
                  today: "",
                  before: ANSWERS[i]
                    ? { text: ANSWERS[i], at: EARLIER }
                    : undefined,
                })),
              ),
            },
            {
              id: "open",
              label: "Blank page",
              node: card({
                ...saved(n, () => ({ today: "" })),
                [KEY]: {
                  today:
                    "Naomi blesses the LORD again. I did not expect that turn so soon.",
                },
              }),
            },
          ]}
        />
      </div>
    </main>
  );
}
