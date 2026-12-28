import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/myrtle/button";
import Link from "@/components/myrtle/link";
import { OpenCue } from "@/components/myrtle/open-cue";
import { RoundPic } from "@/components/myrtle/round-pic";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { bibleTimeline } from "@/lib/content/era-door";
import {
  FOUR_GOSPELS_HREF,
  visibleFourGospels,
} from "@/lib/content/four-gospels";
import { breadcrumbs, canonical, describe } from "@/lib/seo";
import { KICKER } from "@/lib/ui";

export function generateMetadata(): Metadata {
  const page = bibleTimeline();
  return page
    ? {
        // the search it answers, "Bible timeline", first
        title: "Bible timeline: 11 eras, creation to the church",
        description: describe(page.dek),
        ...canonical("/eras"),
      }
    : {};
}

/**
 * The Bible timeline (seo-landing-pages, Rob's mock A, 2026-12-28): every
 * era in order on the gilt spine of an era page's "How it unfolds", each
 * row its sketch, its rough dates and its dek, opening its front door.
 * Words in content/era-doors.json.
 */
export default function BibleTimelinePage() {
  const page = bibleTimeline();
  if (!page) notFound();
  const gospels = visibleFourGospels();
  return (
    <div className="pb-16">
      <script
        {...breadcrumbs([
          ["Home", "/"],
          [page.title, "/eras"],
        ])}
      />
      <Breadcrumb
        items={[
          { label: "Atlas", href: "/atlas" },
          { label: "Bible timeline" },
        ]}
      />
      <article className="mt-8">
        <header className="max-w-3xl">
          <p className={KICKER}>{page.kicker}</p>
          <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
            {page.title}
          </h1>
          <p className="mt-3 type-ui-body text-ink-muted">{page.dek}</p>
          {page.status === "draft" && (
            <p className="mt-2 type-ui-caption text-ink-muted">
              Draft: we welcome corrections.
            </p>
          )}
        </header>

        {/* the summary and the way in beside the eras, so a wide screen is
            never half empty; on phones the way in comes before the list */}
        <div className="mt-10 grid grid-cols-1 gap-(--space-7) lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="lg:sticky lg:top-24 lg:self-start">
            {page.short.length > 0 && (
              <section aria-labelledby="short-title">
                <SectionHeading id="short-title" title="In short" />
                <div className="mt-3 max-w-(--read-measure) space-y-4 font-read text-read-1 leading-read">
                  {page.short.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </section>
            )}

            <div className="not-first:mt-6 flex flex-wrap gap-3">
              <ButtonLink href={page.eras[0].href}>
                Start at the beginning
              </ButtonLink>
              {gospels && (
                <ButtonLink variant="secondary" href={FOUR_GOSPELS_HREF}>
                  {gospels.title}
                </ButtonLink>
              )}
            </div>
          </div>
          <section aria-labelledby="unfolds-title">
            <SectionHeading id="unfolds-title" title="How it unfolds" />
            <ol className="mt-(--space-4) space-y-(--space-5)">
              {page.eras.map((e, i) => (
                <li
                  key={e.id}
                  className="relative not-last:before:absolute not-last:before:top-14 not-last:before:-bottom-(--space-5) not-last:before:left-[27px] not-last:before:w-0.5 not-last:before:bg-gilt/40"
                >
                  <Link
                    href={e.href}
                    className="group flex gap-(--space-4) rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
                  >
                    <RoundPic src={e.picture} n={i + 1} size={56} />
                    <span className="min-w-0 pt-0.5">
                      <span className="block type-kicker text-ink">
                        {e.when}
                      </span>
                      <h3 className="mt-0.5 font-read text-read-1 leading-read-tight font-medium text-balance text-ink group-hover:underline group-hover:decoration-rule-strong group-hover:underline-offset-4">
                        {e.title}
                      </h3>
                      <span className="mt-1 block type-ui-body text-ink-muted">
                        {e.dek}
                      </span>
                      <OpenCue className="mt-1.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </article>
    </div>
  );
}
