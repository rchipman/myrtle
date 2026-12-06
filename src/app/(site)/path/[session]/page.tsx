import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import { DraftTag } from "@/components/myrtle/draft-tag";
import { DropCapParagraph } from "@/components/myrtle/drop-cap";
import { EntityChip } from "@/components/myrtle/entity-chip";
import { IdeaCards } from "@/components/myrtle/idea-cards";
import { PassageReader } from "@/components/myrtle/passage-reader";
import { ReadMark, ReadTracker } from "@/components/progress/reading";
import {
  NextStep,
  Reflection,
  SessionCheck,
  SessionFrame,
  SessionStatus,
  StepNav,
  type ReviewPoolItem,
  type Step,
} from "@/components/path/session-parts";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { ideaCardArt } from "@/lib/card-art";
import { displayFace } from "@/lib/card-faces";
import { isVisible } from "@/lib/content/load";
import { visiblePath } from "@/lib/content/paths";
import { claimSourceIds } from "@/lib/content/read";
import {
  cardFaces,
  factView,
  getContent,
  ideaQuiz,
  journeyAwards,
  journeyCatalog,
  journeyStations,
  quizView,
  sourcesById,
  taggedEntities,
  visibleFacts,
} from "@/lib/content/site-content";
import { questionKey } from "@/lib/progress/rules";
import { ERAS } from "@/lib/story";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = (visiblePath()?.sessions ?? []).map((s) => ({
    session: s.id,
  }));
  return params.length > 0 ? params : [{ session: "__none__" }];
}

function find(id: string) {
  const path = visiblePath();
  const i = path?.sessions.findIndex((s) => s.id === id) ?? -1;
  return path && i >= 0 ? { path, session: path.sessions[i], n: i + 1 } : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/path/[session]">): Promise<Metadata> {
  const found = find((await params).session);
  return found
    ? {
        title: `Session ${found.n}: ${found.session.title} · ${found.path.title}`,
        description: found.session.recap.slice(0, 180),
      }
    : {};
}

/** As for idea pages: the page is all URL-dependent, so `notFound()` gives a real 404. */
export const instant = false;

const eraLabel = (id: string) => ERAS.find((e) => e.id === id)?.label ?? id;
const refLabel = (r: string) => (isValidRef(r) ? formatRef(r) : r);

/** A step: an anchored section with a numbered overline and its own heading. */
function StepSection({
  id,
  n,
  label,
  title,
  children,
}: {
  id: string;
  n: number;
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      data-step
      aria-labelledby={`${id}-h`}
      className="scroll-mt-20 border-t border-rule pt-(--space-6)"
    >
      <p className="type-ui-overline text-ink-muted">
        Step {n} · {label}
      </p>
      <h2 id={`${id}-h`} className="mt-(--space-1) type-headline-s">
        {title}
      </h2>
      <div className="mt-(--space-5)">{children}</div>
    </section>
  );
}

