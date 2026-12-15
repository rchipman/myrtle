"use client";

// The guided reflection at the end of Ruth 2 in each state, for the design
// system (approved from the reflections mock, 2026-12-15).

import { GuidedForm, type Saved } from "@/components/bible/guided-reflection";
import type { GuidedSet } from "@/lib/content/reflection-sets";
import { guidedKey } from "@/lib/progress/rules";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { States } from "./kit";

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
  );
}
