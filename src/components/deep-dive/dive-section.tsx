import { ideaHref } from "@/lib/idea-href";
import {
  ArrowRight,
  BookOpen,
  Globe,
  Landmark,
  MapPin,
  Route,
  type LucideIcon,
} from "lucide-react";
import Link from "@/components/myrtle/link";
import { ChartLocator } from "@/components/myrtle/chart-locator";
import { DiveArtFigure } from "@/components/deep-dive/dive-art";
import { DiveInsertView } from "@/components/deep-dive/dive-inserts";
import { DiveTimelineView } from "@/components/deep-dive/dive-timeline";
import { DiveViews } from "@/components/deep-dive/dive-views";
import { ClaimLine } from "@/components/myrtle/claim-line";
import { Disclosure } from "@/components/myrtle/disclosure";
import { PassageReader } from "@/components/myrtle/passage-reader";
import { QuoteStack } from "@/components/myrtle/quote-block";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Quiz } from "@/components/progress/quiz";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { quoteExtras } from "@/lib/content/quote-listen";
import { claimSourceIds } from "@/lib/content/read";
import type {
  DeepDiveLens,
  DeepDiveSection,
  Source,
} from "@/lib/content/schema";
import {
  getContent,
  sourcesById,
  visibleBook,
  visibleIdeas,
} from "@/lib/content/site-content";
import { KICKER } from "@/lib/ui";
import { quoteSaid } from "@/lib/content/dive-narration";

export const LENS: Record<DeepDiveLens, { label: string; icon: LucideIcon }> = {
  biblical: { label: "In the Bible", icon: BookOpen },
  historical: { label: "In history", icon: Landmark },
  geographical: { label: "On the map", icon: MapPin },
  impact: { label: "Its impact", icon: Globe },
};

export const KICKER_ROW = `flex flex-wrap items-center gap-x-2 gap-y-1 ${KICKER}`;

export function DiveSection({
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
      ? [{ href: ideaHref(book.id, idea.id), title: idea.title, book }]
      : [];
  });
  const sources = sourcesById(claimSourceIds(s.claims));
  const headingId = `${s.id}-heading`;
  // what the narrator reads, marked for its word light (dive-narration-player)
  const said = (part: string) => `dive:${s.id}/${part}`;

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
              <span data-said={said("title")}>
                Part {number} · {lens.label}
              </span>
            </p>
            <h2
              id={headingId}
              data-said={said("title")}
              className="mt-1 font-read text-read-2 leading-read-tight font-medium text-balance"
            >
              {s.title}
            </h2>
          </div>
        </div>

        {s.art && <DiveArtFigure art={s.art} shape="banner" className="mt-6" />}

        {/* floats are held by the whole body, not each paragraph, so a
            margin note sits beside the paragraphs after it and leaves no gap
            (Rob, 2026-12-20: "weird gap here in the text") */}
        <div className="mt-5 flow-root max-w-(--read-measure) font-read text-read-1 leading-read">
          {[...Array(body.length + 1).keys()].map((n) => (
            <div key={n} className="pt-4 first:pt-0">
              {s.inserts.map(
                (x, j) =>
                  x.after === n && (
                    <DiveInsertView
                      key={j}
                      insert={x}
                      sources={allSources}
                      said={`${s.id}/insert-${j}`}
                    />
                  ),
              )}
              {n < body.length && (
                <p data-said={said(`p-${n + 1}`)}>{body[n]}</p>
              )}
            </div>
          ))}
        </div>

        {s.timeline && (
          <div data-said={said("timeline")}>
            <DiveTimelineView timeline={s.timeline} sources={allSources} />
          </div>
        )}

        {s.views && s.views.length > 0 && (
          <DiveViews views={s.views} sources={allSources} said={s.id} />
        )}

        {s.quotes.length > 0 && (
          <div className="mt-6 space-y-4">
            {/* Bible passages in a row read as one stack (Rob, 2026-12-09);
                anything else keeps its own block */}
            {quoteRuns(s.quotes).map((run, i) => (
              <QuoteStack
                key={i}
                said={run.map((q) => quoteSaid(s.id, q.ref))}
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

      <div className="mt-8" data-said={said("quiz")}>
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
