import { ideaHref, ideaPageHref } from "@/lib/idea-href";
import { glossed } from "@/components/myrtle/glossed";
import type { Metadata } from "next";
import {
  FinishButton,
  GoOnButton,
  ReviewFirstLink,
  StampLeftLine,
} from "@/components/path/go-on";
import { STAMP_STEP } from "@/lib/progress/slide-reads";
import { StampSlide } from "@/components/path/stamp-slide";
import { WhereNext } from "@/components/path/where-next";
import { canonical, describe } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import Image from "@/components/myrtle/media-image";
import { SourcesSheet } from "@/components/myrtle/sources-sheet";
import { notFound } from "next/navigation";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import { DropCapParagraph, splitDropCap } from "@/components/myrtle/drop-cap";
import { ProseText } from "@/components/myrtle/prose-text";
import { ChartLocator } from "@/components/myrtle/chart-locator";
import { EntityChip } from "@/components/myrtle/entity-chip";
import { Portrait } from "@/components/myrtle/portrait";
import { SpotlightFacts } from "@/components/myrtle/spotlight-facts";
import { spotlightFacts } from "@/lib/content/spotlight-facts";
import { glossaryKey } from "@/lib/glossary";
import {
  CardPicture,
  IdeaCards,
  IdeaFurther,
  verseView,
} from "@/components/myrtle/idea-cards";
import { Fragment, type ReactNode } from "react";
import { hasFurther, readsInScripture } from "@/lib/idea-cards";
import { ideaProse } from "@/components/myrtle/idea-prose";
import { PassageReader } from "@/components/myrtle/passage-reader";
import { ReadMark, ReadTracker } from "@/components/progress/reading";
import {
  CheckpointTitle,
  IdeaCheckpoint,
  NextStep,
  Reflection,
  SessionCheck,
  CardsWhenReviewSkipped,
  SessionFrame,
  type ReviewPoolItem,
} from "@/components/path/session-parts";
import { ReadItInScriptureButton } from "@/components/myrtle/read-it-in-scripture";
import {
  SessionSteps,
  type SessionStep,
} from "@/components/path/session-steps";
import { SceneVignette } from "@/components/myrtle/scene";
import { OutsidePicture } from "@/components/myrtle/outside-picture";
import { cn } from "@/lib/cn";
import type { BookArtImage } from "@/lib/content/schema";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import { ideaCardArt } from "@/lib/card-art";
import { cardVerse, ideaCheckItems, questionVerses } from "@/lib/check-items";
import { displayFace } from "@/lib/card-faces";
import { isVisible } from "@/lib/content/load";
import { PathProvider } from "@/components/path/path-context";
import { FromDeck } from "@/components/path/from-deck";
import {
  findSession,
  pathIndex,
  roadAfter,
  sessionIds,
  visiblePaths,
} from "@/lib/content/paths";
import { ideaBackdrop, stopPictures } from "@/lib/content/slide-pictures";
import { paragraphArt } from "@/lib/idea-art";
import { linkLabel, pathStops, stopSound } from "@/lib/content/path-stops";
import { curl } from "@/lib/curly";
import { stepLeads, stepReadings } from "@/lib/content/stop-narration";
import { scriptFor } from "@/lib/content/path-scripts";
import { CardDeck } from "@/components/myrtle/card-deck";
import { LeadIn, ReadingSlide } from "@/components/myrtle/reading-slide";
import { pathHref } from "@/lib/path-href";
import { bodySources, ideaSources } from "@/lib/content/idea-sources";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Footnotes } from "@/components/myrtle/footnote";
import { numberNotes } from "@/lib/content/footnotes";
import { claimSourceIds } from "@/lib/content/read";
import { KICKER } from "@/lib/ui";
import {
  cardFaces,
  factView,
  getContent,
  journeyAwards,
  journeyCatalog,
  journeyStations,
  quizForIdea,
  quizView,
  sourcesById,
  taggedEntities,
  thenNowViews,
  visibleFacts,
  visibleReference,
} from "@/lib/content/site-content";
import { questionKey } from "@/lib/progress/rules";
import { questionVoices } from "@/lib/content/question-clips";
import { QuestionVoicesProvider } from "@/components/progress/question-voices";
import { eraSceneId, sceneSrc } from "@/lib/scenes";
import { ERAS } from "@/lib/story";
import { backdropOf } from "@/components/myrtle/art-swap";
import { prerenderFew } from "@/lib/prerender";

