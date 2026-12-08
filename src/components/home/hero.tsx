import { ArrowRight, BookOpen, Compass } from "lucide-react";
import { Sprig } from "@/components/myrtle/ornament";
import { ButtonLink } from "@/components/myrtle/button";
import { bookArt } from "@/lib/book-art";
import { OpeningScenes } from "@/components/myrtle/opening-scenes";
import { ChartFlourish } from "./chart-flourish";
import { HeroPaintings, type HeroPainting } from "./hero-paintings";
import { openingScenes, SCENE_SIZE, sceneSrc } from "@/lib/scenes";

/**
 * The home hero (design system, Home pattern 1): the tagline, one lead line and
 * the two choices in the 5/12 text column; the rotating scene in the 7/12 image
 * column, bleeding toward the edge. The header already carries the wordmark.
 * Stacks on small screens, text first.
 */
export function Hero({ as: Heading = "h1" }: { as?: "h1" | "h2" }) {
  return (
    <section className="hero-painted relative isolate grid items-center gap-x-(--space-6) gap-y-(--space-6) lg:grid-cols-12">
      {/* AI art set to sketches or off: the books' paintings behind it all,
          the whole width of the screen, from under the header to the cards */}
      <div
        data-ai-art-alt
        className="absolute -top-(--space-6) -bottom-(--space-6) left-1/2 -z-10 w-screen -translate-x-1/2 lg:-top-(--space-7)"
      >
        <HeroPaintings paintings={PAINTINGS} className="h-full" />
        {/* the band's foot: a rule with the sprig on it, as between sections */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 flex translate-y-1/2 items-center"
        >
          <span className="h-px flex-1 bg-rule-strong" />
          <span className="rounded-full bg-page px-(--space-3)">
            <Sprig />
          </span>
          <span className="h-px flex-1 bg-rule-strong" />
        </div>
      </div>
      <div className="relative lg:col-span-5">
        {/* a soft pool of paper under the words, so they read over any painting */}
        <div
          data-ai-art-alt
          aria-hidden
          className="absolute -inset-x-10 -inset-y-8 -z-10 rounded-[3rem] bg-page/80 blur-2xl"
        />
        <Heading className="type-headline-l text-balance lg:type-headline-xl">
          Step into the world of the Bible.
        </Heading>
        <p className="mt-(--space-4) max-w-[36ch] type-lead text-ink-muted">
          The Bible itself, read aloud and set in its world: the people, places,
          maps, art and history around every chapter. Every claim shows its
          sources and how sure we can be.
        </p>
        <div className="mt-(--space-6) flex flex-wrap gap-(--space-3)">
          {/* the welcome's two ways in, in the same words (Rob, 2026-12-08) */}
          <ButtonLink
            href="#path"
            className="group min-h-13 gap-2.5 px-7 text-base shadow-[0_6px_18px_-6px_rgb(0_0_0/0.45)] transition-[background-color,box-shadow,translate] hover:-translate-y-px hover:shadow-[0_10px_24px_-8px_rgb(0_0_0/0.5)]"
          >
            <BookOpen aria-hidden className="size-5" />
            Start The Whole Story
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </ButtonLink>
          <ButtonLink
            href="/read"
            variant="secondary"
            className="min-h-13 gap-2.5 border-ink/40 bg-page/85 px-7 text-base backdrop-blur-sm hover:bg-page"
          >
            <Compass aria-hidden className="size-5" />
            Look around
          </ButtonLink>
        </div>
      </div>
      {/* The chart sits behind the image's outer (top-right) edge, wide screens
          only, so it never reaches the headline, buttons or cards. */}
      <div className="relative isolate -mx-3 sm:mx-0 lg:col-span-7 lg:-mr-10">
        <div data-ai-art-main>
          <ChartFlourish className="pointer-events-none absolute -top-11 -right-32 -z-10 hidden w-[28.8rem] lg:block" />
        </div>
        <div data-ai-art-main>
          <OpeningScenes
            sizes="(min-width: 64rem) 46rem, 100vw"
            slides={openingScenes().map((s) => ({
              id: s.id,
              src: sceneSrc(s.id),
              alt: s.alt,
              title: s.title,
              ...SCENE_SIZE,
            }))}
          />
        </div>
      </div>
    </section>
  );
}

/** Wide paintings from the books' covers, in story order; a few with figures
 * only small, so the headline's side of the screen stays quiet. None tagged
 * with nudity, so no swap is needed. */
const PAINTING_BOOKS = [
  "genesis",
  "exodus",
  "deuteronomy",
  "joshua",
  "ruth",
  "2-kings",
  "jeremiah",
  "jonah",
  "matthew",
  "john",
];

const PAINTINGS: HeroPainting[] = PAINTING_BOOKS.flatMap((b) => {
  const img = bookArt(b, "hero")?.image;
  if (!img || img.nudity || !img.src.startsWith("/art/books/")) return [];
  return [
    {
      src: img.src,
      alt: img.alt,
      title: img.title,
      credit: img.credit,
      focus: (img.focus ?? [0.5, 0.5]) as [number, number],
    },
  ];
});
