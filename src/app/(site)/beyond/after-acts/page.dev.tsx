import type { Metadata } from "next";
import Image from "@/components/myrtle/media-image";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import {
  OutsidePicture,
  PictureCredit,
} from "@/components/myrtle/outside-picture";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import { QuoteBlock } from "@/components/myrtle/quote-block";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { HARBOUR, QUESTIONS } from "@/lib/beyond/museum";
import { passageText } from "@/lib/bible/text-core";
import { quoteExtras } from "@/lib/content/quote-listen";
import { CONTAINER } from "@/lib/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "What happens after Acts?",
  robots: { index: false },
};

/** A verse in the quote block, so it can be heard. */
function verse(ref: string) {
  const q = {
    ref,
    translation: "BSB" as const,
    text: passageText("BSB", ref),
  };
  return { ...q, ...quoteExtras(q) };
}

/**
 * The first room's opening (beyond-room-sample): the world just after Acts in
 * one large picture, then a line from Paul in Rome to the letter of 313, each
 * stop a question somebody asked. Hidden from readers (page.dev.tsx) until
 * Rob has answered on it. The exhibit comes from chapter one, once its voice
 * is settled.
 */
export default function Page() {
  return (
    <div className="pb-16">
      <header>
        <div className="relative left-1/2 -mt-(--space-6) h-[24rem] w-screen -translate-x-1/2 sm:h-[34rem] lg:-mt-(--space-7)">
          <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_0%,black_70%,transparent_100%)]">
            <Image
              src={HARBOUR.src}
              alt={HARBOUR.alt}
              fill
              sizes="100vw"
              preload
              fetchPriority="high"
              className="object-cover"
            />
          </div>
          <PictureLightbox img={HARBOUR} />
          <div className={cn(CONTAINER, "relative pt-(--space-3)")}>
            <div className="inline-block rounded-full bg-surface-raised/80 px-3 py-1 backdrop-blur-sm">
              <Breadcrumb
                items={[
                  { label: "Beyond", href: "/beyond/rooms" },
                  { label: "What happens after Acts?" },
                ]}
              />
            </div>
          </div>
        </div>
        <p className="type-ui-caption text-ink-muted">
          <PictureCredit img={HARBOUR} />
        </p>
        <h1 className="mt-(--space-4) font-reading text-4xl font-medium text-balance">
          What happens after Acts?
        </h1>
        <p className="mt-(--space-4) max-w-2xl font-reading text-xl text-ink-muted">
          Around the year 60, Paul landed at a harbor like this one, a prisoner
          on his way to Rome. The book of Acts leaves him there, still waiting.
          About 250 years later, two emperors gave Christians the freedom to
          worship.
        </p>
      </header>

      <section aria-labelledby="line" className="mt-(--space-8)">
        <SectionHeading id="line" title="Twelve questions, from 60 to 313" />
        <ol className="mt-(--space-5)">
          {QUESTIONS.map((q, i) => (
            <li
              key={q.asks}
              className={cn(
                "relative grid gap-(--space-4) pl-6 sm:gap-(--space-6) sm:pl-10",
                q.picture ? "sm:grid-cols-2" : "max-w-3xl",
                i < QUESTIONS.length - 1 && "pb-(--space-7)",
              )}
            >
              {/* the line of years, and this question's dot on it, level
                  with the year beside it */}
              <span
                aria-hidden
                className={cn(
                  "absolute left-1 w-px bg-rule-strong",
                  i === 0 ? "top-2.5" : "top-0",
                  i === QUESTIONS.length - 1 ? "h-2.5" : "bottom-0",
                )}
              />
              <span
                aria-hidden
                className="absolute top-[0.3125rem] left-0 size-2.5 rounded-full bg-ink-muted"
              />
              <div>
                <p className="font-ui text-sm text-ink-muted tabular-nums">
                  {q.years} · {q.place}
                </p>
                <h3 className="mt-1 font-reading text-2xl leading-snug font-medium text-balance">
                  {q.asks}
                </h3>
                {q.hard && (
                  <p className="mt-(--space-2) font-ui text-sm text-ink-muted">
                    {q.hard}
                  </p>
                )}
                <p className="mt-(--space-3) font-reading text-lg">
                  {q.happened}
                </p>
                <p className="mt-(--space-3) flex flex-wrap items-center gap-2 font-ui text-sm text-ink-muted">
                  <CertaintyBadge level={q.certainty} />
                  {q.sources.map((s) => (
                    <a key={s.url} href={s.url} className="link-underline">
                      {s.title}
                    </a>
                  ))}
                </p>
                {q.verse && (
                  <div className="mt-(--space-5)">
                    <p className="mb-(--space-4) font-ui text-sm text-ink-muted">
                      {q.verse.tie}
                    </p>
                    <QuoteBlock quote={verse(q.verse.ref)} />
                  </div>
                )}
              </div>
              {q.picture && (
                <OutsidePicture
                  img={q.picture}
                  sizes="(min-width: 640px) 45vw, 100vw"
                />
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