/**
 * With Cache Components a dynamic route needs at least one param; a
 * placeholder 404s. Every road session and side stop is listed.
 */
export function generateStaticParams() {
  const params = sessionIds().map((session) => ({ session }));
  return params.length > 0 ? prerenderFew(params) : [{ session: "__none__" }];
}

/** Session ids are unique across paths (side stops too), so the session names its path. */
const find = findSession;

export async function generateMetadata({
  params,
}: PageProps<"/path/[session]">): Promise<Metadata> {
  const found = find((await params).session);
  return found
    ? {
        title: found.side
          ? `Side stop: ${found.session.title} · ${found.path.title}`
          : `Step ${found.n}: ${found.session.title} · ${found.path.title}`,
        description: describe(found.session.recap),
        ...canonical(`/path/${found.session.id}`),
      }
    : {};
}

/** As for idea pages: the page is all URL-dependent, so `notFound()` gives a real 404. */
export const instant = false;

/** A book's ideas have a deck and a page of their own; Beyond's don't yet. */
const inBook = (k: { home: "book" | "beyond" }) => k.home === "book";

const eraLabel = (id: string) => ERAS.find((e) => e.id === id)?.label ?? id;
const refLabel = (r: string) => (isValidRef(r) ? formatRef(r) : r);

export default async function Page({ params }: PageProps<"/path/[session]">) {
  const found = find((await params).session);
  if (!found) notFound();
  const { path, session, n, side } = found;
  const content = getContent();
  // Steps count the road only: a side stop is never one of them.
  const total = path.sessions.length;

  // ---- what each step shows
  const ideas = session.ideaViews;
  // An idea on a stop is the book's own: say which deck and card (Beyond's
  // ideas have no deck page yet, so they get no line).
  const deckBooks = journeyCatalog().books;
  const fromDeck = (k: (typeof ideas)[number]) => {
    const book =
      k.home === "book" ? deckBooks.find((b) => b.id === k.book) : undefined;
    const at = book ? book.ideas.indexOf(k.id) + 1 : 0;
    const card = book?.cards?.find((c) => c.idea === k.id);
    if (!book || !at || !card || !inBook(k)) return null;
    return (
      <FromDeck
        idea={k.id}
        bookTitle={k.bookTitle}
        at={at}
        of={book.ideas.length}
        href={ideaHref(k.book, k.id)}
        catalog={{
          id: book.id,
          title: book.title,
          ideas: [],
          questions: [],
          cards: book.cards,
        }}
      />
    );
  };
  // Quotes from outside the Bible credit the edition they come from.
  const credits = Object.fromEntries(
    content.sources.flatMap((s) =>
      s.edition ? [[s.id, [s.edition, s.year].filter(Boolean).join(", ")]] : [],
    ),
  );
  // A person's quote shows their medallion when they have a portrait of
  // their own; a stand-in face would pass for theirs, so they get the icon.
  const portraits = Object.fromEntries(
    content.entities.flatMap((e) =>
      e.kind === "person" &&
      e.portrait &&
      !e.portrait.startsWith("placeholder-")
        ? [[e.id, e.portrait]]
        : [],
    ),
  );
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
  const seeIt = session.seeIt && { ...session.seeIt, placeView, located };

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

  // After a miss, the verse to remember: the question's own passage when it
  // is short (up to 3 verses), else the idea card's verse.
  const allFaces = cardFaces();
  const verseOf = (idea: string) => cardVerse(idea, allFaces);
  const versesFor = questionVerses;

  const faces = allFaces
    .filter((f) => session.ideas.includes(f.idea))
    .map(displayFace);

  // Questions from earlier sessions that may come round for review (for a
  // side stop, the road up to and including the step it branches from).
  const pool: Record<string, ReviewPoolItem> = {};
  for (const earlier of path.sessions.slice(0, side ? n : n - 1))
    for (const k of earlier.ideaViews) {
      const q = quizForIdea(k);
      if (!q) continue;
      const view = quizView(q);
      const verses = versesFor(q);
      for (const question of view.questions)
        pool[questionKey(q.id, question.id)] = {
          quiz: { id: view.id, book: view.book, idea: view.idea },
          question,
          from: k.title,
          where: inBook(k)
            ? { title: k.title, href: ideaHref(k.book, k.id) }
            : undefined,
          verse: verses[question.id] ?? verseOf(k.id),
        };
    }

  // A side stop has no next step of its own: it leads back to the road, to
  // the session after the one it branches from.
  const nextSession = side ? roadAfter(path, session) : path.sessions[n];
  const nextView = nextSession && {
    id: nextSession.id,
    n: path.sessions.indexOf(nextSession) + 1,
    title: nextSession.title,
    era: eraLabel(nextSession.era),
    minutes: nextSession.minutes,
  };
  const next = side ? null : nextView;
  // the side stops this road stop's close offers (side-stop-handoff-choice)
  const offered =
    side || !next ? [] : path.sideStops.filter((x) => x.after === session.id);
  // After the last step, where to go on (Rob, 2026-12-08): The Whole Story is
  // the spine and the other paths branch off it, so finishing it offers them,
  // and finishing a branch leads back to the spine first.
  const ONWARD = [
    "whole-story",
    "jesus-in-the-old-testament",
    "the-exodus",
    "how-we-got-the-bible",
  ];
  const rank = (id: string) =>
    ONWARD.includes(id) ? ONWARD.indexOf(id) : ONWARD.length;
  const onward =
    next || side
      ? []
      : visiblePaths()
          .filter((p) => p.id !== path.id)
          .sort((a, b) => rank(a.id) - rank(b.id))
          .slice(0, 3)
          .map((p) => ({
            id: p.id,
            title: p.title,
            summary: p.summary,
            steps: p.sessions.length,
            href: pathHref(p.id),
          }));
  const closeAction = next ? (
    <GoOnButton
      go={{
        from: session.id,
        to: next,
        boardHref: pathHref(path.id),
      }}
    />
  ) : (
    <FinishButton href={onward.length ? "/paths" : "/journey"} />
  );

  // Each idea's checkpoint: its questions right after its cards. Every one
  // right earns the card and opens Go further.
  const checkItems = (k: (typeof ideas)[number]) => {
    const q = quizForIdea(k);
    return q && session.quizzes.includes(q.id) ? ideaCheckItems(k.book, k) : [];
  };
  const cardArt = (k: (typeof ideas)[number]) =>
    ideaCardArt(
      k.book,
      k.id,
      taggedEntities(k.tags),
      k.card?.portrait,
      k.verses?.[0],
    );
  const checkpoint = (k: (typeof ideas)[number], i: number): SessionStep[] => {
    const items = checkItems(k);
    if (items.length === 0) return [];
    const prefix = `${session.id}-${k.id}`;
    const { notes, sources } = ideaSources(k, prefix);
    const hasMore = hasFurther(k);
    const art = cardArt(k);
    const medallion = session.cardPictures
      ? (art.tiles[0] ?? art.portrait)
      : undefined;
    return [
      {
        id: `check-${i + 1}`,
        book: k.book,
        label: ideas.length > 1 ? `Check ${i + 1}` : "Check",
        quiz: true,
        slide: `${items.length} question${items.length === 1 ? "" : "s"}`,
        // the quiz and its result only: Go further is the step after
        // (go-further-for-everyone)
        title: <CheckpointTitle session={session.id} idea={k.id} />,
        crumb: `Idea ${i + 1} of ${ideas.length} · Checkpoint`,
        content: (
          <>
            {/* the idea's own medallion, small, where its cards have a
                picture each (path-slide-pictures-genesis) */}
            {medallion && (
              <CardPicture image={medallion} className="check-art" />
            )}
            <IdeaCheckpoint
              first={i === 0}
              session={session.id}
              idea={k.id}
              items={items}
              face={faces.find((f) => f.idea === k.id)}
              ideaHref={`#read-${i + 1}`}
            />
          </>
        ),
      },
      // Go further, its own part after the quiz, open to every reader
      // whether the card is earned or not (Rob, 2026-12-22)
      ...(hasMore
        ? [
            {
              id: `further-${i + 1}`,
              book: k.book,
              label: ideas.length > 1 ? `Go further ${i + 1}` : "Go further",
              about: k.title,
              slide: "More to know",
              title: "Go further",
              crumb: `Idea ${i + 1} of ${ideas.length} · Go further`,
              // Read it in Scripture in the footer's centre (Rob, 2026-12-18)
              foot: readsInScripture(k) && (
                <ReadItInScriptureButton refs={k.whereToRead} />
              ),
              content: (
                <div data-said="further">
                  <IdeaFurther
                    idea={k}
                    idPrefix={prefix}
                    chips={ideaProse(k, `${prefix}-further`, notes)}
                    sources={sources}
                    notes={notes}
                    nested
                    open
                    scriptureReader={readsInScripture(k)}
                    // none the stop has already shown
                    // (go-further-no-repeat-pictures)
                    pictures={pictures.further[i]}
                  />
                </div>
              ),
            },
          ]
        : []),
    ];
  };

  const scene = eraSceneId(session.era);
  const sceneArt = scene ? sceneSrc(scene) : undefined;
  // Behind the card, the picture changes as the session goes: the era, each
  // idea's painting (its checkpoint keeps it), the place, back to the opening
  // picture to reflect, and a glimpse of the next session's first idea.
  const ideaArt = (k: { book: string; id: string; whereToRead?: string[] }) =>
    backdropOf(ideaBackdrop(k));
  const sketch =
    session.sketch && isVisible(session.sketch) ? session.sketch : undefined;
  // with AI art on, the step's sketch is behind the card too (Rob,
  // 2026-12-13); the openly licensed picture or the era scene otherwise
  const plain = backdropOf(session.picture) ?? sceneArt;
  const opening =
    sketch && plain
      ? typeof plain === "string"
        ? { src: plain, ai: sketch.src }
        : { ...plain, ai: sketch.src }
      : (plain ?? (sketch && { src: sketch.src }));
  const plainLead = (
    <>
      {session.picture ? (
        <OutsidePicture
          img={session.picture}
          aspect="aspect-[16/9]"
          preload
          sizes="(min-width: 42rem) 42rem, 100vw"
        />
      ) : (
        scene && (
          <SceneVignette
            id={scene}
            variant="band"
            caption={false}
            preload
            sizes="(min-width: 42rem) 42rem, 100vw"
            className="overflow-hidden rounded-md"
          />
        )
      )}
    </>
  );
  const nextIdea = nextSession?.ideaViews[0];
  // A read step's own Sources: the ones its cards cite, numbered as its
  // checkpoint numbers them, with rows of their own (`-read`), so a
  // superscript lands on the same screen (inline-sources-phone-fixes).
  const read = (k: (typeof ideas)[number]) =>
    bodySources(k, `${session.id}-${k.id}-read`);
  // The world paragraph's sources: those of the stop's claims that back it.
  const worldClaims = session.claims.filter((c) => c.section === "world");
  const worldIds = claimSourceIds(worldClaims);
  // and its passages, for a world fact the Bible itself tells (ClaimLine's way)
  const worldRefs = [...new Set(worldClaims.flatMap((c) => c.refs))].map((r) =>
    isValidRef(r) ? formatRef(r) : r,
  );
  const worldSources = sourcesById(worldIds);
  const world = {
    sources: worldSources,
    notes: numberNotes(
      worldSources.map((s) => s.id),
      (id) => worldSources.find((s) => s.id === id),
      `${session.id}-world`,
    ),
  };

  // Read aloud where the path is narrated (whole-story-touchstone): the
  // stop's script. Its decks are laid out in the order it reads them
  // (path-slides-follow-narration), narration on or off.
  // (path-scripts.ts: the narration checks build it the same way)
  const script = scriptFor(found);
  // No picture shows twice on a stop (go-further-no-repeat-pictures)
  const pictures = stopPictures(session, script, fact?.image);
  const readings = (step: string) =>
    script ? stepReadings(script[step]) : undefined;
  const whereReadings = readings("where") ?? [];
  // each reading's lead-in, printed on its slide (mock B)
  const leads = (step: string): Record<string, string> =>
    Object.fromEntries(
      Object.entries(script ? stepLeads(script[step]) : {}).map(
        ([ref, said]) => [ref, curl(said)],
      ),
    );

  // Where we are, with a reading the narrator leads into there: a slide for
  // the opening and one for each reading, in the order read (mock B)
  const whereSlides = (main: ReactNode) =>
    whereReadings.length ? (
      <CardDeck
        label={`${session.title}: where we are`}
        names={[session.title, ...whereReadings]}
        cards={[
          <Fragment key="where">{main}</Fragment>,
          ...whereReadings.map((ref) => (
            <ReadingSlide
              key={ref}
              verseRef={ref}
              lead={leads("where")[ref]}
              quote={verseView(ref)}
            />
          )),
        ]}
      />
    ) : (
      main
    );

  const steps: SessionStep[] = [
    {
      id: "where",
      label: "Where we are",
      slide: session.title,
      title: eraLabel(session.era),
      backdrop: opening,
      quietTitle: true,
      lead: sketch ? (
        <>
          {/* The stop's sketch; its openly licensed twin shows when the
              reader has AI art off (globals.css, "AI art off"). */}
          <figure data-ai-art-main data-bleed data-tone={sketch.tone}>
            {/* the card's full width, running up under the top controls
                (globals.css, "Bleeding lead"), a band at most 25rem (or 45%
                of the card) tall, kept on the sketch's focus, thinning into
                the card at its foot */}
            <div className="relative aspect-[16/9] max-h-[min(25rem,45cqh)] w-full overflow-hidden mask-b-from-70%">
              <Image
                src={sketch.src}
                alt={sketch.alt}
                fill
                preload
                sizes="(min-width: 54rem) 54rem, 100vw"
                className="object-cover"
                style={{
                  objectPosition: `${(sketch.focus?.[0] ?? 0.5) * 100}% ${(sketch.focus?.[1] ?? 0.5) * 100}%`,
                }}
              />
            </div>
          </figure>
          <div
            data-ai-art-alt
            className="mx-auto max-w-2xl px-5 pt-(--space-3) sm:px-7 md:px-0"
          >
            {plainLead}
          </div>
        </>
      ) : (
        <div className="mx-auto max-w-2xl px-5 pt-(--space-3) sm:px-7 md:px-0">
          {plainLead}
        </div>
      ),
      content: whereSlides(
        <>
          {/* data-said: the block a part read aloud marks (follow along,
              stop-narrator.tsx; stop-narration.ts names them) */}
          <div className="now-verse prose-myrtle" data-said="opening">
            <DropCapParagraph level="illuminated">
              {session.recap}
            </DropCapParagraph>
          </div>
          {session.bridge?.before && (
            <div
              className="now-verse mt-(--space-5) clear-both"
              data-said="bridge-before"
            >
              <p className="border-l-2 border-rule pl-(--space-4) type-ui-body text-ink-muted italic">
                {session.bridge.before}
              </p>
            </div>
          )}
          {session.world && (
            // The world around the story, under Where we are (Rob's pick;
            // path-world-paragraph, mock A): past a hairline, on the card
            // itself (no-card-in-card), its sources cited and listed.
            <section
              aria-labelledby={`${session.id}-world`}
              className="mt-(--space-5) border-t border-rule pt-(--space-4)"
            >
              <h3 id={`${session.id}-world`} className={KICKER}>
                The world around the story
              </h3>
              <div
                className="now-verse mt-(--space-2) prose-myrtle"
                data-said="world"
              >
                <p>
                  {session.world}
                  <Footnotes
                    ids={world.sources.map((s) => s.id)}
                    notes={world.notes}
                  />
                </p>
              </div>
              {worldRefs.length > 0 && (
                <p className="mt-(--space-2) type-ui-caption text-ink-muted">
                  In Scripture: {worldRefs.join("; ")}
                </p>
              )}
              {world.sources.length > 0 && (
                <div className="mt-(--space-4)">
                  <SourcesList
                    sources={world.sources}
                    notes={world.notes}
                    brief
                    // a short panel (Rob's pick): the rest fold away, and a
                    // cite opens the fold to light its row
                    limit={3}
                  />
                </div>
              )}
            </section>
          )}
        </>,
      ),
    },
    ...ideas.flatMap((k, i): SessionStep[] => [
      {
        id: `read-${i + 1}`,
        book: k.book,
        label: ideas.length > 1 ? `Read ${i + 1}` : "Read",
        about: k.title,
        title: k.title,
        quietTitle: true,
        backdrop: ideaArt(k),
        crumb: `Idea ${i + 1} of ${ideas.length} · ${k.bookTitle}`,
        mark: <ReadMark idea={k.id} session={session.id} />,
        pin: fromDeck(k),
        foot: (
          <span className="inline-flex items-center gap-x-2 whitespace-nowrap sm:gap-x-4">
            {inBook(k) && (
              <Link
                // the whole idea on one page: it has just been read here
                href={ideaPageHref(k.book, k.id)}
                className="text-ink-muted link-underline hover:text-ink"
              >
                <span className="sm:hidden">Full idea</span>
                <span className="max-sm:hidden">
                  Open the full idea in {k.bookTitle}
                </span>
              </Link>
            )}
            <SourcesSheet sources={ideaSources(k).sources} count />
          </span>
        ),
        content: (
          <>
            <ReadTracker idea={k.id} book={k.book} session={session.id}>
              <IdeaCards
                idea={k}
                credits={credits}
                portraits={portraits}
                idPrefix={`${session.id}-${k.id}`}
                chips={ideaProse(k, `${session.id}-${k.id}`, read(k).notes)}
                art={cardArt(k)}
                sources={[]}
                nested
                withFurther={false}
                paired
                readings={readings(`read-${i + 1}`)}
                leads={leads(`read-${i + 1}`)}
                shownArt={pictures.shownBefore(i)}
                under={
                  session.cardPictures ? paragraphArt(k.book, k.id) : undefined
                }
                stop={session.id}
              />
            </ReadTracker>
            {read(k).sources.length > 0 && (
              <div className="mx-auto mt-(--space-6) max-w-(--read-measure) border-t border-rule pt-(--space-5)">
                <SourcesList
                  sources={read(k).sources}
                  notes={read(k).notes}
                  brief
                />
              </div>
            )}
          </>
        ),
      },
      ...checkpoint(k, i),
    ]),
    ...(seeIt
      ? [
          {
            id: "see-it",
            label: "See it",
            about: seeIt.placeView?.name,
            slide: seeIt.ref ? refLabel(seeIt.ref) : "Where it happened",
            backdrop: sceneArt,
            title: "Where it happened",
            content: (
              <div className="space-y-(--space-4)">
                {/* said first (path-narration-every-slide) */}
                <p
                  className="now-verse font-reading text-lg leading-relaxed"
                  data-said="see-it"
                >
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
                {seeIt.located && (
                  <ChartLocator
                    place={seeIt.located}
                    href={`/atlas?era=${session.era}&focus=${seeIt.located.id}`}
                  />
                )}
                {seeIt.ref && leads("see-it")[seeIt.ref] && (
                  <LeadIn verseRef={seeIt.ref}>
                    {leads("see-it")[seeIt.ref]}
                  </LeadIn>
                )}
                {seeIt.ref && (
                  <div className="now-verse" data-said={`verse:${seeIt.ref}`}>
                    <PassageReader
                      refs={[seeIt.ref]}
                      flat
                      idPrefix={`${session.id}-see`}
                    />
                  </div>
                )}
              </div>
            ),
          },
        ]
      : []),
    ...(fact || entityView
      ? [
          {
            id: "spotlight",
            label: "Spotlight",
            slide: fact ? fact.title : entityView!.name,
            title: fact ? "Did you know?" : entityView!.name,
            content: fact ? (
              <FactSpotlight view={factView(fact)} img={pictures.spotlight} />
            ) : (
              <div className="flex flex-col items-center gap-(--space-6) text-center sm:flex-row sm:items-start sm:text-left">
                <Link
                  href={`/glossary/${glossaryKey(entityView!.kind, entityView!.id)}`}
                  aria-label={`${entityView!.name}: the full sheet`}
                  className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
                >
                  <Portrait
                    id={entityView!.portrait ?? ""}
                    alt={entityView!.portrait ? "" : entityView!.name}
                    size={152}
                    kind={entityView!.kind}
                    accentRing
                  />
                </Link>
                <div className="min-w-0">
                  <p className="type-kicker text-ink">
                    {entityView!.kind === "theme"
                      ? "A theme to follow"
                      : `A ${entityView!.kind} to know`}
                  </p>
                  <p className="mt-(--space-2) font-reading text-lg leading-relaxed">
                    {entityView!.summary}
                  </p>
                  {entity && (
                    <SpotlightFacts
                      facts={spotlightFacts(entity, path.id)}
                      kind={entity.kind}
                    />
                  )}
                  <p className="mt-(--space-4)">
                    <Link
                      href={`/glossary/${glossaryKey(entityView!.kind, entityView!.id)}`}
                      className="type-ui-label text-ink link-underline"
                    >
                      Read the full sheet
                    </Link>
                  </p>
                </div>
              </div>
            ),
          },
        ]
      : []),
    // Left out (SessionSteps) when nothing is due; kept in the list so a
    // #review link still lands on the next step.
    {
      id: "review",
      label: "Review",
      quiz: true,
      skipUnlessDue: Object.keys(pool),
      title: "Review",
      content: (
        <SessionCheck
          session={session.id}
          quizzes={[]}
          pool={pool}
          faces={faces}
        />
      ),
    },

    {
      id: "reflect",
      label: "Reflect",
      slide: "A moment to reflect",
      backdrop: opening,
      title: "A moment to reflect",
      content: (
        <>
          {session.bridge?.after && (
            <div className="now-verse mb-(--space-4)" data-said="bridge-after">
              <p className="border-l-2 border-rule pl-(--space-4) type-ui-body text-ink-muted italic">
                {session.bridge.after}
              </p>
            </div>
          )}
          {!side && n === path.sessions.length && path.lesson && (
            <section className="now-verse mb-(--space-5)" data-said="lesson">
              <h3 className="type-ui-label text-ink-muted">
                What the story showed
              </h3>
              <p className="mt-(--space-2)">{path.lesson}</p>
            </section>
          )}
          <p className="mb-(--space-4) type-ui-caption text-ink-muted">
            Optional. Write as much or as little as you like.
          </p>
          <Reflection
            session={session.id}
            prompt={session.reflect ?? "What stayed with you from this step?"}
            aside={
              faces.length > 0 && (
                <CardsWhenReviewSkipped session={session.id} faces={faces} />
              )
            }
          />
          {!side && (
            <ReviewFirstLink
              data={{
                catalog: journeyCatalog(),
                stations: journeyStations(),
                awards: journeyAwards(),
              }}
            />
          )}
        </>
      ),
    },
    // the stop's stamp, on a slide of its own so it never stands in the
    // way of the reflection (stamp-needs-every-slide-read); the last slide
    // of most road stops, so the way on is here
    {
      id: STAMP_STEP,
      label: "Your stamp",
      slide: "The stamp for this step",
      title: "The stamp for this step",
      quietTitle: true,
      content: (
        <StampSlide session={session.id}>
          {!side && (
            <StampLeftLine
              session={session.id}
              ideas={ideas.map((k) => ({
                id: k.id,
                title: k.title,
                card: checkItems(k).length > 0,
              }))}
            />
          )}
        </StampSlide>
      ),
      action: side || offered.length ? undefined : closeAction,
    },
    // a close that offers a side stop ends on one more slide: a card for
    // each side stop and one for the road on (side-stop-handoff-choice)
    ...(offered.length && next
      ? [
          {
            id: "where-next",
            label: "Where next",
            slide: "Where next",
            backdrop: opening,
            title: "Where next",
            content: (
              <WhereNext
                choices={[
                  ...offered.map((x) => ({
                    id: x.id,
                    title: x.title,
                    kind: "A side stop",
                    minutes: x.minutes,
                    sketch:
                      x.sketch && isVisible(x.sketch) ? x.sketch : undefined,
                  })),
                  {
                    id: next.id,
                    title: next.title,
                    kind: `On the road · Step ${next.n}`,
                    minutes: next.minutes,
                    road: true,
                    stop: next.n,
                    sketch: nextSession?.sketch,
                  },
                ]}
              />
            ),
            action: closeAction,
          },
        ]
      : []),
    // A road stop ends on its stamp, or Where next: the button there starts
    // the move to the next stop through the board (path-step-transition). Only a side stop keeps
    // a Next step, back to the road.
    ...(side
      ? [
          {
            id: "next",
            label: "Next",
            backdrop: nextIdea ? ideaArt(nextIdea) : undefined,
            title: "Back to the road",
            content: (
              <NextStep
                session={session.id}
                allHref={pathHref(path.id)}
                road={{ next: nextView ?? null }}
              />
            ),
          },
        ]
      : []),
  ];

  // Read aloud where the path is narrated: the stop's script (above), its
  // beds as on the board, and the road as a queue.
  // what plays under the stop, narrated or not (path-sound-under-deck)
  const sound =
    pathStops(path.id).find((s) => s.id === session.id)?.sound ??
    stopSound(ideas.flatMap((k) => k.verses ?? []));
  const narration = script && {
    script,
    road: side
      ? []
      : path.sessions.map((s) => ({
          id: s.id,
          label: s.title,
          href: `/path/${s.id}`,
        })),
  };

  // its questions read aloud, and the earlier ones a Review may ask
  const voices =
    script &&
    questionVoices(
      [...ideas.flatMap(checkItems), ...Object.values(pool)].map((x) => ({
        quiz: x.quiz.id,
        id: x.question.id,
      })),
    );

  // The session's own path, for its progress (the layout hands down the main one).
  return (
    <PathProvider path={pathIndex(path.id)}>
      <SessionFrame
        session={session.id}
        n={Math.max(1, n)}
        title={session.title}
        side={side}
      >
        <div>
          <QuestionVoicesProvider voices={voices}>
            <SessionSteps
              session={session.id}
              steps={steps}
              narration={narration}
              sound={sound}
              backHref={pathHref(path.id)}
              backLabel={path.title}
              title={session.title}
              when={session.when}
              overline={
                <>
                  <span>
                    {side
                      ? n > 0
                        ? `Side stop after Step ${n}`
                        : "Side stop"
                      : `Step ${n} of ${total}`}
                    <span className="max-sm:hidden">
                      {" "}
                      · {eraLabel(session.era)}
                      {session.link && ` · ${linkLabel(session.link)}`}
                    </span>{" "}
                    · {session.minutes} min
                  </span>
                </>
              }
            />
          </QuestionVoicesProvider>
        </div>
      </SessionFrame>
    </PathProvider>
  );
}

