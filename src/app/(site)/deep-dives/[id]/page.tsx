import type { Metadata } from "next";
import { article, breadcrumbs, canonical, describe } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Globe,
  Landmark,
  MapPin,
  Route,
  type LucideIcon,
} from "lucide-react";
import { ChartLocator } from "@/components/myrtle/chart-locator";
import { DiveArtFigure } from "@/components/deep-dive/dive-art";
import { DiveTimelineView } from "@/components/deep-dive/dive-timeline";
import { DiveViews } from "@/components/deep-dive/dive-views";
import {
  DiveFinish,
  DiveProgressLine,
  SectionTick,
} from "@/components/deep-dive/dive-progress";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { Disclosure } from "@/components/myrtle/disclosure";
import { PassageReader } from "@/components/myrtle/passage-reader";
import { Portrait } from "@/components/myrtle/portrait";
import { ProseText } from "@/components/myrtle/prose-text";
import { QuoteStack } from "@/components/myrtle/quote-block";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { OriginalName, SayName } from "@/components/myrtle/say-name";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Quiz } from "@/components/progress/quiz";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { getPortrait } from "@/lib/art";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { quoteExtras } from "@/lib/content/quote-listen";
import { claimSourceIds } from "@/lib/content/read";
import type {
  DeepDiveLens,
  DeepDiveSection,
  Source,
} from "@/lib/content/schema";
import {
  diveQuizId,
  getContent,
  ideaMentions,
  journeyAwards,
  sourcesById,
  thenNowViews,
  visibleBook,
  visibleDive,
  visibleDives,
  visibleIdeas,
  visibleReference,
} from "@/lib/content/site-content";
import { chipParagraphs } from "@/lib/then-now";
import { KICKER } from "@/lib/ui";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visibleDives().map((d) => ({ id: d.id }));
  return params.length > 0 ? params : [{ id: "__none__" }];
}

const KIND_LABEL = {
  person: "Person",
  place: "Place",
  object: "Object",
  theme: "Concept",
} as const;

const LENS: Record<DeepDiveLens, { label: string; icon: LucideIcon }> = {
  biblical: { label: "In the Bible", icon: BookOpen },
  historical: { label: "In history", icon: Landmark },
  geographical: { label: "On the map", icon: MapPin },
  impact: { label: "Its impact", icon: Globe },
};

