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
            className="pt-2 font-sans text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase"
          >
            {b.text}
          </h4>
        ) : (
          <p key={i}>
            {b.verses.map((v) => (
              <span key={`${v.chapter}:${v.verse}`}>
                <sup className="mr-0.5 font-sans text-[0.6em] font-semibold text-ink-muted tabular-nums">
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
 * BSB or KJV as the reader set it in the My Journey menu: both are in the
 * page and CSS shows one (`.tr-pair`, src/lib/translation.ts).
 * Verse numbers are superscripts; references that don't parse are listed as plain text.
 */
export function PassageReader({
  refs,
}: {
  refs: string[];
  /** Kept for callers; no longer needed now the switch is site-wide. */
  idPrefix?: string;
}) {
  return (
    <ul className="space-y-2">
      {refs.map((ref, i) => {
        if (!isValidRef(ref))
          return (
            <li key={ref} className="font-sans text-sm text-ink-muted">
              {ref}
            </li>
          );
        const label = formatRef(ref);
        return (
          <li key={ref}>
            <Disclosure
              title={
                <span className="inline-flex items-center gap-2">
                  <BookOpen aria-hidden className="size-4 text-ink-muted" />
                  Read the full passage
                </span>
              }
              hint={label}
            >
              <div className="tr-pair">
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
                    <p className="mt-4 font-sans text-xs text-ink-muted">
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
