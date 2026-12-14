import type { Metadata } from "next";
import { canonical, describe } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { Disclosure } from "@/components/myrtle/disclosure";
import {
  QuoteBlock,
  QuoteStack,
  type QuoteView,
} from "@/components/myrtle/quote-block";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { formatRef } from "@/lib/bible/reference";
import {
  FOUR_GOSPELS_HREF,
  visibleFourGospels,
} from "@/lib/content/four-gospels";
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
import { getContent, sourcesById } from "@/lib/content/site-content";
import { emphasise } from "@/lib/emphasis";
import { PANEL_RAISED, KICKER } from "@/lib/ui";
import { cn } from "@/lib/cn";

export async function generateMetadata(): Promise<Metadata> {
  const page = visibleFourGospels();
  return page
    ? {
        title: page.title,
        description: describe(page.dek),
        ...canonical(FOUR_GOSPELS_HREF),
      }
    : {};
}

const GOSPEL_NAME: Record<GospelId, string> = {
  matthew: "Matthew",
  mark: "Mark",
  luke: "Luke",
  john: "John",
};

const KIND_LABEL: Record<GospelDifference["kind"], string> = {
  order: "When it happened",
  wording: "How it is worded",
  who: "Who was there",
};

const PROSE =
  "max-w-(--read-measure) space-y-4 font-read text-read-1 leading-read";
const LINK = "link-underline";

const view = (q: Quote): QuoteView => ({
  ref: formatRef(q.ref),
  translation: q.translation,
  text: q.text,
  ...quoteExtras(q),
});

/** A paragraph with its `**key phrase**` marks in bold. */
function Marked({ text }: { text: string }) {
  return (
    <p>
      {emphasise([text]).map(({ part, strong }, i) =>
        strong ? <strong key={i}>{part}</strong> : part,
      )}
    </p>
  );
}

/**
 * Where and why the Gospels differ (MVP goal 14, Rob 2026-12-10): six places
 * the four accounts differ, set side by side in four columns (one per Gospel,
 * stacking on phones), with what scholars say about why, each view at its
 * strongest and no winner named. Words in content/four-gospels.json.
 */
