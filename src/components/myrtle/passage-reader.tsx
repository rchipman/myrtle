import { BookOpen } from "lucide-react";
import { getChapter } from "@/lib/bible/text";
import {
  buildPassageBlocks,
  type PassageBlock,
} from "@/lib/bible/passage-view";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import type { Translation } from "@/lib/content/schema";
import { speechSegments } from "@/lib/speech";
import { Disclosure } from "./disclosure";
import { SpeechText } from "./speech-text";

const TRANSLATIONS: Array<{ id: Translation; credit: string }> = [
  { id: "BSB", credit: "Berean Standard Bible" },
  { id: "KJV", credit: "King James Version" },
];

function Passage({ blocks }: { blocks: PassageBlock[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((b, i) =>
        b.type === "heading" ? (
          <h4
            key={i}
            className="pt-2 font-sans text-xs font-semibold tracking-[0.12em] text-fg-muted uppercase"
          >
            {b.text}
          </h4>
        ) : (
          <p key={i}>
            {b.verses.map((v) => (
              <span key={`${v.chapter}:${v.verse}`}>
                <sup className="mr-0.5 font-sans text-[0.6em] font-semibold text-fg-muted tabular-nums">
                  {v.label}
                </sup>
                <SpeechText
                  text={v.text}
                  segments={
                    v.wj &&
                    speechSegments(
                      v.text,
                      v.wj.map(([start, end]) => ({
                        who: "jesus" as const,
                        start,
                        end,
                      })),
                    )
                  }
                />{" "}
              </span>
            ))}
          </p>
        ),
      )}
    </div>
  );
}

/**
 * "Read the full passage": one inline expander per reference, loaded on the server.
 * BSB by default with a KJV switch. The switch is two radio buttons plus CSS
 * (`.passage-switch` in globals.css), so it works without JavaScript.
 * Verse numbers are superscripts; references that don't parse are listed as plain text.
 */
export function PassageReader({
  refs,
  idPrefix,
}: {
  refs: string[];
  idPrefix: string;
}) {
  return (
    <ul className="space-y-2">
      {refs.map((ref, i) => {
        if (!isValidRef(ref))
          return (
            <li key={ref} className="font-sans text-sm text-fg-muted">
              {ref}
            </li>
          );
        const label = formatRef(ref);
        const name = `${idPrefix}-tr-${i}`;
        return (
          <li key={ref}>
            <Disclosure
              title={
                <span className="inline-flex items-center gap-2">
                  <BookOpen aria-hidden className="size-4 text-fg-muted" />
                  Read the full passage
                </span>
              }
              hint={label}
            >
              <div className="passage-switch">
                <fieldset className="mb-4 flex items-center gap-3 font-sans text-xs">
                  <legend className="sr-only">Translation</legend>
                  <span className="inline-flex overflow-hidden rounded-full border border-rule">
                    {TRANSLATIONS.map((t) => (
                      <label key={t.id} className="relative cursor-pointer">
                        <input
                          type="radio"
                          name={name}
                          value={t.id}
                          defaultChecked={t.id === "BSB"}
                          className="peer sr-only"
                        />
                        <span
                          title={t.credit}
                          className="block px-3 py-1 transition-colors peer-checked:bg-fill-strong peer-checked:text-fg-inverse peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 hover:bg-surface-sunken peer-checked:hover:bg-fill-strong"
                        >
                          {t.id}
                        </span>
                      </label>
                    ))}
                  </span>
                </fieldset>
                {TRANSLATIONS.map((t) => (
                  <div
                    key={t.id}
                    data-tr={t.id}
                    lang="en"
                    className="read-scripture text-read-0 leading-read"
                  >
                    <Passage
                      blocks={buildPassageBlocks(ref, (book, ch) =>
                        getChapter(t.id, book, ch),
                      )}
                    />
                    <p className="mt-4 font-sans text-xs text-fg-muted">
                      {t.credit} ({t.id})
                    </p>
                  </div>
                ))}
              </div>
            </Disclosure>
          </li>
        );
      })}
    </ul>
  );
}
