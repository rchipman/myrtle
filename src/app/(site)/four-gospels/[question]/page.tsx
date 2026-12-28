import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  Accounts,
  GOSPEL_PROSE,
  HowWeKnow,
  KIND_LABEL,
  Marked,
  Views,
} from "@/components/gospels/gospel-accounts";
import { GospelPicture } from "@/components/gospels/gospel-picture";
import { ButtonLink } from "@/components/myrtle/button";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { contentDates } from "@/lib/content-dates";
import {
  FOUR_GOSPELS_HREF,
  gospelQuestionHref,
  gospelQuestions,
  visibleFourGospels,
} from "@/lib/content/four-gospels";
import { claimSourceIds } from "@/lib/content/read";
import type { GospelDifference } from "@/lib/content/schema";
import { getContent, sourcesById } from "@/lib/content/site-content";
import { emphasise } from "@/lib/emphasis";
import { article, breadcrumbs, canonical, describe } from "@/lib/seo";
import { KICKER } from "@/lib/ui";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const ids = gospelQuestions().map((d) => ({ question: d.id }));
  return ids.length > 0 ? ids : [{ question: "__none__" }];
}

/** Lets notFound() return a real 404, as on the era pages. */
export const instant = false;

/** The answer first, in plain words: what differs, without the bold marks. */
const description = (d: GospelDifference) =>
  describe(
    emphasise([d.short.join(" ")])
      .map((p) => p.part)
      .join(""),
  );

export async function generateMetadata({
  params,
}: PageProps<"/four-gospels/[question]">): Promise<Metadata> {
  const { question } = await params;
  const d = gospelQuestions().find((x) => x.id === question);
  if (!d) return {};
  return {
    title: d.search,
    description: description(d),
    ...canonical(gospelQuestionHref(d.id)),
  };
}

/**
 * One place the Gospels differ (seo-landing-pages, Rob's mock A): the
 * question, the four accounts side by side, each view at its strongest and
 * no winner named. The same parts that sat on the one long page.
 */
export default async function GospelQuestionPage({
  params,
}: PageProps<"/four-gospels/[question]">) {
  const { question } = await params;
  const page = visibleFourGospels();
  const at = page?.differences.findIndex((x) => x.id === question) ?? -1;
  if (!page || at < 0) notFound();
  const d = page.differences[at];
  const prev = page.differences[at - 1];
  const next = page.differences[at + 1];
  const titles = new Map(getContent().sources.map((s) => [s.id, s]));
  const sources = [
    ...new Set([
      ...claimSourceIds(d.claims),
      ...d.views.flatMap((v) => v.sources),
    ]),
  ];

  return (
    <div className="pb-16">
      <script
        {...article({
          headline: d.search,
          description: description(d),
          path: gospelQuestionHref(d.id),
          image: d.picture,
          dates: contentDates(["content/four-gospels.json"]),
        })}
      />
      <script
        {...breadcrumbs([
          ["Home", "/"],
          ["The Bible timeline", "/eras"],
          ["The Life of Jesus", "/eras/jesus"],
          [page.title, FOUR_GOSPELS_HREF],
          [d.title, gospelQuestionHref(d.id)],
        ])}
      />
      <Breadcrumb
        items={[
          { label: "Bible timeline", href: "/eras" },
          { label: "The Life of Jesus", href: "/eras/jesus" },
          { label: page.title, href: FOUR_GOSPELS_HREF },
          { label: d.title },
        ]}
      />

      <ReadingSurface as="article" className="mt-8">
        <div className="grid grid-cols-1 items-start gap-(--space-6) lg:grid-cols-[minmax(0,48rem)_minmax(0,1fr)]">
          <div>
            <header>
              <p className={KICKER}>
                {at + 1} of {page.differences.length} · {KIND_LABEL[d.kind]}
              </p>
              <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
                {d.title}
              </h1>
              <p className="mt-3 font-read text-read-1 leading-snug text-ink-muted italic">
                {d.question}
              </p>
              {page.status === "draft" && (
                <p className="mt-2 type-ui-caption text-ink-muted">
                  Draft: we welcome corrections.
                </p>
              )}
            </header>
            <section aria-labelledby="short-title" className="mt-8">
              <SectionHeading id="short-title" title="In short" />
              <div className={`mt-3 ${GOSPEL_PROSE}`}>
                {d.short.map((p, i) => (
                  <Marked key={i} text={p} />
                ))}
              </div>
            </section>
          </div>
          {d.picture && (
            <GospelPicture
              lead
              picture={d.picture}
              sizes="(min-width: 1024px) 26rem, 100vw"
              className="max-lg:order-first"
            />
          )}
        </div>

        <section aria-labelledby="accounts-title" className="mt-12">
          {/* no rule of its own: the open-book rule sits just under it */}
          <h2
            id="accounts-title"
            className="font-read text-read-2 leading-read-tight font-medium text-ink"
          >
            The four accounts
          </h2>
          <Accounts accounts={d.accounts} />
        </section>

        <Views views={d.views} sources={titles} />

        {d.stake && (
          <p className="mt-6 max-w-(--read-measure) font-read text-read-0 leading-read">
            <span className="type-kicker text-ink">What they agree on</span>
            <br />
            {d.stake}
          </p>
        )}

        <HowWeKnow claims={d.claims} />

        <section aria-labelledby="sources-title" className="mt-12 max-w-3xl">
          <SectionHeading id="sources-title" title="Sources" />
          <div className="mt-4">
            <SourcesList sources={sourcesById(sources)} heading={null} />
          </div>
        </section>
      </ReadingSurface>

      <nav
        aria-label="More differences"
        className="mt-(--space-7) flex flex-wrap items-center justify-between gap-(--space-3) border-t border-rule pt-(--space-5)"
      >
        <ButtonLink
          variant="quiet"
          href={prev ? gospelQuestionHref(prev.id) : FOUR_GOSPELS_HREF}
        >
          <ArrowLeft aria-hidden className="size-4" />
          {prev ? prev.title : page.title}
        </ButtonLink>
        <ButtonLink
          href={
            next ? gospelQuestionHref(next.id) : `${FOUR_GOSPELS_HREF}#decide`
          }
        >
          {next ? next.title : "You decide"}
          <ArrowRight aria-hidden className="size-4" />
        </ButtonLink>
      </nav>
    </div>
  );
}
