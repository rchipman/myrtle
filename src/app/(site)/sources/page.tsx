import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { SideSketch } from "@/components/myrtle/side-sketch";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { SourcesBrowser } from "@/components/myrtle/sources-browser";
import { SourcesList } from "@/components/myrtle/sources-list";
import { CERTAINTY } from "@/lib/content/certainty";
import { CERTAINTY_LEVELS, Claim, Source } from "@/lib/content/schema";
import {
  SOURCE_KINDS,
  SOURCE_KIND_LABEL,
  sourceEntries,
} from "@/lib/sources-index";
import allSources from "../../../../content/sources.json";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { SectionHeading } from "@/components/myrtle/section-heading";

export const metadata: Metadata = {
  title: "Our sources",
  description:
    "How Myrtle labels what the Bible says, what historians agree on, what is debated, what comes from tradition, and what is a reconstruction, and every source we cite, with the pages that cite it.",
  // ?in=Genesis only filters the list: one page for search engines.
  alternates: { canonical: "/sources" },
};

const SOURCES = Source.array().parse(allSources);
const bibleSources = SOURCES.filter(
  (s) => s.id === "bsb" || s.id === "kjv-ebible",
);

/** What each level asks of us before a claim can be published. */
const REQUIRES: Record<(typeof CERTAINTY_LEVELS)[number], string> = {
  scripture: "the passage it comes from",
  consensus: "at least one source",
  debated: "at least one source, and at least two positions set side by side",
  tradition: "at least one source naming the tradition",
  speculative: "at least one source, and a note on what is reconstructed",
};

const EXAMPLES: Record<(typeof CERTAINTY_LEVELS)[number], string> = {
  scripture: "Ruth came from Moab and married into a family from Bethlehem.",
  consensus: "Most archaeologists date this layer of the city to…",
  debated: "When the book was written is debated.",
  tradition: "Jewish tradition credits the prophet Samuel with the book.",
  speculative:
    "This route is a reconstruction; the text names only the start and end.",
};

const EXAMPLE_CLAIM = Claim.parse({
  text: "When the book of Ruth was written is debated.",
  certainty: "debated",
  sources: ["wikipedia-book-of-ruth", "talmud-bava-batra-14b"],
  positions: [
    {
      label: "Traditional",
      text: "The Talmud says Samuel wrote it, not long after the events it tells.",
      sources: ["talmud-bava-batra-14b"],
    },
    {
      label: "Persian period",
      text: "Many scholars date it to about 550–330 BC, after the exile.",
      sources: ["wikipedia-book-of-ruth"],
    },
  ],
});
const exampleSources = SOURCES.filter((s) =>
  EXAMPLE_CLAIM.sources.includes(s.id),
);

/**
 * Our sources, one page (Rob, 2026-12-08): how we label and choose them,
 * then every source we cite, searchable, with the pages that cite it.
 */
