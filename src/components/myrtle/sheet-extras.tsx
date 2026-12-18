import type { ReactNode } from "react";
import { Lightbulb, Scale, ZoomIn } from "lucide-react";
import type { Notes } from "@/lib/content/footnotes";
import {
  CALLOUT_TITLE,
  type CalloutKind,
  type SheetSectionView,
} from "@/lib/content/one-sheet-view";
import { Footnote } from "./footnote";
import { ClaimLine } from "./claim-line";
import { OutsidePicture } from "./outside-picture";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";

/**
 * A section's quick facts: two or three figures in a row above its prose,
 * for the reader who wants only the facts (Rob, 2026-12-08). Each is cited.
 */
export function SheetStats({
  stats,
  notes,
}: {
  stats: SheetSectionView["stats"];
  notes: Notes;
}) {
  if (stats.length === 0) return null;
  return (
    <dl className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {stats.map((s) => (
        <div
          key={s.label}
          className={cn(PANEL_RAISED, "flex flex-col px-3 py-2.5")}
        >
          <dt className="mt-1 font-sans text-xs leading-snug text-ink-muted">
            {s.label}
            <Footnote id={s.source} notes={notes} />
          </dt>
          <dd className="order-first font-read text-2xl leading-none font-medium text-ink">
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * One section of a sheet, the same on a glossary sheet and a Then & Now
 * term's: its heading, quick facts, prose, callout, sourced facts and
 * picture. `para` renders the section's next paragraph (prose, then the
 * callout's text) with its marked names and footnotes.
 */
export function SheetSection({
  s,
  notes,
  para,
  heading,
  id = `s-${s.key}`,
  className = "mt-8",
}: {
  s: SheetSectionView;
  notes: Notes;
  para: (key: string) => ReactNode;
  heading: string;
  /** Its anchor; "short" for In short, which the contents rail links as such. */
  id?: string;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id} className={heading}>
        {s.title}
      </h2>
      <SheetStats stats={s.stats} notes={notes} />
      {s.paragraphs.length > 0 && (
        <div className="prose-myrtle">
          {s.paragraphs.map((_, i) => (
            <p key={i}>{para(s.key)}</p>
          ))}
        </div>
      )}
      {s.callout && (
        <SheetCallout kind={s.callout.kind}>{para(s.key)}</SheetCallout>
      )}
      {s.claims.length > 0 && (
        <div className="mt-3 space-y-4">
          {s.claims.map((c) => (
            <ClaimLine key={c.text} claim={c} notes={notes} />
          ))}
        </div>
      )}
      {s.figure && (
        <OutsidePicture
          img={s.figure}
          sizes="(min-width: 768px) 42rem, 100vw"
          aspect="aspect-[16/9]"
          className="mt-6"
        />
      )}
    </section>
  );
}

const ICON: Record<CalloutKind, typeof Lightbulb> = {
  "did-you-know": Lightbulb,
  "in-dispute": Scale,
  "look-closer": ZoomIn,
};

/** A boxed aside in a section: "Did you know?" and its kin. */
export function SheetCallout({
  kind,
  children,
}: {
  kind: CalloutKind;
  /** Its text, with its footnotes and marked names. */
  children: ReactNode;
}) {
  const Icon = ICON[kind];
  return (
    <aside className="my-5 rounded-md border-l-4 border-gilt bg-surface-sunken px-4 py-3">
      <p className="flex items-start gap-2 font-read text-read-0 leading-read">
        <Icon
          aria-hidden
          className="mt-[0.35em] size-4 shrink-0 text-ink-muted"
        />
        <span className="min-w-0 flex-1">
          <span className="sr-only">{CALLOUT_TITLE[kind]}: </span>
          {children}
        </span>
      </p>
    </aside>
  );
}