function find(id: string) {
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

export async function generateMetadata({
  params,
}: PageProps<"/deep-dives/[id]">): Promise<Metadata> {
  const found = find((await params).id);
  return found
    ? {
        title: `${found.subject.name} · Deep dive`,
        description: describe(found.dive.dek),
        ...canonical(`/deep-dives/${found.dive.id}`),
      }
    : {};
}

/** The page depends wholly on the URL; opting out lets `notFound()` return a real 404. */
export const instant = false;

const KICKER_ROW = `flex flex-wrap items-center gap-x-2 gap-y-1 ${KICKER}`;

export default async function Page({ params }: PageProps<"/deep-dives/[id]">) {
  const found = find((await params).id);
  if (!found) notFound();
  const { dive, kind, subject } = found;

  const quiz = diveQuizId(dive.id);
  const award = journeyAwards().find(
    (a) => a.rule.type === "deep-dive-complete" && a.rule.dive === dive.id,
  );
  const sectionRefs = dive.sections.map((s) => ({
    id: s.id,
    title: s.title,
    questions: s.questions.map((q) => q.id),
  }));

  // Chip every section's prose in one pass, so each person, place or term is
  // marked once on the page (at its first appearance), not once per section.
  // The subject itself is not marked: the whole page is about it.
  const { mentions, views: mentionViews } = ideaMentions(dive.tags);
  const subjectKey = `${kind}-${subject.id}`;
  const chipped = chipParagraphs(
    dive.sections.flatMap((s) => s.body),
    visibleReference(),
    mentions.filter((m) => m.key !== subjectKey),
  );
  const views = thenNowViews();
  const starts = dive.sections.map((_, i) =>
    dive.sections.slice(0, i).reduce((n, x) => n + x.body.length, 0),
  );
  const bodies = dive.sections.map((s, n) =>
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

  return (
    <div className="pb-16">
      <script
        {...article({
          headline: `${subject.name} · Deep dive`,
          description: describe(dive.dek),
          path: `/deep-dives/${dive.id}`,
          image: dive.hero?.image,
        })}
      />
      <script
        {...breadcrumbs([
          ["Deep dives", "/deep-dives"],
          [subject.name, `/deep-dives/${dive.id}`],
        ])}
      />
      <Breadcrumb
        items={[
          { label: "Deep dives", href: "/deep-dives" },
          { label: subject.name },
        ]}
      />

      <DiveArtFigure
        art={dive.hero}
        shape="hero"
        preload
        className="mt-6 max-w-5xl"
      />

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
                <span>Deep dive · {KIND_LABEL[kind]}</span>
              </p>
              <h1 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
                {subject.name}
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
              <p className="mt-3 font-sans text-base text-ink-muted">
                {dive.dek}
              </p>
              {award && (
                <DiveProgressLine
                  quiz={quiz}
                  questions={sectionRefs.flatMap((s) => s.questions)}
                  award={award.title}
                />
              )}
            </div>
          </header>

          <nav aria-labelledby="dive-contents" className="mt-8">
            <h2 id="dive-contents" className="type-ui-heading text-ink">
              In this deep dive
            </h2>
            <ol className="mt-3 divide-y divide-rule border-y border-rule">
              {dive.sections.map((s, i) => {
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
        </ReadingSurface>

        {dive.sections.map((s, i) => (
          <DiveSection
            key={s.id}
            diveId={dive.id}
            quiz={quiz}
            section={s}
            number={i + 1}
            body={bodies[i]}
            sources={allSources}
          />
        ))}

        {award && (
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
    </div>
  );
}

function DiveSection({
  diveId,
  quiz,
  section: s,
  number,
  body,
  sources: allSources,
}: {
  diveId: string;
  quiz: string;
  section: DeepDiveSection;
  number: number;
  body: React.ReactNode[];
  sources: Map<string, Source>;
}) {
  const lens = LENS[s.lens];
  const content = getContent();
  const place = s.place
    ? content.entities.find((e) => e.kind === "place" && e.id === s.place)
    : undefined;
  const located =
    place?.kind === "place" && place.location
      ? {
          id: place.id,
          name: place.name,
          lat: place.location.lat,
          lon: place.location.lon,
          confidence: place.location.confidence,
        }
      : undefined;
  const journey = s.journey
    ? content.journeys.find((j) => j.id === s.journey)
    : undefined;
  const ideas = s.ideas.flatMap((key) => {
    const [bookId, ideaId] = key.split("/");
    const book = visibleBook(bookId);
    const idea = book && visibleIdeas(book.id).find((x) => x.id === ideaId);
    return book && idea
      ? [{ href: `/read/${book.id}/${idea.id}`, title: idea.title, book }]
      : [];
  });
  const sources = sourcesById(claimSourceIds(s.claims));
  const headingId = `${s.id}-heading`;

  return (
    <section
      id={s.id}
      aria-labelledby={headingId}
      className="mt-16 scroll-mt-20 border-t border-rule pt-10"
    >
      <ReadingSurface>
        <div className="flex items-center gap-4">
          <span
            aria-hidden
            className="grid size-12 shrink-0 place-items-center rounded-full border border-rule-strong bg-surface"
          >
            <lens.icon className="size-5 text-ink" />
          </span>
          <div className="min-w-0">
            <p className={KICKER_ROW}>
              <span>
                Part {number} · {lens.label}
              </span>
            </p>
            <h2
              id={headingId}
              className="mt-1 font-read text-read-2 leading-read-tight font-medium text-balance"
            >
              {s.title}
            </h2>
          </div>
        </div>

        {s.art && <DiveArtFigure art={s.art} shape="banner" className="mt-6" />}

        <div className="mt-5 max-w-(--read-measure) space-y-4 font-read text-read-1 leading-read">
          {body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {s.timeline && (
          <DiveTimelineView timeline={s.timeline} sources={allSources} />
        )}

        {s.views && s.views.length > 0 && (
          <DiveViews views={s.views} sources={allSources} />
        )}

        {s.quotes.length > 0 && (
          <div className="mt-6 space-y-4">
            {/* Bible passages in a row read as one stack (Rob, 2026-12-09);
                anything else keeps its own block */}
            {quoteRuns(s.quotes).map((run, i) => (
              <QuoteStack
                key={i}
                className="max-w-(--read-measure)"
                quotes={run.map((q) => ({
                  ref: isValidRef(q.ref) ? formatRef(q.ref) : q.ref,
                  translation: q.translation,
                  text: q.text,
                  ...quoteExtras(q),
                }))}
              />
            ))}
          </div>
        )}

        {located && (
          <div className="mt-6">
            <ChartLocator place={located} href={`/atlas?focus=${located.id}`} />
          </div>
        )}

        {(journey || ideas.length > 0) && (
          <ul className="mt-6 space-y-2 font-ui">
            {journey && (
              <li>
                <Link
                  href={`/atlas?journey=${journey.id}`}
                  className="inline-flex items-center gap-2 link-underline"
                >
                  <Route aria-hidden className="size-4" />
                  Follow {journey.title} on the Atlas
                </Link>
              </li>
            )}
            {ideas.map((idea) => (
              <li key={idea.href}>
                <Link
                  href={idea.href}
                  className="inline-flex items-center gap-2 link-underline"
                >
                  <ArrowRight aria-hidden className="size-4" />
                  Read {idea.title}
                </Link>
                <span className="ml-2 text-sm text-ink-muted">
                  {idea.book.title}
                </span>
              </li>
            ))}
          </ul>
        )}

        {s.claims.length > 0 && (
          <Disclosure title="How we know" className="mt-6">
            <ul className="space-y-4">
              {s.claims.map((c, i) => (
                <li key={i}>
                  <ClaimLine claim={c} />
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <SourcesList sources={sources} />
            </div>
          </Disclosure>
        )}
      </ReadingSurface>

      <div className="mt-8">
        <Quiz
          quiz={{
            id: quiz,
            dive: diveId,
            questions: s.questions.map((q) => ({
              id: q.id,
              prompt: q.prompt,
              choices: q.choices,
              answer: q.answer,
              explanation: q.explanation,
              refLabel: isValidRef(q.ref) ? formatRef(q.ref) : q.ref,
            })),
          }}
          title="Check your understanding"
          headingId={`${s.id}-check`}
          headingLevel="h3"
          refPanels={Object.fromEntries(
            s.questions.map((q) => [
              q.id,
              <PassageReader
                key={q.id}
                refs={[q.ref]}
                idPrefix={`${quiz}-${q.id}`}
              />,
            ]),
          )}
        />
      </div>
    </section>
  );
}

/** Quotes split into runs: Bible passages side by side join; others stand alone. */
function quoteRuns<Q extends { ref: string }>(quotes: Q[]): Q[][] {
  const runs: Q[][] = [];
  for (const q of quotes) {
    const last = runs.at(-1);
    if (last && isValidRef(q.ref) && isValidRef(last[0].ref)) last.push(q);
    else runs.push([q]);
  }
  return runs;
}
