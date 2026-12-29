import { questionVoices } from "@/lib/content/question-clips";
import { QuestionVoicesProvider } from "@/components/progress/question-voices";
import { article, breadcrumbs, describe, diveTitle } from "@/lib/seo";
import { contentDates } from "@/lib/content-dates";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { DiveArtFigure } from "@/components/deep-dive/dive-art";
import {
  DiveWeavingPanel,
  WeavingLine,
  SittingFinished,
} from "@/components/deep-dive/dive-weaving";
import {
  DiveFinish,
  DiveProgressLine,
  SectionTick,
} from "@/components/deep-dive/dive-progress";
import { Portrait } from "@/components/myrtle/portrait";
import { ProseText } from "@/components/myrtle/prose-text";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { OriginalName, SayName } from "@/components/myrtle/say-name";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { getPortrait } from "@/lib/art";
import { formatRef } from "@/lib/bible/reference";
import { quoteExtras } from "@/lib/content/quote-listen";
import type { Source } from "@/lib/content/schema";
import { diveWeaving } from "@/lib/content/dive-weaving";
import {
  diveQuizId,
  getContent,
  ideaMentions,
  journeyAwards,
  thenNowViews,
  visibleDive,
  visibleReference,
} from "@/lib/content/site-content";
import { chipParagraphs } from "@/lib/then-now";
import { MarginNotes } from "@/components/deep-dive/margin-notes";
import { DiveNarrator } from "@/components/deep-dive/dive-narrator";
import { diveScript } from "@/lib/content/dive-narration";
import {
  DiveSection,
  KICKER_ROW,
  LENS,
} from "@/components/deep-dive/dive-section";

const KIND_LABEL = {
  person: "Person",
  place: "Place",
  object: "Object",
  theme: "Concept",
} as const;

export function findDive(id: string) {
  const dive = visibleDive(id);
  if (!dive) return undefined;
  const [kind, entityId] = dive.entity.split(":") as [
    keyof typeof KIND_LABEL,
    string,
  ];
  const subject = getContent().entities.find(
    (e) => e.kind === kind && e.id === entityId,
  );
  return subject ? { dive, kind, subject } : undefined;
}

/**
 * A deep dive's page. A dive with sittings shows an overview at its own
 * address and one sitting per page; one without is a single page of sections.
 */
