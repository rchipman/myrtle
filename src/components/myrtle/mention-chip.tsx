import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import type { EntityView } from "./entity-chip";
import { Portrait } from "./portrait";
import { OriginalName, SayName } from "./say-name";
import { SheetClose } from "./then-now-chip";
import { KIND_LABEL } from "@/lib/entity-kind";

/** An entity as a mention card shows it; `key` is its glossary anchor. */
export type MentionView = EntityView & {
  key: string;
  /** What it is, when the kind's own label doesn't fit ("People", "Spirit or god"). */
  label?: string;
  /** Whether it has a glossary entry to link to (default yes). */
  glossary?: boolean;
};

/**
 * A name in the prose (a person, place, object or concept the idea is
 * tagged with) with a dashed underline. Pressing it opens a small card: the
 * portrait (or the medallion initial), what it is, the name, one line about
 * it and a link to its glossary entry.
 *
 * The same native popover as the Then & Now chips, so it shares their
 * placement: in the top layer (never clipped by a card), beside the word, and
 * flipped or centred when the word is near the edge of the screen.
 */
export function MentionChip({
  text,
  view,
  popId,
}: {
  /** The words exactly as they appear in the prose. */
  text: string;
  view: MentionView;
  /** Unique on the page. */
  popId: string;
}) {
  const anchor = `--${popId}`;
  const card = (h?: string) => (
    <>
      <span className="flex items-start gap-3">
        <Portrait
          id={view.portrait ?? ""}
          alt={view.portrait ? "" : view.name}
          size={48}
          variant="bust"
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-center text-[0.6875rem] tracking-[0.12em] text-ink-muted uppercase">
            {view.label ?? KIND_LABEL[view.kind]}
            <SheetClose popId={popId} />
          </span>
          <span
            id={h}
            className="mt-0.5 block font-reading text-base leading-tight font-medium"
          >
            {view.name}
          </span>
          {view.say && (
            <SayName name={view.name} say={view.say} className="mt-0.5" />
          )}
        </span>
      </span>
      <span className="mt-2 block leading-snug text-ink-muted">
        {view.summary}
      </span>
      {view.original && (
        <OriginalName original={view.original} className="mt-2" />
      )}
      {view.glossary !== false && (
        <Link
          href={`/glossary#${view.key}`}
          className="mt-3 inline-flex items-center gap-1 font-medium underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
        >
          In the glossary
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
      {view.dive && (
        <Link
          href={`/deep-dives/${view.dive}`}
          className="mt-1.5 flex w-fit items-center gap-1 font-medium underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
        >
          Take the deep dive
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </>
  );
  return (
    <>
      <button
        type="button"
        popoverTarget={popId}
        aria-haspopup="dialog"
        data-mention={view.key}
        className="mention-chip"
        style={{ anchorName: anchor } as CSSProperties}
      >
        {text}
      </button>
      <span
        aria-hidden
        inert
        className="then-now-pop rounded-lg border border-rule bg-surface-raised p-3 font-ui text-sm text-ink shadow-raised"
        style={{ positionAnchor: anchor } as CSSProperties}
      >
        {card()}
      </span>
      <span
        id={popId}
        popover="auto"
        role="dialog"
        aria-labelledby={`${popId}-h`}
        className="context-sheet border-rule bg-surface-raised font-ui text-ink"
      >
        {card(`${popId}-h`)}
      </span>
    </>
  );
}
