import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Flower } from "@/components/myrtle/brand";
import { CardBack } from "@/components/myrtle/card-back";
import { eraFrame, eraMarkLabel } from "@/components/myrtle/era-marks";
import { pathAward } from "@/components/path/path-choice-card";
import { cardBack } from "@/lib/content/card-back";
import { pathIndex } from "@/lib/content/paths";
import { cardFaces, journeyAwards } from "@/lib/content/site-content";
import type { EraId } from "@/lib/story";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

/**
 * Mock (Rob, 2026-12-10): card backs with an era mark in the diamond, and the
 * home path card with the current step's cards laid out (face down and faded
 * until earned) and the path's award, faded, beneath. Dev only.
 */
const ERA_BOOKS = [
  "genesis",
  "job",
  "deuteronomy",
  "joshua",
  "1-chronicles",
  "2-chronicles",
  "daniel",
  "esther",
  "john",
  "1-corinthians",
  "1-thessalonians",
  "song-of-songs",
];

const DEEP = {
  "--flower-line": "#3a2a14",
  "--flower-heart": "#3a2a14",
} as CSSProperties;

function FadedSeal() {
  return (
    <span
      aria-hidden
      className="grid size-11 shrink-0 place-items-center rounded-full border border-dashed border-rule-strong opacity-60 grayscale"
    >
      <svg viewBox="-26 -26 52 52" className="size-6" style={DEEP}>
        <Flower detail={false} />
      </svg>
    </span>
  );
}

export default function PathCardMock() {
  if (process.env.NODE_ENV === "production") notFound();
  const path = pathIndex();
  const step = 4;
  const session = path?.sessions[step - 1];
  const faces = new Map(cardFaces().map((f) => [f.idea, f]));
  const cards = (session?.cards ?? []).flatMap((c) => {
    const f = faces.get(c.idea);
    return f ? [f] : [];
  });
  const award = path && pathAward(journeyAwards(), path.id);
  const total = path?.sessions.length ?? 0;

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="type-headline-m">Card backs by era, and the path card</h1>
      <p className="mt-2 max-w-2xl font-reading text-lg text-ink-muted">
        Each era gets its own line mark and its own frame line. Two glass
        treatments to compare. The flower stays the site&rsquo;s mark everywhere
        else.
      </p>

      {([undefined] as const).map((g) => (
        <section key="auto" className="mt-10">
          <h2 className="type-ui-overline text-ink-muted">
            Glass picked from each painting{g}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
            {ERA_BOOKS.map((b) => {
              const back = cardBack(b);
              return (
                <figure key={b} className="flex flex-col items-center gap-2">
                  <CardBack back={back} width={180} glass={g} />
                  <figcaption className="text-center type-ui-caption text-ink-muted">
                    {eraMarkLabel(back.era as EraId)} ·{" "}
                    {eraFrame(back.era as EraId)} · {back.glass}
                  </figcaption>
                </figure>
              );
            })}
          </div>
          <h2 className="mt-8 type-ui-overline text-ink-muted">
            Longest name at the smallest size that shows it (140px)
          </h2>
          <div className="mt-4 flex gap-6">
            <CardBack back={cardBack("1-thessalonians")} width={140} />
            <CardBack back={cardBack("2-thessalonians")} width={140} />
          </div>
        </section>
      ))}

      <h2 className="mt-16 type-headline-s">Home path card</h2>
      <p className="mt-1 type-ui-caption text-ink-muted">
        Left: today. Right: step {step}&rsquo;s cards, the first one already
        earned, the rest face down and faded; the award faded below.
      </p>
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className={cn(CARD, "flex flex-col")}>
          <p className="type-ui-overline text-ink-muted">The path · Continue</p>
          <h3 className="mt-1 type-headline-s">Continue: Step {step}</h3>
          <p className="mt-1 type-ui-caption text-ink-muted">
            Step {step} of {total} · {session?.title} · 18% of the path
          </p>
          <div className="mt-auto pt-6 type-ui-caption">[Continue →]</div>
        </section>

        <section className={cn(CARD, "flex flex-col")}>
          <p className="type-ui-overline text-ink-muted">The path · Continue</p>
          <h3 className="mt-1 type-headline-s">Continue: Step {step}</h3>
          <p className="mt-1 type-ui-caption text-ink-muted">
            Step {step} of {total} · {session?.title} · 18% of the path
          </p>
          <p className="mt-5 type-ui-overline text-ink-muted">
            Cards on this step · 1 of {cards.length}
          </p>
          <ul className="mt-2 flex gap-4 overflow-x-auto pb-1">
            {cards.map((f, i) => (
              <li key={f.idea} className="shrink-0" data-tip={f.title}>
                {i === 0 ? (
                  <span className="relative flex aspect-[5/7] w-28 flex-col overflow-hidden rounded-md border border-gilt/70 bg-surface-raised p-1.5 shadow-raised">
                    {f.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={f.image.src}
                        alt=""
                        className="aspect-square w-full rounded-sm object-cover"
                      />
                    )}
                    <span className="mt-1 line-clamp-2 font-reading text-[0.7rem] leading-tight">
                      {f.title}
                    </span>
                  </span>
                ) : (
                  <CardBack back={cardBack(f.book)} width={112} faded />
                )}
              </li>
            ))}
          </ul>
          {
            <div className="mt-5 flex items-center gap-3 border-t border-rule pt-4">
              <FadedSeal />
              <p className="type-ui-caption text-ink-muted">
                Walk all {total} steps to earn{" "}
                <span className="text-ink">
                  {award?.title ?? "the Whole Story seal"}
                </span>
              </p>
            </div>
          }
          <div className="mt-auto pt-6 type-ui-caption">[Continue →]</div>
        </section>
      </div>
    </main>
  );
}