export default function Page() {
  const { entries, wheres } = sourceEntries();
  return (
    <div className="space-y-14 py-6 pb-16">
      <SideSketch
        src="/art/covers/sketch/wisdom.webp"
        alt="A sketch of scrolls and a lamp on a stone wall above terraced vineyards at sunrise."
      >
        <article className="max-w-3xl space-y-14">
          <header>
            <h1 className="font-reading text-4xl font-medium">Our sources</h1>
            <p className="mt-4 font-reading text-xl text-ink-muted">
              You should always be able to tell what the Bible says, what
              historians broadly agree on, what is still debated, what comes
              from later tradition, and what is a reconstruction, and you should
              be able to check where each piece comes from.
            </p>
            <p className="mt-4 font-ui text-sm text-ink-muted">
              <a href="#all" className="text-ink link-underline">
                Every source we cite
              </a>
              , {entries.length} of them, is listed at the end of this page.
              Pick a book there to see everything behind it.
            </p>
          </header>

          <section aria-labelledby="levels">
            <SectionHeading id="levels" title="Five labels" />
            <p className="mt-3 max-w-prose font-ui text-ink-muted">
              Every factual statement that isn&rsquo;t a quotation carries one
              of these badges. Each has its own icon and border, so you can tell
              them apart without color.
            </p>
            <dl className="mt-6 divide-y divide-rule border-y border-rule">
              {CERTAINTY_LEVELS.map((level) => (
                <div
                  key={level}
                  className="grid grid-cols-1 gap-x-6 gap-y-2 py-5 sm:grid-cols-[11rem_1fr]"
                >
                  <dt>
                    <CertaintyBadge level={level} />
                  </dt>
                  <dd className="space-y-2 font-ui text-sm leading-relaxed">
                    <p>{CERTAINTY[level].description}</p>
                    <p className="font-reading text-base text-ink-muted italic">
                      &ldquo;{EXAMPLES[level]}&rdquo;
                    </p>
                    <p className="text-ink-muted">
                      <span className="font-medium text-ink">We require:</span>{" "}
                      {REQUIRES[level]}.
                    </p>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 max-w-prose font-ui text-sm text-ink-muted">
              &ldquo;Scripture says&rdquo; describes the text. It is not a
              verdict on history, in either direction. On maps the same idea
              shows in the lines: solid for well established, dashed for
              probable or debated, dotted for speculative.
            </p>
          </section>

          <section aria-labelledby="how" className="space-y-4">
            <SectionHeading id="how" title="&ldquo;How do we know?&rdquo;" />
            <p className="max-w-prose font-ui text-ink-muted">
              Each card has an expander that lists the claims behind it and
              where they come from. Here is what one looks like:
            </p>
            <div className={cn(PANEL_RAISED, "space-y-4 p-5")}>
              <ClaimLine claim={EXAMPLE_CLAIM} />
              <SourcesList sources={exampleSources} heading="Sources" />
            </div>
          </section>

          <section
            aria-labelledby="what"
            className="max-w-prose space-y-3 font-ui leading-relaxed"
          >
            <SectionHeading id="what" title="What we cite" />
            <p>
              We prefer primary sources and careful scholarship: museum
              collection pages, excavation reports, academic publishers,
              peer-reviewed articles and university resources. After those come
              major encyclopedias and reputable reference works. We avoid
              unsourced blogs.
            </p>
            <p>
              We read every page we cite and record the date we checked it.
              Links are tested regularly, and broken ones are fixed or replaced.
            </p>
            <p>
              Where religious traditions see something differently, we describe
              each view as its own followers would, and we don&rsquo;t take
              sides.
            </p>
          </section>

          <section aria-labelledby="bible" className="space-y-4">
            <SectionHeading id="bible" title="The Bible text" />
            <p className="max-w-prose font-ui leading-relaxed">
              Quotations come from two translations that anyone may use freely:
              the Berean Standard Bible (the default) and the King James
              Version. Every quotation is checked word for word against the
              published text before it can appear on the site, and it always
              shows its reference.
            </p>
            <SourcesList sources={bibleSources} heading={null} />
          </section>

          <section
            aria-labelledby="wrong"
            className="max-w-prose font-ui leading-relaxed"
          >
            <SectionHeading id="wrong" title="Spotted a mistake?" />
            <p className="mt-3">
              Please{" "}
              <Link href="/report" className="underline underline-offset-4">
                tell us
              </Link>
              . Corrections are welcome, especially with a source.
            </p>
          </section>
        </article>
      </SideSketch>

      <section aria-labelledby="all" className="scroll-mt-24 space-y-4">
        <SectionHeading id="all" title="Every source we cite" />
        <p className="max-w-prose font-ui text-ink-muted">
          From ancient texts to museum pages, with the pages that use each one.
          Pick a book to see what stands behind it.
        </p>
        <SourcesBrowser
          entries={entries}
          wheres={wheres}
          kinds={SOURCE_KINDS.map((type) => ({
            type,
            label: SOURCE_KIND_LABEL[type],
          }))}
        />
      </section>
    </div>
  );
}
