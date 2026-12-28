/**
 * The parts the Four Gospels pages share (MVP goal 14, Rob 2026-12-10): the
 * four accounts side by side, the views on why they differ and how we know.
 * The hub (/four-gospels) and each difference's page draw from here.
 */
import { ClaimLine } from "@/components/myrtle/claim-line";
import { Disclosure } from "@/components/myrtle/disclosure";
import { QuoteBlock, type QuoteView } from "@/components/myrtle/quote-block";
import { SourcesList } from "@/components/myrtle/sources-list";
import { formatRef } from "@/lib/bible/reference";
import { quoteExtras } from "@/lib/content/quote-listen";
import { claimSourceIds } from "@/lib/content/read";
import {
  GOSPELS,
  type Claim,
  type GospelDifference,
  type GospelId,
  type GospelView,
  type Quote,
} from "@/lib/content/schema";
import { sourcesById } from "@/lib/content/site-content";
import { emphasise } from "@/lib/emphasis";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";

type SourceTitles = Map<string, { title: string }>;

export const GOSPEL_NAME: Record<GospelId, string> = {
  matthew: "Matthew",
  mark: "Mark",
  luke: "Luke",
  john: "John",
};

export const KIND_LABEL: Record<GospelDifference["kind"], string> = {
  order: "When it happened",
  wording: "How it is worded",
  who: "Who was there",
};

export const GOSPEL_PROSE =
  "max-w-(--read-measure) space-y-4 font-read text-read-1 leading-read";

export const gospelQuote = (q: Quote): QuoteView => ({
  ref: formatRef(q.ref),
  translation: q.translation,
  text: q.text,
  ...quoteExtras(q),
});

/** A paragraph with its `**key phrase**` marks in bold. */
export function Marked({ text }: { text: string }) {
  return (
    <p>
      {emphasise([text]).map(({ part, strong }, i) =>
        strong ? <strong key={i}>{part}</strong> : part,
      )}
    </p>
  );
}

/** Four columns, one per Gospel, stacking on phones. */
export function Accounts({
  accounts,
}: {
  accounts: GospelDifference["accounts"];
}) {
  return (
    <ol
      aria-label="The four accounts"
      className="mt-8 grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 xl:grid-cols-4"
    >
      {GOSPELS.map((g) => {
        const a = accounts[g];
        return (
          <li
            key={g}
            className="flex min-w-0 flex-col border-t-2 border-rule-strong pt-3"
          >
            <p className="font-read text-read-0 leading-tight font-medium">
              {GOSPEL_NAME[g]}
            </p>
            <p className="mt-1 font-ui text-sm leading-snug text-ink-muted">
              {a.note}
            </p>
            {a.quote ? (
              <QuoteBlock quote={gospelQuote(a.quote)} className="mt-2" />
            ) : (
              <p className="mt-3 font-ui text-sm text-ink-muted italic">
                Not told in {GOSPEL_NAME[g]}.
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Each explanation at its strongest, side by side, with who holds it. */
export function Views({
  views,
  sources,
}: {
  views: GospelView[];
  sources: SourceTitles;
}) {
  return (
    <div className="mt-8">
      <p className="type-kicker text-ink">How it is explained</p>
      <p className="mt-1 font-ui text-sm text-ink-muted">
        Each view in its strongest form, in no order of merit.
      </p>
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {views.map((v) => (
          <li
            key={v.label}
            className={cn(PANEL_RAISED, "flex flex-col p-4 font-ui")}
          >
            <p className="font-read text-xl leading-tight font-medium">
              {v.label}
            </p>
            <p className="mt-1 text-xs text-ink-muted">{v.who}</p>
            <p className="mt-2 flex-1 type-ui-body">{v.text}</p>
            <p className="mt-3 border-t border-rule pt-2 text-xs text-ink-muted">
              {v.sources
                .flatMap((id) => sources.get(id)?.title ?? [])
                .join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HowWeKnow({ claims }: { claims: Claim[] }) {
  if (claims.length === 0) return null;
  return (
    <Disclosure title="How we know" className="mt-6 max-w-3xl">
      <ul className="space-y-4">
        {claims.map((c, i) => (
          <li key={i}>
            <ClaimLine claim={c} />
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <SourcesList sources={sourcesById(claimSourceIds(claims))} />
      </div>
    </Disclosure>
  );
}
