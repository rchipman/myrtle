import Link from "@/components/myrtle/link";
import {
  Clock,
  Coins,
  BookA,
  Handshake,
  Ruler,
  UsersRound,
  Weight,
  Wheat,
  X,
} from "lucide-react";
import { CertaintyBadge } from "./certainty-badge";
import { ChipHoverCard } from "./chip-hover-card";
import { HoverFacts } from "./hover-facts";
import type { HoverFact } from "@/lib/content/one-sheet-view";
import type { Certainty, ThenNow } from "@/lib/content/schema";
import {
  rangeSentence,
  THEN_NOW_KIND_LABEL,
  type ModernText,
} from "@/lib/then-now";

export type ThenNowView = {
  id: string;
  kind: ThenNow["kind"];
  summary: string;
  certainty: Certainty;
  modern?: ModernText;
  /** Lifted from its full sheet's hover sections, when it has one. */
  facts?: HoverFact[];
};

const KIND_ICON = {
  length: Ruler,
  weight: Weight,
  money: Coins,
  volume: Wheat,
  time: Clock,
  role: UsersRound,
  custom: Handshake,
  word: BookA,
} satisfies Record<ThenNow["kind"], unknown>;

/** "About 9 a.m." / "About 45 cm (18 in)": the value conversions assume. */
function ModernLines({ modern }: { modern: ModernText }) {
  return (
    <>
      <span className="mt-2 block font-reading text-lg leading-snug text-ink">
        About {modern.assumed}
      </span>
      {modern.range && (
        <span className="mt-0.5 block text-xs text-ink-muted">
          {rangeSentence(modern.range)}
        </span>
      )}
    </>
  );
}

/**
 * An inline Then & Now chip: a word in the prose with a dotted underline and a
 * small engraved glyph. Pressing it opens a popover with the modern equivalent,
 * a one-line note, the certainty badge and a link to the Reference entry.
 *
 * The sheet is a native popover: the browser gives click, tap, Enter/Space,
 * Escape, light dismiss and focus order. On screens with a pointer, hovering
 * shows the same card beside the word (ChipHoverCard).
 */
export function ThenNowChip({
  text,
  view,
  popId,
}: {
  /** The words exactly as they appear in the prose. */
  text: string;
  view: ThenNowView;
  /** Unique on the page. */
  popId: string;
}) {
  const Icon = KIND_ICON[view.kind];
  // the hover card is the short form, as a name card's: summary to two
  // lines, each fact on one line; the tapped sheet shows them whole
  const card = (h?: string) => {
    const compact = !h && (view.facts?.length ?? 0) > 0;
    return (
      <>
        <span className="flex items-start gap-1.5">
          <Icon
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-ink-muted"
            strokeWidth={1.75}
          />
          <span className="sr-only">
            Then &amp; Now · {THEN_NOW_KIND_LABEL[view.kind]}:{" "}
          </span>
          <span
            id={h}
            className="block min-w-0 flex-1 font-reading text-base leading-tight font-medium first-letter:uppercase"
          >
            {text}
          </span>
          <SheetClose popId={popId} />
        </span>
        {view.modern && <ModernLines modern={view.modern} />}
        <span
          className={`mt-2 leading-snug text-ink-muted ${compact ? "line-clamp-2" : "block"}`}
        >
          {view.summary}
        </span>
        <HoverFacts facts={view.facts} compact={compact} className="mt-2" />
        <span className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <CertaintyBadge level={view.certainty} compact />
          <Link
            href={`/reference/${view.id}`}
            className="font-medium link-underline"
          >
            Read the entry
          </Link>
        </span>
      </>
    );
  };
  return (
    <>
      <button
        type="button"
        popoverTarget={popId}
        aria-haspopup="dialog"
        data-then-now={view.id}
        className="then-now-chip"
      >
        {text}
        <Icon aria-hidden className="then-now-glyph" strokeWidth={1.75} />
        <span className="sr-only"> (Then and Now)</span>
      </button>
      <ChipHoverCard popId={popId}>{card()}</ChipHoverCard>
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

/** Close for a popover shown as a bottom sheet (globals.css: context sheets). */
export function SheetClose({ popId }: { popId: string }) {
  return (
    <button
      type="button"
      popoverTarget={popId}
      popoverTargetAction="hide"
      className="sheet-close -my-2 -mr-2 ml-auto size-11 shrink-0 items-center justify-center rounded-full text-ink-muted normal-case hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <X aria-hidden className="size-5" />
      <span className="sr-only">Close</span>
    </button>
  );
}
