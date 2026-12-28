import type { Metadata } from "next";
import { breadcrumbs, canonical, describe } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import {
  GOSPEL_NAME,
  GOSPEL_PROSE,
  HowWeKnow,
  KIND_LABEL,
  Marked,
  Views,
  gospelQuote,
} from "@/components/gospels/gospel-accounts";
import { GospelPicture } from "@/components/gospels/gospel-picture";
import { OpenCue } from "@/components/myrtle/open-cue";
import { QuoteStack } from "@/components/myrtle/quote-block";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import {
  FOUR_GOSPELS_HREF,
  gospelQuestionHref,
  toldIn,
  visibleFourGospels,
} from "@/lib/content/four-gospels";
import { claimSourceIds } from "@/lib/content/read";
import { GOSPELS } from "@/lib/content/schema";
import { getContent, sourcesById } from "@/lib/content/site-content";
import { CARD_LINK, KICKER } from "@/lib/ui";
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

const LINK = "link-underline";

/**
 * Where and why the Gospels differ (MVP goal 14, Rob 2026-12-10): why four
 * accounts would differ at all, and a card to each of the six places they do.
 * Each difference has its own page ([question]), so a search for one lands on
 * its answer (seo-landing-pages). Words in content/four-gospels.json.
 */
export default function Page() {
  const page = visibleFourGospels();
  if (!page) notFound();
  const all = new Map(getContent().sources.map((s) => [s.id, s]));
  const everySource = [
    ...new Set([
      ...claimSourceIds(page.why.claims),
      ...page.why.views.flatMap((v) => v.sources),
    ]),
  ];

  return (
    <div className="pb-16">
      <script
        {...breadcrumbs([
          ["Home", "/"],
          ["The Bible timeline", "/eras"],
          ["The Life of Jesus", "/eras/jesus"],
          [page.title, FOUR_GOSPELS_HREF],
        ])}
      />
      <Breadcrumb
        items={[
          { label: "Bible timeline", href: "/eras" },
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
          <div className={`mt-3 ${GOSPEL_PROSE}`}>
            {page.short.map((p, i) => (
              <Marked key={i} text={p} />
            ))}
          </div>
        </section>

        <section aria-labelledby="six-title" className="mt-12">
          <p className={KICKER}>Six differences</p>
          <h2 id="six-title" className="mt-1 type-ui-heading text-ink">
            Where the accounts part ways
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-(--space-4) sm:grid-cols-2 lg:grid-cols-3">
            {page.differences.map((d) => (
              // the id keeps old links to a part of the one long page landing
              <li key={d.id} id={d.id} className="scroll-mt-20">
                <Link
                  href={gospelQuestionHref(d.id)}
                  className={cn(
                    CARD_LINK,
                    "group flex h-full flex-col overflow-hidden p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                  )}
                >
                  {d.picture && (
                    <GospelPicture
                      picture={d.picture}
                      sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
                    />
                  )}
                  <span className="flex flex-1 flex-col p-(--space-4)">
                    <span className="type-kicker text-ink-muted">
                      {KIND_LABEL[d.kind]}
                    </span>
                    <span className="mt-1 font-read text-read-1 leading-read-tight font-medium text-balance text-ink">
                      {d.title}
                    </span>
                    <span className="mt-1 type-ui-body text-ink-muted">
                      {d.question}
                    </span>
                    <span className="mt-2 type-ui-caption text-ink-muted">
                      {toldIn(d)}
                    </span>
                    <OpenCue className="mt-auto pt-3" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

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
            <div className={`mt-5 ${GOSPEL_PROSE}`}>
              {page.why.body.map((p, i) => (
                <Marked key={i} text={p} />
              ))}
            </div>
            {page.why.quotes.length > 0 && (
              <QuoteStack
                className="mt-6 max-w-(--read-measure)"
                quotes={page.why.quotes.map(gospelQuote)}
              />
            )}
          </div>
          <Views views={page.why.views} sources={all} />
          <HowWeKnow claims={page.why.claims} />
        </section>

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
            <SourcesList sources={sourcesById(everySource)} heading={null} />
          </div>
        </section>
      </ReadingSurface>
    </div>
  );
}
