import { ButtonLink } from "@/components/myrtle/button";
import { OpeningScenes } from "@/components/myrtle/opening-scenes";
import { ChartFlourish } from "./chart-flourish";
import { openingScenes, SCENE_SIZE, sceneSrc } from "@/lib/scenes";

/**
 * The home hero (design system, Home pattern 1): the tagline, one lead line and
 * the two choices in the 5/12 text column; the rotating scene in the 7/12 image
 * column, bleeding toward the edge. The header already carries the wordmark.
 * Stacks on small screens, text first.
 */
export function Hero({ as: Heading = "h1" }: { as?: "h1" | "h2" }) {
  return (
    <section className="grid items-center gap-x-(--space-6) gap-y-(--space-6) lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Heading className="type-headline-l text-balance lg:type-headline-xl">
          The whole story of the Bible, in plain words.
        </Heading>
        <p className="mt-(--space-4) max-w-[32ch] type-lead text-ink-muted">
          From Creation through the early church and beyond. Every claim shows
          its sources and how sure we can be.
        </p>
        <div className="mt-(--space-6) flex flex-wrap gap-(--space-3)">
          <ButtonLink href="#path">Guide me</ButtonLink>
          <ButtonLink href="/read" variant="secondary">
            Let me explore
          </ButtonLink>
        </div>
      </div>
      {/* The chart sits behind the image's outer (top-right) edge, wide screens
          only, so it never reaches the headline, buttons or cards. */}
      <div className="relative isolate -mx-3 sm:mx-0 lg:col-span-7 lg:-mr-10">
        <ChartFlourish className="pointer-events-none absolute -top-11 -right-32 -z-10 hidden w-[28.8rem] lg:block" />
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
    </section>
  );
}
