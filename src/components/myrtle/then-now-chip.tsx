import Link from "next/link";
import type { CSSProperties } from "react";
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
import type { Certainty, ThenNow } from "@/lib/content/schema";
import {
  rangeSentence,
  THEN_NOW_KIND_LABEL,
  type ModernText,
  type Segment,
} from "@/lib/then-now";

export type ThenNowView = {
  id: string;
  kind: ThenNow["kind"];
  summary: string;
  certainty: Certainty;
  modern?: ModernText;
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
 * Built on the native Popover API, so it needs no JavaScript: the browser gives
 * click, tap, Enter/Space, Escape, light dismiss and focus order. Where CSS anchor
 * positioning is supported the popover sits by the word; elsewhere it is centred.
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
  const anchor = `--${popId}`;
  const card = (h?: string) => (
    <>
      <span className="flex items-center gap-1.5 text-[0.6875rem] tracking-[0.12em] text-ink-muted uppercase">
        <Icon aria-hidden className="size-3.5" strokeWidth={1.75} />
        Then &amp; Now · {THEN_NOW_KIND_LABEL[view.kind]}
        <SheetClose popId={popId} />
      </span>
      <span
        id={h}
        className="mt-1 block font-reading text-base leading-tight font-medium first-letter:uppercase"
      >
        {text}
      </span>
      {view.modern && <ModernLines modern={view.modern} />}
      <span className="mt-2 block leading-snug text-ink-muted">
        {view.summary}
      </span>
      <span className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <CertaintyBadge level={view.certainty} compact />
        <Link
          href={`/reference/${view.id}`}
          className="font-medium underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
        >
          Read the entry
        </Link>
      </span>
    </>
  );
  return (
    <>
      <button
        type="button"
        popoverTarget={popId}
        aria-haspopup="dialog"
        data-then-now={view.id}
        className="then-now-chip"
        style={{ anchorName: anchor } as CSSProperties}
      >
        {text}
        <Icon aria-hidden className="then-now-glyph" strokeWidth={1.75} />
        <span className="sr-only"> (Then and Now)</span>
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

/** Prose with its Then & Now chips. Plain runs stay plain text. */
export function ChippedText({
  segments,
  views,
  idPrefix,
}: {
  segments: Segment[];
  views: Map<string, ThenNowView>;
  idPrefix: string;
}) {
  return segments.map((s, i) => {
    if (typeof s === "string") return s;
    const view = views.get(s.entry);
    if (!view) return s.text;
    return (
      <ThenNowChip
        key={i}
        text={s.text}
        view={view}
        popId={`${idPrefix}-tn-${s.entry}`}
      />
    );
  });
}