function FactSpotlight({
  view,
  img,
}: {
  view: ReturnType<typeof factView>;
  img?: BookArtImage;
}) {
  // the fact's own picture, when it has one (Rob, 2026-12-20, on the Flood
  // Tablet: "be cool t have a picture of the tablet here if one is
  // available"): beside the text on a wide slide, above it on a phone
  return (
    <div
      className={cn(
        img &&
          "grid gap-(--space-5) sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-start",
      )}
    >
      {img && (
        <OutsidePicture
          img={img}
          sizes="(min-width: 40rem) 16rem, 100vw"
          className="sm:order-last"
        />
      )}
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 type-kicker text-ink">
          {view.title} <CertaintyBadge level={view.certainty} compact />
        </p>
        <p className="mt-(--space-2) font-reading text-lg leading-relaxed">
          {glossed([view.text], "fact", { passages: view.refs })[0]}
        </p>
        {(view.refs.length > 0 || view.reference) && (
          <p className="mt-(--space-3) type-ui-caption text-ink-muted">
            {view.refs.join("; ")}
            {view.refs.length > 0 && view.reference && " · "}
            {view.reference && (
              <Link
                href={view.reference.href}
                className="text-ink link-underline"
              >
                {view.reference.term} in Then &amp; Now
              </Link>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