export default async function Page({ params }: PageProps<"/path/[session]">) {
  const found = find((await params).session);
  if (!found) notFound();
  const { path, session, n } = found;
  const content = getContent();
  const total = path.sessions.length;

  // ---- what each step shows
  const ideas = session.ideaViews;
  const place = session.seeIt?.place
    ? content.entities.find(
        (e) =>
          e.kind === "place" && e.id === session.seeIt!.place && isVisible(e),
      )
    : undefined;
  const placeView = place
    ? taggedEntities({
        people: [],
        places: [place.id],
        objects: [],
        themes: [],
      })[0]
    : undefined;
  const seeIt = session.seeIt && { ...session.seeIt, placeView };

  const spot = session.spotlight;
  const fact =
    spot?.kind === "fact"
      ? visibleFacts().find((f) => f.id === spot.id)
      : undefined;
  const entity =
    spot && spot.kind !== "fact"
      ? content.entities.find(
          (e) => e.kind === spot.kind && e.id === spot.id && isVisible(e),
        )
      : undefined;
  const entityView = entity
    ? taggedEntities({
        people: entity.kind === "person" ? [entity.id] : [],
        places: entity.kind === "place" ? [entity.id] : [],
        objects: entity.kind === "object" ? [entity.id] : [],
        themes: entity.kind === "theme" ? [entity.id] : [],
      })[0]
    : undefined;

  // The quizzes for the session's ideas (the cards), in reading order.
  const quizzes = ideas.flatMap((k) => {
    const q = ideaQuiz(k.book, k.id);
    return q && session.quizzes.includes(q.id)
      ? [{ quiz: quizView(q), title: k.title }]
      : [];
  });
  const faces = cardFaces()
    .filter((f) => session.ideas.includes(f.idea))
    .map(displayFace);

  // Questions from earlier sessions that may come round for review.
  const pool: Record<string, ReviewPoolItem> = {};
  for (const earlier of path.sessions.slice(0, n - 1))
    for (const k of earlier.ideaViews) {
      const q = ideaQuiz(k.book, k.id);
      if (!q) continue;
      const view = quizView(q);
      for (const question of view.questions)
        pool[questionKey(q.id, question.id)] = {
          quiz: { id: view.id, book: view.book, idea: view.idea },
          question,
          where: { title: k.title, href: `/read/${k.book}/${k.id}` },
        };
    }

  const nextSession = path.sessions[n];
  const next = nextSession && {
    id: nextSession.id,
    n: n + 1,
    title: nextSession.title,
    era: eraLabel(nextSession.era),
    minutes: nextSession.minutes,
  };

  const steps: Array<Step & { title: string }> = [
    { id: "where", label: "Where we are", title: eraLabel(session.era) },
    {
      id: "read",
      label: "Read",
      title: ideas.length === 1 ? "One key idea" : `${ideas.length} key ideas`,
    },
    ...(seeIt
      ? [{ id: "see-it", label: "See it", title: "Where it happened" }]
      : []),
    ...(fact || entityView
      ? [
          {
            id: "spotlight",
            label: "Spotlight",
            title: fact ? "Did you know?" : entityView!.name,
          },
        ]
      : []),
    ...(quizzes.length || faces.length
      ? [{ id: "check", label: "Check", title: "Check your understanding" }]
      : []),
    { id: "reflect", label: "Reflect", title: "A moment to reflect" },
    {
      id: "next",
      label: "Next",
      title: next ? "What comes next" : "The end of the path",
    },
  ];
  const step = (id: string) => {
    const i = steps.findIndex((s) => s.id === id);
    return { id, n: i + 1, label: steps[i].label, title: steps[i].title };
  };

  return (
    <SessionFrame session={session.id} n={n} title={session.title}>
      <div className="pb-16">
        <nav aria-label="Breadcrumb" className="type-ui-caption text-ink-muted">
          <Link
            href="/path"
            className="underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink"
          >
            {path.title}
          </Link>{" "}
          <span aria-hidden>/</span> Session {n}
        </nav>
        <header className="mt-(--space-4) max-w-3xl">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-overline text-ink-muted">
            <span>
              Session {n} of {total} · about {session.minutes} minutes
            </span>
            {path.status === "draft" && <DraftTag />}
          </p>
          <h1 className="mt-(--space-1) type-headline-l text-balance">
            {session.title}
          </h1>
          <p className="mt-(--space-2) min-h-6">
            <SessionStatus session={session.id} />
          </p>
        </header>

        <div className="sticky top-0 z-30 mt-(--space-5)">
          <StepNav steps={steps.map(({ id, label }) => ({ id, label }))} />
        </div>

        <div className="mt-(--space-6) max-w-3xl space-y-(--space-8)">
          <StepSection {...step("where")}>
            <div className="prose-myrtle">
              <DropCapParagraph level="illuminated">
                {session.recap}
              </DropCapParagraph>
            </div>
          </StepSection>

          <StepSection {...step("read")}>
            <div className="space-y-(--space-8)">
              {ideas.map((k, i) => (
                <article key={k.id} aria-labelledby={`idea-${k.id}`}>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 type-ui-overline text-ink-muted">
                    <span>
                      {i + 1} of {ideas.length} · {k.bookTitle}
                    </span>
                    <ReadMark idea={k.id} />
                  </p>
                  <h3
                    id={`idea-${k.id}`}
                    className="mt-(--space-1) font-reading text-2xl leading-snug font-medium"
                  >
                    {k.title}
                  </h3>
                  <ReadTracker idea={k.id} book={k.book}>
                    <IdeaCards
                      className="mt-(--space-4)"
                      idea={k}
                      idPrefix={`${session.id}-${k.id}`}
                      art={ideaCardArt(k.book, k.id, taggedEntities(k.tags))}
                      sources={sourcesById(claimSourceIds(k.claims))}
                      preloadFirst={i === 0}
                      nested
                    />
                  </ReadTracker>
                  <p className="mt-(--space-3) type-ui-caption">
                    <Link
                      href={`/read/${k.book}/${k.id}`}
                      className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                    >
                      Open the full idea in {k.bookTitle}
                    </Link>
                  </p>
                </article>
              ))}
            </div>
          </StepSection>

          {seeIt && (
            <StepSection {...step("see-it")}>
              <div className={cn(CARD, "space-y-(--space-4)")}>
                <p className="font-reading text-lg leading-relaxed">
                  {seeIt.caption}
                </p>
                {(seeIt.placeView || seeIt.ref) && (
                  <p className="flex flex-wrap items-center gap-(--space-3) type-ui-caption text-ink-muted">
                    {seeIt.placeView && (
                      <EntityChip entity={seeIt.placeView} size="sm" />
                    )}
                    {seeIt.ref && <span>{refLabel(seeIt.ref)}</span>}
                  </p>
                )}
                {seeIt.ref && (
                  <PassageReader
                    refs={[seeIt.ref]}
                    idPrefix={`${session.id}-see`}
                  />
                )}
                <p className="type-ui-caption text-ink-muted">
                  The map for this opens with the Atlas.
                </p>
              </div>
            </StepSection>
          )}

          {(fact || entityView) && (
            <StepSection {...step("spotlight")}>
              {fact ? (
                <FactSpotlight view={factView(fact)} />
              ) : (
                <div className={CARD}>
                  <p className="type-ui-overline text-ink-muted">
                    {entityView!.kind === "theme"
                      ? "A theme to follow"
                      : `A ${entityView!.kind} to know`}
                  </p>
                  <p className="mt-(--space-2) font-reading text-lg leading-relaxed">
                    {entityView!.summary}
                  </p>
                  <p className="mt-(--space-3)">
                    <EntityChip entity={entityView!} size="sm" />
                  </p>
                </div>
              )}
            </StepSection>
          )}

          {(quizzes.length > 0 || faces.length > 0) && (
            <StepSection {...step("check")}>
              <SessionCheck
                session={session.id}
                quizzes={quizzes}
                pool={pool}
                faces={faces}
              />
            </StepSection>
          )}

          <StepSection {...step("reflect")}>
            <p className="mb-(--space-4) type-ui-caption text-ink-muted">
              Optional. Write as much or as little as you like.
            </p>
            <Reflection
              session={session.id}
              prompt={
                session.reflect ?? "What stayed with you from this session?"
              }
            />
          </StepSection>

          <StepSection {...step("next")}>
            <NextStep
              session={session.id}
              next={next ?? null}
              data={{
                catalog: journeyCatalog(),
                stations: journeyStations(),
                awards: journeyAwards(),
              }}
            />
          </StepSection>
        </div>
      </div>
    </SessionFrame>
  );
}

function FactSpotlight({ view }: { view: ReturnType<typeof factView> }) {
  return (
    <div className={CARD}>
      <p className="flex flex-wrap items-center gap-2 type-ui-overline text-ink-muted">
        {view.title} <CertaintyBadge level={view.certainty} compact />
      </p>
      <p className="mt-(--space-2) font-reading text-lg leading-relaxed">
        {view.text}
      </p>
      {(view.refs.length > 0 || view.reference) && (
        <p className="mt-(--space-3) type-ui-caption text-ink-muted">
          {view.refs.join("; ")}
          {view.refs.length > 0 && view.reference && " · "}
          {view.reference && (
            <Link
              href={view.reference.href}
              className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
            >
              {view.reference.term} in Then &amp; Now
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
