"use client";
/**
 * The reflection at the end of an arc or a book (docs/plans/reflections.md).
 * Where questions are written the reader chooses (Rob): guided, one box per
 * question and "Any other thoughts?" last, or open, one blank page. Every box
 * is optional. Each answer is saved on its own, dated: answering again on a
 * later day keeps the earlier answer under the new one (Rob, 2026-12-13);
 * saving again the same day replaces it.
 */
import { useId, useState } from "react";
import { Button } from "@/components/myrtle/button";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { Segmented } from "@/components/myrtle/segmented";
import { Reflection } from "@/components/path/session-parts";
import type { GuidedSet } from "@/lib/content/reflection-sets";
import type { ProgressState } from "@/lib/progress/model";
import { localDay } from "@/lib/progress/dates";
import { useProgress } from "@/lib/progress/hooks";
import { guidedKey } from "@/lib/progress/rules";
import { saveReflection } from "@/lib/progress/store";
import { cn } from "@/lib/cn";

type Mode = "guided" | "open";
type Box = { key: string; label: string; prompt?: string; note?: string };
export type Saved = Record<
  string,
  { today: string; before?: { text: string; at: number } }
>;

const dateLabel = (at: number) =>
  new Date(at).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function GuidedReflection({
  session,
  prompt,
  set,
}: {
  /** The book's or arc's key: the open page and "Any other thoughts?". */
  session: string;
  /** The single question, where no set is written yet. */
  prompt: string;
  set?: GuidedSet;
}) {
  const progress = useProgress();
  if (!set) return <Reflection session={session} prompt={prompt} />;
  if (!progress) return null;
  return (
    <GuidedForm
      key={session}
      session={session}
      set={set}
      saved={savedFor(progress, session, set.questions.length)}
    />
  );
}

/** For each box: today's answer to edit, and the latest from an earlier day. */
function savedFor(progress: ProgressState, session: string, n: number): Saved {
  const today = localDay(Date.now());
  const keys = [
    session,
    ...Array.from({ length: n }, (_, i) => guidedKey(session, i + 1)),
  ];
  const out: Saved = {};
  for (const key of keys) {
    const mine = progress.reflections.filter((r) => r.session === key);
    const now = mine.findLast((r) => r.day === today);
    const before = mine.findLast((r) => r.day !== today && r.text.trim());
    out[key] = {
      today: now?.text ?? "",
      before: before && { text: before.text, at: before.at },
    };
  }
  return out;
}

/** The form itself; /tfl/design-system passes its own `saved` and `save`. */
export function GuidedForm({
  session,
  set,
  saved,
  save = saveReflection,
}: {
  session: string;
  set: GuidedSet;
  saved: Saved;
  save?: (key: string, text: string, at: number, prompt?: string) => void;
}) {
  const id = useId();
  const answered = set.questions.some(
    (_, i) =>
      saved[guidedKey(session, i + 1)].today ||
      saved[guidedKey(session, i + 1)].before,
  );
  const openOnly =
    !answered && !!(saved[session].today || saved[session].before);
  const [mode, setMode] = useState<Mode>(openOnly ? "open" : "guided");
  const [initial, setInitial] = useState(() =>
    Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, v.today])),
  );
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState("");

  const boxes: Box[] =
    mode === "guided"
      ? [
          ...set.questions.map((q, i) => ({
            key: guidedKey(session, i + 1),
            label: q.text,
            prompt: q.text,
            note: q.ref,
          })),
          { key: session, label: "Any other thoughts?" },
        ]
      : [{ key: session, label: "Write whatever stayed with you." }];
  const changed = boxes.filter((b) => text[b.key] !== initial[b.key]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const at = Date.now();
        for (const b of changed) save(b.key, text[b.key], at, b.prompt);
        setInitial({
          ...initial,
          ...Object.fromEntries(changed.map((b) => [b.key, text[b.key]])),
        });
        setStatus("Saved to your journal.");
      }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<Mode>
          label="How to reflect"
          size="md"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setStatus("");
          }}
          options={[
            { value: "guided", label: `${set.questions.length} questions` },
            { value: "open", label: "Blank page" },
          ]}
        />
        {set.draft && <DraftBadge />}
      </div>
      <p id={`${id}-note`} className="mt-2 type-ui-caption text-ink-muted">
        Answer any, or none. Stays in this browser.
      </p>
      <ol className="mt-4 space-y-5">
        {boxes.map((b, i) => {
          const before = saved[b.key].before;
          const box = `${id}-${i}`;
          return (
            <li key={b.key}>
              <label
                htmlFor={box}
                className="block font-reading text-lg leading-snug"
              >
                {b.label}
              </label>
              {b.note && (
                <p className="mt-0.5 type-ui-caption text-ink-muted">
                  {b.note}
                </p>
              )}
              {before && (
                <p className="mt-2 border-l-2 border-rule pl-3 font-reading text-ink-muted whitespace-pre-line">
                  <span className="block type-ui-caption">
                    You wrote, {dateLabel(before.at)}:
                  </span>
                  {before.text}
                </p>
              )}
              <textarea
                id={box}
                aria-describedby={`${id}-note`}
                value={text[b.key] ?? ""}
                maxLength={2000}

                placeholder={before ? "Answer again, if you like" : undefined}
                onChange={(e) => {
                  setText({ ...text, [b.key]: e.target.value });
                  setStatus("");
                }}
                className={cn(
                  mode === "open" ? "min-h-40" : "min-h-24",
                  "mt-2 block w-full max-w-2xl rounded-md border border-rule-strong bg-surface p-(--space-3) font-reading text-lg leading-relaxed text-ink field-sizing-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                )}
              />
            </li>
          );
        })}
      </ol>
      <div className="mt-5 flex items-center gap-4">
        <Button type="submit" disabled={!changed.length}>
          Save
        </Button>
        <span role="status" className="type-ui-caption text-ink-muted">
          {status}
        </span>
      </div>
    </form>
  );
}
