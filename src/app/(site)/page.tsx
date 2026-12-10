import Link from "next/link";
import { DidYouKnowCard } from "@/components/home/did-you-know-card";
import { DoorCards } from "@/components/home/door-cards";
import { Hero } from "@/components/home/hero";
import { PathCard } from "@/components/home/path-card";
import { pathPlain } from "@/lib/path-art";
import { Bookshelf } from "@/components/myrtle/bookshelf";
import { DropCapParagraph } from "@/components/myrtle/drop-cap";
import { FirstVisit } from "@/components/path/first-visit";
import { Portrait } from "@/components/myrtle/portrait";
import { RuledHeading, SprigDivider } from "@/components/myrtle/ornament";
import { shelfGroups } from "@/lib/content/shelf";
import { factView, verseViews, visibleFacts } from "@/lib/content/site-content";
import { JOURNEY } from "@/lib/story";
import { cn } from "@/lib/cn";
import { verseHref } from "@/lib/bible/bible-href";

/** A verse reference that opens the reader at that verse. */
function VerseLink({ r, children }: { r: string; children: string }) {
  return (
    <Link
      href={verseHref(r)?.href ?? "/bible"}
      className="whitespace-nowrap text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
    >
      {children}
    </Link>
  );
}

export default function Home() {
  // One card at a time: a fact tied to what the reader is in, or a verse.
  const facts = visibleFacts().map(factView);
  const verses = verseViews();
  const card = facts.length > 0 || verses.length > 0;
  return (
    <>
      {/* fixed in the corner, so it sits outside the stacked spacing */}
      <FirstVisit
        art={{
          // a tent under the stars: the start of a long journey
          welcome: (
            <Portrait
              id="placeholder-theme-promise"
              size={56}
              variant="medallion"
              alt=""
              ring={false}
            />
          ),
          // sandals and a staff on the road: walking it step by step
          story: (
            <Portrait
              id="placeholder-theme-discipleship"
              size={44}
              variant="medallion"
              alt=""
            />
          ),
          // a ship setting out: going wherever you like
          look: (
            <Portrait
              id="placeholder-theme-nations"
              size={44}
              variant="medallion"
              alt=""
            />
          ),
        }}
      />
      <div className="space-y-(--space-7) lg:space-y-(--space-8)">
        <Hero />

        <div className={cn("grid gap-(--space-5)", card && "lg:grid-cols-2")}>
          <PathCard painting={pathPlain("whole-story")} />
          {card && <DidYouKnowCard facts={facts} verses={verses} />}
        </div>

        <section
          aria-label="About Myrtle"
          className="mx-auto max-w-measure-reading"
        >
          <SprigDivider className="mb-(--space-6)" />
          <div className="prose-myrtle">
            <DropCapParagraph>
              Myrtle walks through the Bible book by book: who the people were,
              where things happened, what the big ideas are, and how we know
              what we know. Everything is labelled: what scripture says, what
              historians agree on, what is still debated, and what comes from
              tradition.
            </DropCapParagraph>
          </div>
          {/* Why the name (Rob, 2026-12-09); the story is in GOAL_PROMPT. */}
          <p className="mt-(--space-5) font-ui text-sm leading-relaxed text-ink-muted">
            <span className="font-medium text-ink">Why Myrtle?</span> The myrtle
            is a small evergreen that grows wild in the Bible lands, and it
            turns up at good moments in the story. Queen Esther&rsquo;s Hebrew
            name, Hadassah, means myrtle (
            <VerseLink r="Esth 2:7">Esther 2:7</VerseLink>). Myrtle branches
            were cut to build the shelters for the Festival of Booths (
            <VerseLink r="Neh 8:15">Nehemiah 8:15</VerseLink>). And
            Isaiah&rsquo;s picture of a world made new says &ldquo;instead of
            the brier, the myrtle will spring up&rdquo; (
            <VerseLink r="Isa 55:13">Isaiah 55:13</VerseLink>). A small plant
            that stays green and lasts: a good thing for a site like this to be,
            and a fitting tree for Tiny Forest Labs.
          </p>
          {/* We launch with drafts showing (lib/drafts.ts): say so up front. */}
          <aside
            aria-label="A note on how Myrtle is made"
            className="mt-(--space-5) border-l-2 border-rule-strong pl-(--space-4) font-ui text-sm leading-relaxed text-ink-muted"
          >
            <p>
              <span className="font-medium text-ink">An experiment.</span>{" "}
              Myrtle&rsquo;s writing was drafted with AI models. Every claim
              names its sources, but no Bible scholar has reviewed it yet, so if
              something is wrong or unclear,{" "}
              <Link
                href="/report"
                className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
              >
                please tell us
              </Link>
              .{" "}
              <Link
                href="/about/how-we-built-this"
                className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
              >
                How we built this site
              </Link>
            </p>
          </aside>
        </section>

        {/* The books it walks through, right under the line that says so (Rob). */}
        <section
          id="shelf" // the welcome's Look around scrolls here
          aria-label="The books of the Bible"
          className="scroll-mt-(--space-6)"
        >
          <Bookshelf groups={shelfGroups()} />
        </section>

        <section aria-labelledby="doors" className="space-y-(--space-5)">
          <RuledHeading id="doors">Four ways in</RuledHeading>
          <DoorCards />
          <p className="type-ui-caption text-ink-muted">
            <Link
              href={JOURNEY.href}
              className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
            >
              {JOURNEY.label}
            </Link>{" "}
            · {JOURNEY.blurb}
          </p>
        </section>
      </div>
    </>
  );
}
