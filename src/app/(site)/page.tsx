import type { Metadata } from "next";
import { canonical, jsonLd, WEBSITE } from "@/lib/seo";
import { SITE_DESCRIPTION } from "@/lib/site";
import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import { DidYouKnowCard } from "@/components/home/did-you-know-card";
import { DoorCards } from "@/components/home/door-cards";
import { Hero } from "@/components/home/hero";
import { PathCard } from "@/components/home/path-card";
import { HomeCards } from "@/components/home/continue-card";
import { pathPlain } from "@/lib/path-art";
import { pathAward } from "@/components/path/path-choice-card";
import { pathIndex, visiblePath } from "@/lib/content/paths";
import { SHOW_DRAFTS } from "@/lib/drafts";
import type { BookArtImage } from "@/lib/content/schema";
import { Bookshelf } from "@/components/myrtle/bookshelf";
import { DropCapParagraph } from "@/components/myrtle/drop-cap";
import { FirstVisit } from "@/components/path/first-visit";
import { Portrait } from "@/components/myrtle/portrait";
import { RuledHeading, SprigDivider } from "@/components/myrtle/ornament";
import { shelfGroups } from "@/lib/content/shelf";
import {
  journeyAwards,
  verseViews,
  visibleFacts,
} from "@/lib/content/site-content";
import { JOURNEY } from "@/lib/story";
import { verseLink } from "@/lib/bible/verse-link";
import { passageText } from "@/lib/bible/text-core";
import { quoteExtras } from "@/lib/content/quote-listen";
import { QuoteBlock, type QuoteView } from "@/components/myrtle/quote-block";

/** Myrtle in flower, from Thomé's Flora (1885), on Commons. */
const MYRTLE_PLATE = {
  src: "/art/site/myrtle-thome.webp",
  alt: "A botanical plate of a myrtle branch with glossy paired leaves and white flowers, with the flower parts and fruit drawn alongside.",
  title:
    "Myrtle (Myrtus communis), from Thomé's Flora von Deutschland, Österreich und der Schweiz, 1885",
  credit: "Otto Wilhelm Thomé, 1885. Public domain",
  sourceUrl:
    "https://commons.wikimedia.org/wiki/File:Illustration_Myrtus_communis0.jpg",
} as const;

/** Isaiah 55:13 whole, in the quote block, so it can be heard (Rob). */
function myrtleVerse(): QuoteView {
  const q = {
    ref: "Isaiah 55:13",
    translation: "BSB" as const,
    text: passageText("BSB", "Isa 55:13"),
  };
  return { ...q, ...quoteExtras(q) };
}

/** A verse reference that opens the reader at that verse. */
function VerseLink({ r, children }: { r: string; children: string }) {
  return (
    <Link
      href={verseLink(r)?.href ?? "/bible"}
      className="whitespace-nowrap text-ink link-underline"
    >
      {children}
    </Link>
  );
}

/** The home page's own address; title and description come from the root layout. */
export const metadata: Metadata = {
  title: { absolute: "Myrtle: the Bible read aloud, with maps and sources" },
  ...canonical("/"),
};

export default function Home() {
  // One card at a time: a fact tied to what the reader is in, or a verse.
  // The card fetches its facts and verses (/api/home-cards) after it loads.
  const card = visibleFacts().length > 0 || verseViews().length > 0;
  // the path's award, for the home card's last line
  const path = pathIndex();
  const stepPaintings: Record<string, BookArtImage> = {};
  for (const s of visiblePath()?.sessions ?? []) {
    const pic = s.picture;
    if (pic && (pic.status === "approved" || SHOW_DRAFTS))
      stepPaintings[s.id] = pic;
  }
  const award = path ? pathAward(journeyAwards(), path.id)?.title : undefined;
  return (
    <>
      <script
        {...jsonLd({
          ...WEBSITE,
          description: SITE_DESCRIPTION,
          inLanguage: "en",
        })}
      />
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

        <HomeCards
          path={
            <PathCard
              painting={pathPlain("whole-story")}
              stepPaintings={stepPaintings}
              award={award}
            />
          }
          extra={card ? <DidYouKnowCard /> : undefined}
        />

        <section
          id="about"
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
          {/* Why the name (Rob, 2026-12-09); the story is in GOAL_PROMPT.
              Thomé's plate: its star flowers are the ones in the mark. */}
          <div className="mt-(--space-5) flex items-start gap-(--space-4)">
            <figure className="relative w-20 shrink-0 sm:w-24">
              <Image
                src={MYRTLE_PLATE.src}
                alt={MYRTLE_PLATE.alt}
                width={640}
                height={1072}
                className="h-auto w-full rounded-sm border border-rule"
              />
              <PictureLightbox
                img={MYRTLE_PLATE}
                className="top-1 right-1 size-7 [&>svg]:size-3.5"
              />
            </figure>
            <div>
              <p className="font-ui text-sm leading-relaxed text-ink-muted">
                <span className="font-medium text-ink">Why Myrtle?</span> The
                myrtle is a small evergreen that grows wild in the Bible lands,
                and it turns up at good moments in the story. Queen
                Esther&rsquo;s Hebrew name, Hadassah, means myrtle (
                <VerseLink r="Esth 2:7">Esther 2:7</VerseLink>). Myrtle branches
                were cut to build the shelters for the Festival of Booths (
                <VerseLink r="Neh 8:15">Nehemiah 8:15</VerseLink>). And Isaiah
                uses it in his picture of a world made new (below). A small
                plant that stays green and lasts: a good thing for a site like
                this to be.
              </p>
              <QuoteBlock
                quote={myrtleVerse()}
                className="mt-(--space-4) hidden sm:block"
              />
            </div>
          </div>
          {/* On phones the verse gets the full width, not the column beside the plate. */}
          <QuoteBlock
            quote={myrtleVerse()}
            className="mt-(--space-4) sm:hidden"
          />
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
              <Link href="/report" className="text-ink link-underline">
                please tell us
              </Link>
              .{" "}
              <Link
                href="/how-we-built-this"
                className="text-ink link-underline"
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
            <Link href={JOURNEY.href} className="text-ink link-underline">
              {JOURNEY.label}
            </Link>{" "}
            · {JOURNEY.blurb}
          </p>
        </section>
      </div>
    </>
  );
}