export default function Page() {
  const page = visibleFourGospels();
  if (!page) notFound();
  const all = new Map(getContent().sources.map((s) => [s.id, s]));
  const everySource = [
    ...new Set([
      ...claimSourceIds(page.why.claims),
      ...page.why.views.flatMap((v) => v.sources),
      ...page.differences.flatMap((d) => [
        ...claimSourceIds(d.claims),
        ...d.views.flatMap((v) => v.sources),
      ]),
    ]),
  ];

  return (
    <div className="pb-16">
      <Breadcrumb
        items={[
          { label: "The Life of Jesus", href: "/eras/jesus" },
          { label: page.title },
        ]}
      />

      <ReadingSurface as="article" className="mt-8">
        <header className="max-w-3xl">
          <p className={KICKER}>Side by side · Matthew, Mark, Luke and John</p>
          <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
            {page.title}
          </h1>
          <p className="mt-3 font-sans text-base text-ink-muted">{page.dek}</p>
          {page.status === "draft" && (
            <p className="mt-2 type-ui-caption text-ink-muted">
              Draft: we welcome corrections.
            </p>
          )}
        </header>

        <section aria-labelledby="short-title" className="mt-10 max-w-3xl">
          <h2 id="short-title" className="type-ui-heading text-ink">
            In short
          </h2>
          <div className={`mt-3 ${PROSE}`}>
            {page.short.map((p, i) => (
              <Marked key={i} text={p} />
            ))}
          </div>
        </section>

        <nav aria-labelledby="contents-title" className="mt-10 max-w-3xl">
          <h2 id="contents-title" className="type-ui-heading text-ink">
            On this page
          </h2>
          <ol className="mt-3 divide-y divide-rule border-y border-rule font-ui">
            {[
              { id: "why", title: page.why.title, sub: "The big picture" },
              ...page.differences.map((d) => ({
                id: d.id,
                title: d.title,
                sub: KIND_LABEL[d.kind],
              })),
              { id: "decide", title: "You decide", sub: "Over to you" },
            ].map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex items-center gap-3 py-2.5 hover:bg-surface"
                >
                  <span className="w-5 text-right text-sm text-ink-muted tabular-nums">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base leading-snug">
                      {s.title}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {s.sub}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <section
          id="why"
          aria-labelledby="why-title"
          className="mt-16 scroll-mt-20 border-t border-rule pt-10"
        >
          <div className="max-w-3xl">
            <p className={KICKER}>The big picture</p>
            <h2
              id="why-title"
              className="mt-1 font-read text-read-2 leading-read-tight font-medium text-balance"
            >
              {page.why.title}
            </h2>
            <div className={`mt-5 ${PROSE}`}>
              {page.why.body.map((p, i) => (
                <Marked key={i} text={p} />
              ))}
            </div>
            {page.why.quotes.length > 0 && (
              <QuoteStack
                className="mt-6 max-w-(--read-measure)"
                quotes={page.why.quotes.map(view)}
              />
            )}
          </div>
          <Views views={page.why.views} sources={all} />
          <HowWeKnow claims={page.why.claims} />
        </section>

        {page.differences.map((d, i) => (
          <Difference key={d.id} d={d} number={i + 1} sources={all} />
        ))}

        <section
          id="decide"
          aria-labelledby="decide-title"
          className="mt-16 max-w-3xl scroll-mt-20 border-t border-rule pt-10"
        >
          <p className={KICKER}>Over to you</p>
          <h2
            id="decide-title"
            className="mt-1 font-read text-read-2 leading-read-tight font-medium"
          >
            You decide
          </h2>
          <p className="mt-5 max-w-(--read-measure) font-read text-read-1 leading-read">
            {page.decide}
          </p>
          <p className="mt-4 font-ui text-sm text-ink-muted">
            Read them whole:{" "}
            {GOSPELS.map((g, i) => (
              <span key={g}>
                {i > 0 && " · "}
                <Link href={`/read/${g}`} className={LINK}>
                  {GOSPEL_NAME[g]}
                </Link>
              </span>
            ))}
          </p>
        </section>

        <section
          aria-labelledby="sources-title"
          className="mt-16 max-w-3xl border-t border-rule pt-10"
        >
          <h2 id="sources-title" className="type-ui-heading text-ink">
            Sources
          </h2>
          <div className="mt-4">
            <SourcesList sources={sourcesById(everySource)} />
          </div>
        </section>
      </ReadingSurface>
    </div>
  );
}

/** One difference: the question, the four columns, the explanations. */
function Difference({
  d,
  number,
  sources,
}: {
  d: GospelDifference;
  number: number;
  sources: Map<string, { title: string }>;
}) {
  return (
    <section
      id={d.id}
      aria-labelledby={`${d.id}-title`}
      className="mt-16 scroll-mt-20 border-t border-rule pt-10"
    >
      <div className="max-w-3xl">
        <p className={KICKER}>
          {number} · {KIND_LABEL[d.kind]}
        </p>
        <h2
          id={`${d.id}-title`}
          className="mt-1 font-read text-read-2 leading-read-tight font-medium text-balance"
        >
          {d.title}
        </h2>
        <p className="mt-3 font-read text-read-0 leading-snug text-ink-muted italic">
          {d.question}
        </p>
        <div className={`mt-5 ${PROSE}`}>
          {d.short.map((p, i) => (
            <Marked key={i} text={p} />
          ))}
        </div>
      </div>

      {/* The one new piece: four columns, one per Gospel, stacking on phones. */}
      <ol
        aria-label="The four accounts"
        className="mt-8 grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 xl:grid-cols-4"
      >
        {GOSPELS.map((g) => {
          const a = d.accounts[g];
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
                <QuoteBlock quote={view(a.quote)} className="mt-2" />
              ) : (
                <p className="mt-3 font-ui text-sm text-ink-muted italic">
                  Not told in {GOSPEL_NAME[g]}.
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <Views views={d.views} sources={sources} />

      {d.stake && (
        <p className="mt-6 max-w-(--read-measure) rounded-lg bg-surface p-4 font-read text-read-0 leading-read">
          <span className="type-kicker text-ink">What they agree on</span>
          <br />
          {d.stake}
        </p>
      )}

      <HowWeKnow claims={d.claims} />
    </section>
  );
}

/** Each explanation at its strongest, side by side, with who holds it. */
function Views({
  views,
  sources,
}: {
  views: GospelView[];
  sources: Map<string, { title: string }>;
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
            <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed">
              {v.text}
            </p>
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

function HowWeKnow({ claims }: { claims: Claim[] }) {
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