export function DivePage({
  found,
  sittingId,
}: {
  found: NonNullable<ReturnType<typeof findDive>>;
  sittingId?: string;
}) {
  const { dive, kind, subject } = found;
  const sittings = dive.sittings;
  const sittingIx = sittings?.findIndex((x) => x.id === sittingId) ?? -1;
  if (sittingId && sittingIx < 0) notFound();
  const sitting = sittings && sittingIx >= 0 ? sittings[sittingIx] : undefined;
  // the sitting read aloud, once every clip of it is voiced (dive-narration-player)
  const narration = sitting ? diveScript(dive.id, sitting.id) : undefined;
  const overview = !!sittings && !sitting;
  const shown = sitting
    ? dive.sections.filter((x) => sitting.sections.includes(x.id))
    : overview
      ? []
      : dive.sections;
  const base = `/deep-dives/${dive.id}`;

  const quiz = diveQuizId(dive.id);
  // its questions read aloud with it
  const voices =
    narration &&
    questionVoices(
      shown.flatMap((s) => s.questions.map((q) => ({ quiz, id: q.id }))),
      shown.map((s) => s.questions.length),
    );
  const award = journeyAwards().find(
    (a) => a.rule.type === "deep-dive-complete" && a.rule.dive === dive.id,
  );
  // a dive in sittings earns a weaving, one band per sitting finished;
  // one without keeps the finish panel at its foot
  const weaving = diveWeaving(dive);
  const lastSitting = !!sittings && sittingIx === sittings.length - 1;
  const sectionRefs = dive.sections.map((s) => {
    // a section on another sitting's page is linked there, not as an anchor
    const home = sittings?.find((x) => x.sections.includes(s.id));
    return {
      id: s.id,
      title: s.title,
      questions: s.questions.map((q) => q.id),
      href:
        home && home.id !== sitting?.id
          ? `${base}/${home.id}#${s.id}`
          : `#${s.id}`,
    };
  });

  // Chip every section's prose in one pass, so each person, place or term is
  // marked once on the page (at its first appearance), not once per section.
  // The subject itself is not marked: the whole page is about it.
  const { mentions, views: mentionViews } = ideaMentions(dive.tags);
  const subjectKey = `${kind}-${subject.id}`;
  const chipped = chipParagraphs(
    shown.flatMap((s) => s.body),
    visibleReference(),
    mentions.filter((m) => m.key !== subjectKey),
  );
  const views = thenNowViews();
  const starts = shown.map((_, i) =>
    shown.slice(0, i).reduce((n, x) => n + x.body.length, 0),
  );
  const bodies = shown.map((s, n) =>
    s.body.map((_, i) => (
      <ProseText
        key={i}
        segments={chipped[starts[n] + i]}
        views={views}
        mentions={mentionViews}
        idPrefix={`${dive.id}-${s.id}`}
      />
    )),
  );

  const portrait = getPortrait(subject.portrait) ? subject.portrait : undefined;
  const allSources = new Map<string, Source>(
    getContent().sources.map((x) => [x.id, x]),
  );

  const dates = contentDates([`content/deep-dives/${dive.id}.json`]);

  return (
    <div className="pb-16">
      <script
        {...article({
          headline: sitting
            ? `${sitting.title} · ${subject.name} in the Bible`
            : diveTitle(subject.name),
          description: describe(dive.dek),
          path: sitting ? `${base}/${sitting.id}` : base,
          image: (sitting ?? dive).hero?.image,
          // a sitting may be newer than its dive's file, whose first commit
          // is all we know, so a sitting gives its last change only
          dates: sitting ? { modified: dates.modified } : dates,
        })}
      />
      <script
        {...breadcrumbs([
          ["Deep dives", "/deep-dives"],
          [subject.name, base],
          ...(sitting
            ? [[sitting.title, `${base}/${sitting.id}`] as [string, string]]
            : []),
        ])}
      />
      <Breadcrumb
        items={[
          { label: "Deep dives", href: "/deep-dives" },
          sitting
            ? { label: subject.name, href: base }
            : { label: subject.name },
          ...(sitting ? [{ label: sitting.title }] : []),
        ]}
      />

      <DiveArtFigure
        art={(sitting ?? dive).hero}
        shape="hero"
        preload
        className="mt-6 max-w-5xl"
      />

      <div
        className={
          weaving && overview
            ? "grid gap-(--space-7) lg:grid-cols-[minmax(0,48rem)_minmax(0,1fr)]"
            : undefined
        }
      >
        <article className="max-w-3xl">
          <ReadingSurface>
            <header
              className={
                portrait
                  ? "flex flex-col items-start gap-x-6 gap-y-3 sm:flex-row"
                  : "mt-8"
              }
            >
              {portrait && (
                <span className="relative z-10 -mt-14 ml-2 grid aspect-square shrink-0 place-items-center rounded-full bg-page p-1.5 shadow-md sm:-mt-16 md:ml-6">
                  <Portrait id={portrait} size={112} preload />
                </span>
              )}
              <div className="mt-4 w-full min-w-0 flex-1 sm:mt-6">
                <p className={KICKER_ROW}>
                  <span>
                    Deep dive · {KIND_LABEL[kind]}
                    {sitting &&
                      ` · Sitting ${sittingIx + 1} of ${sittings!.length} · ${sitting.minutes} minutes`}
                  </span>
                </p>
                <h1
                  data-said={sitting ? `dive:${sitting.id}/opening` : undefined}
                  className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance"
                >
                  {sitting ? sitting.title : subject.name}
                </h1>
                {(subject.say || subject.original) && (
                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                    {subject.say && (
                      <SayName name={subject.name} say={subject.say} />
                    )}
                    {subject.original && (
                      <OriginalName original={subject.original} />
                    )}
                  </p>
                )}
                <p
                  data-said={sitting ? `dive:${sitting.id}/opening` : undefined}
                  className="mt-3 font-sans text-base text-ink-muted"
                >
                  {sitting ? sitting.question : dive.dek}
                </p>
                {overview && dive.question && (
                  <p className="mt-3 font-read text-read-1 leading-read italic">
                    {dive.question}
                  </p>
                )}
                {weaving ? (
                  <WeavingLine view={weaving} />
                ) : (
                  award && (
                    <DiveProgressLine
                      quiz={quiz}
                      questions={sectionRefs.flatMap((s) => s.questions)}
                      award={award.title}
                    />
                  )
                )}
              </div>
            </header>

            {overview && (
              <nav aria-labelledby="dive-sittings" className="mt-8">
                <h2 id="dive-sittings" className="type-ui-heading text-ink">
                  {sittings!.length} sittings
                </h2>
                <ol className="mt-3 space-y-4">
                  {sittings!.map((si, i) => {
                    const qs = si.sections.flatMap(
                      (id) =>
                        sectionRefs.find((r) => r.id === id)?.questions ?? [],
                    );
                    return (
                      <li key={si.id}>
                        <Link
                          href={`${base}/${si.id}`}
                          className="group grid gap-4 rounded-lg border border-rule bg-surface p-3 hover:shadow-lift sm:grid-cols-[14rem_1fr]"
                        >
                          <DiveArtFigure
                            art={si.hero}
                            shape="card"
                            className="[&_figcaption]:hidden"
                          />
                          <span className="block font-ui">
                            <span className="block text-xs text-ink-muted">
                              Sitting {i + 1} · {si.minutes} minutes
                              {weaving && (
                                <SittingFinished
                                  view={weaving}
                                  sitting={si.id}
                                />
                              )}
                            </span>
                            <span className="mt-1 flex items-center gap-2 font-read text-xl leading-tight font-medium">
                              {si.title}
                              {!weaving && (
                                <SectionTick quiz={quiz} questions={qs} />
                              )}
                            </span>
                            <span className="mt-1 block text-sm text-ink-muted">
                              {si.bridge}
                            </span>
                            {/* a clickable card ends with Open → (RULES) */}
                            <span className="mt-3 block type-ui-label">
                              Open{" "}
                              <span
                                aria-hidden
                                className="inline-block transition-transform motion-safe:group-hover:translate-x-1"
                              >
                                →
                              </span>
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            )}

            {!overview && (
              <nav aria-labelledby="dive-contents" className="mt-8">
                <h2 id="dive-contents" className="type-ui-heading text-ink">
                  {sitting ? "In this sitting" : "In this deep dive"}
                </h2>
                <ol className="mt-3 divide-y divide-rule border-y border-rule">
                  {shown.map((s) => {
                    const i = dive.sections.indexOf(s);
                    const lens = LENS[s.lens];
                    return (
                      <li key={s.id}>
                        <a
                          href={`#${s.id}`}
                          className="flex items-center gap-3 py-2.5 font-ui hover:bg-surface"
                        >
                          <span className="w-5 text-right text-sm text-ink-muted tabular-nums">
                            {i + 1}
                          </span>
                          <lens.icon
                            aria-hidden
                            className="size-4 shrink-0 text-ink-muted"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-base leading-snug">
                              {s.title}
                            </span>
                            <span className="block text-xs text-ink-muted">
                              {lens.label}
                            </span>
                          </span>
                          <SectionTick
                            quiz={quiz}
                            questions={sectionRefs[i].questions}
                          />
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            )}
          </ReadingSurface>

          <QuestionVoicesProvider voices={voices}>
            {shown.map((s, n) => (
              <DiveSection
                key={s.id}
                diveId={dive.id}
                quiz={quiz}
                section={s}
                number={dive.sections.indexOf(s) + 1}
                body={bodies[n]}
                sources={allSources}
              />
            ))}
          </QuestionVoicesProvider>

          {sitting && (
            <nav
              aria-label="Sittings"
              className="mt-14 border-t border-rule pt-6 font-ui"
            >
              <p
                data-said={`dive:${sitting.id}/bridge`}
                className="text-sm text-ink-muted"
              >
                {sitting.bridge}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                {sittingIx > 0 ? (
                  <Link
                    href={`${base}/${sittings![sittingIx - 1].id}`}
                    className="link-underline"
                  >
                    Back: {sittings![sittingIx - 1].title}
                  </Link>
                ) : (
                  <Link href={base} className="link-underline">
                    All sittings
                  </Link>
                )}
                {sittingIx < sittings!.length - 1 && (
                  <Link
                    href={`${base}/${sittings![sittingIx + 1].id}`}
                    className="inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-page"
                  >
                    Next: {sittings![sittingIx + 1].title}
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                )}
              </div>
            </nav>
          )}

          {weaving && sitting && (
            <DiveWeavingPanel
              view={weaving}
              sections={sectionRefs}
              onceFinished={!lastSitting}
              className="mt-16"
            />
          )}

          {!weaving && award && (!sittings || overview || lastSitting) && (
            <div className="mt-16">
              <DiveFinish
                quiz={quiz}
                sections={sectionRefs}
                award={{
                  title: award.title,
                  summary: award.summary,
                  meaning: award.meaning,
                  ...(award.quote
                    ? {
                        quote: {
                          ref: formatRef(award.quote.ref),
                          translation: award.quote.translation,
                          text: award.quote.text,
                          ...quoteExtras(award.quote),
                        },
                      }
                    : {}),
                }}
              />
            </div>
          )}
        </article>
        <MarginNotes />
        {narration && (
          <DiveNarrator
            parts={narration}
            label={`${sitting!.title} · ${subject.name}`}
          />
        )}
        {weaving && overview && (
          <DiveWeavingPanel
            sections={sectionRefs}
            view={weaving}
            className="lg:sticky lg:top-8 lg:mt-10 lg:mr-0 lg:self-start"
          />
        )}
      </div>
    </div>
  );
}
