"use client";
import type { SwapFields } from "@/components/myrtle/art-swap";
import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import {
  Award as AwardIcon,
  BookOpen,
  Download,
  ChevronLeft,
  ChevronRight,
  Flame,
  NotebookPen,
  Layers,
  Upload,
  Settings2,
  type LucideIcon,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { JourneyBook } from "@/components/progress/journey-book";
import { TIER_LABEL } from "@/lib/progress/chapters";
import type { DeckArt } from "@/components/myrtle/deck";
import { Button, ButtonLink } from "@/components/myrtle/button";
import {
  Preview,
  ReadingSettingsControls,
  SwitchButton,
} from "@/components/myrtle/reading-settings";
import { ModeSetting } from "@/components/myrtle/mode-setting";
import { SettingsNav } from "@/components/myrtle/settings-nav";
import { ArtSettingsControls } from "@/components/myrtle/art-settings";
import { PassportShelf } from "@/components/path/passport-shelf";
import { WeavingShelf } from "@/components/deep-dive/weaving-shelf";
import type { WeavingView } from "@/lib/content/dive-weaving";
import type { PathInfo } from "@/lib/progress/path";
import { RuledHeading } from "@/components/myrtle/ornament";
import type { QuestionView, QuizView } from "@/components/progress/quiz";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { bySection } from "@/lib/bible/sections";
import type { Award } from "@/lib/content/schema";
import { addDays, localDay, type Day } from "@/lib/progress/dates";
import { deckAwards, deckAwardsEarned } from "@/lib/progress/deck-awards";
import { DeckShelf } from "@/components/progress/deck-shelf";
import type { CardBackView } from "@/lib/content/card-back";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { Collections } from "./collections";
import { ReadyForYou } from "./ready-for-you";
import {
  USAGE_AWARDS,
  UsageAwards,
  usageCounts,
  usageEarned,
} from "@/components/progress/usage-awards";
import { BibleAwards } from "@/components/progress/bible-awards";
import { biblePanel } from "@/components/progress/bible-panel";
import { DeckSets } from "@/components/progress/deck-sets";
import { deckSets, deckSetsEarned } from "@/lib/progress/deck-sets";
import {
  JournalQuestions,
  JournalReflections,
} from "@/components/progress/journal-parts";
import {
  LevelLine,
  LevelUp,
  PortraitPicker,
  useLevelUpDue,
} from "./levels-header";
import { levelStanding } from "@/lib/progress/levels";
import { usePortrait } from "@/lib/progress/use-portrait";
import {
  useFetchedJson,
  useJourney,
  useJourneyData,
  type JourneyData,
} from "@/lib/progress/hooks";
import { journeySummary } from "@/lib/progress/milestones";
import {
  liveMarks,
  MAX_IMPORT_BYTES,
  parseImportFile,
  type ImportResult,
  type ProgressState,
} from "@/lib/progress/model";
import { AllMarks } from "@/components/progress/all-marks";
import { SavedEchoes } from "@/components/progress/saved-echoes";
import {
  questionKey,
  reachedKeys,
  type BibleBookProgress,
} from "@/lib/progress/rules";
import { allWovenKeys } from "@/lib/progress/weaving";
import {
  combineProgress,
  exportProgress,
  getProgress,
  lastViewedOnSite,
  markSeen,
  replaceProgress,
  undoImport,
  type ImportOutcome,
} from "@/lib/progress/store";
import { setHideUnearned, useHideUnearned, useReaderName } from "@/lib/prefs";
import { CARD, PANEL_INSET, PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { useSkeletonDone } from "@/components/myrtle/skeleton";
import { JourneySkeleton } from "@/components/myrtle/skeletons";
import { AccountPanel, BAND_FOOT } from "@/components/account/account-panel";
import { accountsOn } from "@/lib/account/flag";
import { useInvite, useSignInHere } from "@/lib/account/invite";
import { SESSION_KEY } from "@/lib/account/client";
import { ACCOUNT_OFFER_KEY, shouldOfferAccount } from "@/lib/account/offer";

export type ReviewQuestion = {
  quiz: Pick<QuizView, "id" | "book" | "idea">;
  question: QuestionView;
  bookTitle: string;
  where: { title: string; href: string };
};

type Journey = NonNullable<ReturnType<typeof useJourney>>;

/** The parts of My Journey that have their own page (Rob, 2026-12-07). */
export type JourneySection =
  "cards" | "books" | "marks" | "awards" | "settings";

const JOURNAL_H2 =
  "mb-6 flex flex-wrap items-baseline gap-x-3 border-b border-rule pb-2 font-reading text-3xl";
const JOURNAL_SUB = "font-ui text-sm text-ink-muted";

const SECTION_TITLE: Record<JourneySection, string> = {
  cards: "Cards",
  books: "Books of the Bible",
  marks: "My journal",
  awards: "Awards",
  settings: "Settings",
};

/**
 * My Journey. The hub (no `section`) is short: who you are, a fan of your
 * newest cards with three numbers, then one row per part, each opening its
 * own page (Rob, 2026-12-07, after Deepstash's profile).
 */
export function JourneyView({
  cardBacks = {},
  section,
  paths = [],
  weavings = [],
}: {
  /** Each book's deck-back stand-ins, by slug. */
  backs?: Record<string, DeckStandins>;
  /** Each book's card back, by slug (the Cards page's face-down decks). */
  cardBacks?: Record<string, CardBackView>;
  section?: JourneySection;
  /** Every path, for the hub's passports (what their progress needs). */
  paths?: PathInfo[];
  /** Every deep dive's weaving, for the hub's Weavings shelf. */
  weavings?: WeavingView[];
}) {
  // fetched once per tab (/api/journey/…), each only where it is used
  const data = useJourneyData();
  const review = useFetchedJson<Record<string, ReviewQuestion>>(
    !section ? "/api/journey/review" : null,
  );
  const faces = useFetchedJson<CardFaceDisplay[]>(
    !section || section === "cards" ? "/api/journey/faces" : null,
  );
  const journey = useJourney(data);
  const extrasIn =
    (review || !!section) && (faces || !(!section || section === "cards"));
  const j = extrasIn ? journey : null;
  const name = useReaderName();
  // The Account section: sign-in open here, or an invite to answer for
  // (used up or ended says so there) (account-invite-codes).
  const signInHere = useSignInHere();
  const invite = useInvite();
  const showAccount = accountsOn && (signInHere || invite !== null);
  const ready = !!j;
  const settled = useSkeletonDone(ready);

  // The sections render after hydration, so a link to "#your-data" lands
  // here before its target exists: scroll once they are in.
  // Once the skeleton has gone (settled), not just once progress is ready:
  // until then the target isn't drawn (the account offer's Sign in link).
  useEffect(() => {
    if (!settled || !location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
    // Again once an invite link's Account section appears (it waits on the
    // service's answer).
  }, [settled, showAccount]);

  const title = section
    ? SECTION_TITLE[section]
    : name
      ? `${name}’s journey`
      : "My Journey";

  return (
    <div className="pb-16">
      <header className="max-w-2xl">
        {section && (
          <Link
            href="/journey"
            className="mb-3 inline-flex items-center gap-1 font-ui text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            <ChevronLeft aria-hidden className="size-4" />
            {name ? `${name}’s journey` : "My Journey"}
          </Link>
        )}
        {(section || !j) && <h1 className="type-headline-l">{title}</h1>}
      </header>

      {data?.stations.length === 0 ? (
        <p className="mt-10 font-ui text-ink-muted">The journey opens soon.</p>
      ) : !j || !settled ? (
        // a screen tall, in the tab's shape, so nothing jumps when the
        // journey draws (the audit: CLS 0.77 on /journey)
        <div className="mt-8 min-h-dvh">
          <JourneySkeleton
            label="your journey"
            variant={
              section === "cards"
                ? "deck"
                : section === "books"
                  ? "shelf"
                  : section === "awards"
                    ? "marks"
                    : section
                      ? "list"
                      : "road"
            }
          />
        </div>
      ) : section === "cards" ? (
        <div className="mt-8 [&>section:first-child>h2:first-child]:sr-only">
          <Cards j={j} faces={faces!} backs={cardBacks} />
        </div>
      ) : section === "books" ? (
        <div className="mt-8 space-y-14 [&>section:first-child>h2:first-child]:sr-only">
          <Bookmarks j={j} data={data!} />
        </div>
      ) : section === "marks" ? (
        <div className="mt-8 max-w-3xl space-y-14">
          <section aria-labelledby="journal-verses">
            <h2 id="journal-verses" className={JOURNAL_H2}>
              Verses
              <span className={JOURNAL_SUB}>Notes, highlights and saves</span>
            </h2>
            <AllMarks progress={j.progress} />
          </section>
          <section aria-labelledby="journal-echoes">
            <h2 id="journal-echoes" className={JOURNAL_H2}>
              Echoes
              <span className={JOURNAL_SUB}>
                Links you kept, with your notes
              </span>
            </h2>
            <SavedEchoes progress={j.progress} />
          </section>
          <section aria-labelledby="journal-reflections">
            <h2 id="journal-reflections" className={JOURNAL_H2}>
              Reflections
            </h2>
            <JournalReflections progress={j.progress} paths={paths} />
          </section>
          <section aria-labelledby="journal-questions">
            <h2 id="journal-questions" className={JOURNAL_H2}>
              Questions answered
            </h2>
            <JournalQuestions progress={j.progress} data={data} paths={paths} />
          </section>
        </div>
      ) : section === "settings" ? (
        /* Rob, 2026-12-15: one Settings page, reached from the badge menu,
           with a left nav to jump between short sections (one sticky line
           on phones) instead of one long scroll */
        <>
          {showAccount && (
            <div className="mt-8">
              <AccountBand j={j} data={data!} />
            </div>
          )}
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-(--space-5) lg:grid-cols-[11rem_minmax(0,1fr)]">
            <SettingsNav sections={settingsSections(showAccount)} />
            <div className="grid max-w-2xl grid-cols-[minmax(0,1fr)] gap-(--space-5)">
              <SettingsPanel id="appearance" title="Appearance">
                <div className="mb-(--space-2)">
                  <Preview />
                </div>
                <ReadingSettingsControls part="look" />
              </SettingsPanel>
              <SettingsPanel id="reading" title="Reading">
                <ReadingSettingsControls part="text" />
              </SettingsPanel>
              <SettingsPanel id="narration" title="Narration">
                <ReadingSettingsControls part="narration" />
              </SettingsPanel>
              <SettingsPanel id="art" title="Art">
                <ArtSettingsControls />
              </SettingsPanel>
              <SettingsPanel id="questions" title="Questions">
                <ModeSetting />
              </SettingsPanel>
              {!showAccount && <ProgressFileCard data={data!} />}
            </div>
          </div>
        </>
      ) : section === "awards" ? (
        <div>
          <HideUnearnedSwitch />
          <Awards j={j} data={data!} paths={paths} backs={cardBacks} />
        </div>
      ) : (
        <Hub
          j={j}
          data={data!}
          faces={faces!}
          cardBacks={cardBacks}
          review={review!}
          title={title}
          paths={paths}
          weavings={weavings}
        />
      )}
    </div>
  );
}

/* ---------- the hub ---------- */

function Hub({
  j,
  data,
  faces,
  cardBacks,
  review,
  title,
  paths,
  weavings,
}: {
  j: Journey;
  data: JourneyData;
  faces: CardFaceDisplay[];
  cardBacks: Record<string, CardBackView>;
  review: Record<string, ReviewQuestion>;
  title: string;
  paths: PathInfo[];
  weavings: WeavingView[];
}) {
  const signInHere = useSignInHere();
  const last = lastViewedOnSite(j.progress);
  const byIdea = new Map(faces.map((f) => [f.idea, f]));
  const newest = [...j.cards]
    .filter((c) => byIdea.has(c.idea))
    .sort((a, b) => b.collectedAt - a.collectedAt)
    .map((c) => byIdea.get(c.idea)!);
  const booksRead = j.bible.filter(
    (b) => b.chaptersTotal > 0 && b.chaptersRead === b.chaptersTotal,
  ).length;
  const due = j.due.filter((c) => questionKey(c.quiz, c.q) in review).length;
  const cardsWaiting = j.waiting || j.pending.length > 0;
  const reviewLink =
    cardsWaiting || due > 0
      ? {
          href: "/journey/review",
          count: due,
          detail: cardsWaiting
            ? "A short review of your cards is ready"
            : due === 1
              ? "1 question is ready"
              : `${due} questions are ready`,
        }
      : undefined;
  // as many as the awards page shows: the Bible's, the decks' and the habits'
  const bible = biblePanel(j, paths);
  const sets = deckSets(data.catalog, j.cards);
  const awardsEarned =
    bible.earned +
    deckSetsEarned(sets) +
    deckAwardsEarned(deckAwards(sets, j.deckLevels)) +
    usageEarned(usageCounts(j.progress, j.facts.longestStreak));
  const ideasDone = j.books.filter((b) => b.complete).length;
  const levelUpDue = useLevelUpDue(j.xp.total);

  return (
    <>
      <section
        aria-labelledby="who"
        className="-mt-2 flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left"
      >
        <PortraitPicker level={levelStanding(j.xp.total).level} />
        <div className="min-w-0 flex-1">
          <h1 id="who" className="type-headline-l">
            {title}
          </h1>
          <LevelLine xp={j.xp.total} />
        </div>
        <StreakBadge j={j} />
      </section>

      <LevelUp xp={j.xp.total} />

      {/* Held while the level-up card shows, so the page keeps one
          announcement (design review, account-save-offer). */}
      <SaveOffer j={j} calm={!levelUpDue} awards={awardsEarned} />

      <section
        aria-label="At a glance"
        className={cn(CARD, "mt-8 px-2 pt-6 pb-6 sm:px-6")}
      >
        <Collections j={j} faces={faces} backs={cardBacks} paths={paths} />
        {j.cards.length === 0 && (
          <p className="mt-4 px-4 text-center font-ui text-sm text-ink-muted">
            Read every page of a key idea to collect its card.
          </p>
        )}
      </section>

      {(last || reviewLink) && (
        <div
          className={cn(
            CARD,
            "mt-6 flex flex-wrap items-center justify-between gap-3",
          )}
        >
          <div className="min-w-0">
            <p className="type-kicker text-ink">
              {last ? "Pick up where you left off" : "Ready for you"}
            </p>
            <p className="mt-1 font-reading text-lg leading-snug">
              {last?.title ?? reviewLink?.detail}
            </p>
          </div>
          {/* One way into review, beside reading (Rob, 2026-12-08: "card
              review and review now should be combined and moved up as a
              secondary button"): the milestone card review while one is
              waiting, else the questions due today. */}
          <div className="flex flex-wrap gap-2">
            {reviewLink && (
              <ButtonLink
                href={reviewLink.href}
                variant={last ? "secondary" : "primary"}
                aria-label={`Review: ${reviewLink.detail}`}
                title={reviewLink.detail}
              >
                Review
                {reviewLink.count > 0 && (
                  <span className="ml-1.5 rounded-full bg-ink px-1.5 text-xs leading-5 font-medium text-on-ink tabular-nums">
                    {reviewLink.count}
                  </span>
                )}
              </ButtonLink>
            )}
            {last && <ButtonLink href={last.href}>Continue reading</ButtonLink>}
          </div>
        </div>
      )}

      <ReadyForYou
        progress={j.progress}
        pending={j.pending}
        canReview={j.canReview}
        paths={paths}
        testaments={j.facts.testamentTests}
      />

      <nav aria-label="Your journey" className="mt-6">
        <ul className={cn(CARD, "divide-y divide-rule p-0")}>
          <HubRow
            href="/journey/cards"
            sketch="cards"
            icon={Layers}
            title="Cards"
            detail={`${j.collectedCount} of ${faces.length} collected`}
          >
            {newest
              .slice(0, 5)
              .map((f) =>
                f.image ? <FaceThumb key={f.idea} src={f.image.src} /> : null,
              )}
          </HubRow>
          <HubRow
            href="/journey/books"
            sketch="books"
            icon={BookOpen}
            title="Books of the Bible"
            detail={`${booksRead} of 66 read · ${ideasDone} ${ideasDone === 1 ? "deck" : "decks"} complete`}
          />
          <HubRow
            href="/journey/marks"
            sketch="notes"
            icon={NotebookPen}
            title="My journal"
            detail={journalDetail(j.progress)}
          />
          <HubRow
            href="/journey/awards"
            sketch="awards"
            icon={AwardIcon}
            title="Awards"
            detail={`${awardsEarned} of ${bible.total + sets.length + USAGE_AWARDS.length * 4} earned`}
          />
        </ul>
      </nav>

      {/* each deep dive's weaving, above the passports (dive-folio-look) */}
      {weavings.length > 0 && <WeavingShelf weavings={weavings} />}

      {/* the paths as passports, in place of a Paths row (Rob, 2026-12-12) */}
      {paths.length > 0 && <PassportShelf paths={paths} />}

      <ul className={cn(CARD, "mt-6 p-0")}>
        <HubRow
          href="/journey/settings"
          sketch="settings"
          icon={Settings2}
          title="Settings"
          detail={
            signInHere
              ? "How you read, your account and your progress file"
              : "How you read, and your progress file"
          }
        />
      </ul>
    </>
  );
}

/** A book's painting, for the hub's Books fan. */
/** What stands in for a book's deck back (see Deck). */
export type DeckStandins = Pick<DeckArt, "sketch" | "cc">;

export type BookCoverArt = {
  src: string;
  alt?: string;
  focus?: [number, number];
  /** An artwork with nudity, and the picture shown when the reader hides it. */
  nudity?: true;
  swap?: SwapFields;
};

/**
 * A hub row's sketch medallion (Rob, 2026-12-08: "can get some sketches for
 * the categories there"), a stand-in that follows the AI art setting: with it
 * off, the row's own icon shows instead.
 */
function HubMedallion({
  sketch,
  icon: Icon,
}: {
  sketch: string;
  icon: LucideIcon;
}) {
  return (
    <span
      aria-hidden
      className="relative size-11 shrink-0 rounded-full p-[1.5px]"
      style={{ background: "var(--medallion-canvas)" }}
    >
      <Image
        src={`/art/portraits/placeholder-hub-${sketch}-medallion.webp`}
        alt=""
        width={44}
        height={44}
        sizes="44px"
        className="block size-full rounded-full object-cover"
      />
      <span
        data-ai-art-icon
        className="absolute inset-0 items-center justify-center rounded-full border border-rule-strong bg-surface text-ink-muted"
      >
        <Icon className="size-5" strokeWidth={1.5} />
      </span>
    </span>
  );
}

/** Whether this browser holds an account session (accounts on only). */
function useSignedIn(): boolean {
  return useSyncExternalStore(
    (on) => {
      const onStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === SESSION_KEY) on();
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    },
    () => {
      try {
        return localStorage.getItem(SESSION_KEY) !== null;
      } catch {
        return false;
      }
    },
    () => true,
  );
}

/**
 * The one offer to save progress to an account (account-save-offer, mock A):
 * an inline note under the reader's name, never over the page. Not now and
 * Sign in each hide it for good (lib/account/offer.ts); the Account section
 * in Settings stays.
 */
function SaveOffer({
  j,
  calm,
  awards,
}: {
  j: Journey;
  calm: boolean;
  /** The usage awards My Journey shows, beside the rule-based ones. */
  awards: number;
}) {
  const signedIn = useSignedIn();
  const signInHere = useSignInHere();
  const show =
    calm &&
    shouldOfferAccount({
      available: signInHere,
      signedIn,
      awardsEarned: j.earned.length + awards,
      chaptersRead: j.bible.reduce((n, b) => n + b.chaptersRead, 0),
      seen: j.progress.seen,
    });
  if (!show) return null;
  const answer = () => markSeen([ACCOUNT_OFFER_KEY]);
  return (
    <aside
      aria-labelledby="save-offer-title"
      className={cn(
        PANEL_INSET,
        "mt-(--space-7) grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-(--space-4) gap-y-(--space-3) px-(--space-5) py-(--space-4) sm:grid-cols-[auto_minmax(0,1fr)_auto]",
      )}
    >
      <HubMedallion sketch="settings" icon={Settings2} />
      <div className="min-w-0">
        <h2
          id="save-offer-title"
          className="font-reading text-xl leading-tight text-ink"
        >
          Save your progress
        </h2>
        <p className="mt-0.5 font-ui text-sm text-ink-muted">
          Keep it on every device. Sign in and your cards, chapters and notes go
          with you.
        </p>
      </div>
      <div className="col-start-2 -ml-3 flex items-center gap-2 sm:col-start-3 sm:ml-0">
        <Button variant="quiet" onClick={answer}>
          Not now
        </Button>
        {/* A link, not a button: the offer stays quieter than Continue
            reading (Rob, 2026-12-28, number 2 of the two he was shown). */}
        <Link
          href="/journey/settings#account"
          onClick={answer}
          className={QUIET_LINK}
        >
          Sign in
        </Link>
      </div>
    </aside>
  );
}

function HubRow({
  href,
  icon: Icon,
  title,
  detail,
  badge,
  sketch,
  children,
}: {
  href: string;
  icon: LucideIcon;
  /** A placeholder-hub-<sketch> medallion in place of the bare icon. */
  sketch?: string;
  title: string;
  detail: string;
  badge?: number;
  children?: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex min-h-16 items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:px-6"
      >
        {sketch ? (
          <HubMedallion sketch={sketch} icon={Icon} />
        ) : (
          <span
            aria-hidden
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-rule-strong bg-surface text-ink-muted shadow-[inset_0_0_0_3px_var(--color-surface-raised),inset_0_0_0_4px_var(--color-rule)]"
          >
            <Icon className="size-5" strokeWidth={1.5} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-reading text-xl leading-tight">
            {title}
            {badge !== undefined && (
              <span className="inline-flex min-w-6 items-center justify-center rounded-pill bg-ink px-1.5 font-ui text-xs leading-6 text-on-ink tabular-nums">
                {badge}
              </span>
            )}
          </span>
          <span className="mt-0.5 block font-ui text-sm text-ink-muted">
            {detail}
          </span>
        </span>
        {children && (
          <span aria-hidden className="hidden shrink-0 -space-x-2 sm:flex">
            {children}
          </span>
        )}
        <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-muted" />
      </Link>
    </li>
  );
}

function FaceThumb({ src }: { src: string }) {
  return (
    <span className="relative size-10 overflow-hidden rounded-full bg-surface-raised ring-2 ring-surface-raised">
      <Image src={src} alt="" fill sizes="40px" className="object-cover" />
    </span>
  );
}

/* ---------- where you are ---------- */

/* ---------- the road ---------- */

/* ---------- cards ---------- */

function Cards({
  j,
  faces,
  backs,
}: {
  j: Journey;
  faces: CardFaceDisplay[];
  backs: Record<string, CardBackView>;
}) {
  if (faces.length === 0) return null;
  const standing = new Map(j.cards.map((c) => [c.idea, c]));
  const n = j.collectedCount;
  return (
    <section aria-labelledby="cards">
      <RuledHeading id="cards">Cards</RuledHeading>
      <p className="mt-6 max-w-2xl font-ui">
        {n === 0
          ? "Read every page of a key idea to collect its card."
          : n === 1
            ? "You've collected your first card."
            : `You've collected ${n} cards.`}{" "}
        <span className="text-ink-muted">
          Open a deck to see its cards. Each review you come through gilds a
          card&apos;s edge a little more.
        </span>
      </p>
      <div className="mt-8">
        <DeckShelf
          faces={faces}
          backs={backs}
          standing={standing}
          levels={j.deckLevels}
        />
      </div>
    </section>
  );
}

/* ---------- books ---------- */

/* ---------- streak ---------- */

const DAY_LETTER = ["S", "M", "T", "W", "T", "F", "S"];

/**
 * The streak beside the hub's title (Rob, 2026-12-07): the count, the last
 * seven days with a run of active days joined into a chain and today ringed
 * in gold, the longest run, and the progress file (save, load) as a footer.
 */
function StreakBadge({ j }: { j: Journey }) {
  const active = new Set(j.days);
  const days: Day[] = Array.from({ length: 7 }, (_, i) =>
    addDays(j.today, i - 6),
  );
  const n = j.streak.current;
  const on = days.map((d) => active.has(d));
  const FOOT =
    "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 text-xs text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";
  return (
    <aside
      aria-label="Streak and progress file"
      className={cn(PANEL_RAISED, "w-64 shrink-0 overflow-hidden font-ui")}
    >
      <div className="px-4 pt-3 pb-3">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2">
            <Flame
              aria-hidden
              className={cn("size-6", n > 0 ? "text-gilt" : "text-ink-muted")}
            />
            <span className="font-reading text-3xl leading-none tabular-nums">
              {n}
            </span>
            <span className="text-sm leading-tight text-ink-muted">
              {n === 1 ? "day" : "days"}
              <br />
              in a row
            </span>
          </p>
          <p className="text-right text-xs leading-tight text-ink-muted">
            Best
            <span className="block font-reading text-lg text-ink tabular-nums">
              {j.streak.longest}
            </span>
          </p>
        </div>
        <ol
          aria-label={`The last seven days: active on ${on.filter(Boolean).length}`}
          className="mt-3 grid grid-cols-7"
        >
          {days.map((d, i) => {
            const today = i === 6;
            return (
              <li
                key={d}
                aria-hidden
                data-tip={d}
                className="relative flex flex-col items-center gap-1"
              >
                {on[i] && i > 0 && on[i - 1] && (
                  <span className="absolute top-[0.4375rem] right-1/2 left-0 h-1 bg-ink" />
                )}
                {on[i] && i < 6 && on[i + 1] && (
                  <span className="absolute top-[0.4375rem] right-0 left-1/2 h-1 bg-ink" />
                )}
                <span
                  className={cn(
                    "relative size-[1.125rem] rounded-full border-2",
                    on[i]
                      ? "border-ink bg-ink"
                      : "border-rule bg-surface-raised",
                    today &&
                      "ring-2 ring-gilt ring-offset-2 ring-offset-surface-raised",
                  )}
                />
                <span
                  className={cn(
                    "text-[0.625rem]",
                    today ? "font-semibold text-ink" : "text-ink-muted",
                  )}
                >
                  {DAY_LETTER[new Date(`${d}T12:00:00`).getDay()]}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="flex divide-x divide-rule border-t border-rule">
        <button type="button" onClick={downloadProgress} className={FOOT}>
          <Download aria-hidden className="size-3.5" />
          Download
        </button>
        <Link href="/journey/settings#your-data" className={FOOT}>
          <Upload aria-hidden className="size-3.5" />
          Load
        </Link>
      </div>
    </aside>
  );
}

/* ---------- awards ---------- */

const isBookmark = (a: Award) =>
  a.rule.type === "bible-book" || a.rule.type === "bible-arc";

/** On the title's line where there is room, under it on a phone. Its words are
 * part of the target, 44px tall (awards-hide-unearned). */
function HideUnearnedSwitch() {
  return (
    <label className="mt-2 mb-(--space-5) flex min-h-11 cursor-pointer items-center justify-between gap-4 font-ui text-base sm:-mt-11 sm:mb-(--space-6) sm:ml-auto sm:w-fit">
      Hide awards not earned yet
      <SwitchButton checked={useHideUnearned()} onChange={setHideUnearned} />
    </label>
  );
}

/**
 * The awards: the Bible's own (awards-look; Rob, 2026-12-28), then the
 * decks' (deck-sets-by-section, deck-awards), then the habits (UsageAwards). A single book's, path's or deck's award shows on it instead.
 */
function Awards({
  j,
  data,
  paths,
  backs,
}: {
  j: Journey;
  data: JourneyData;
  paths: PathInfo[];
  backs: Record<string, CardBackView>;
}) {
  const sets = deckSets(data.catalog, j.cards);
  const hideUnearned = useHideUnearned();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-(--space-7)">
      <section aria-labelledby="bible-awards">
        <RuledHeading id="bible-awards">The Bible</RuledHeading>
        <div className="mt-6">
          <BibleAwards
            panel={biblePanel(j, paths)}
            tests={j.facts.testamentTests}
            hideUnearned={hideUnearned}
          />
        </div>
      </section>
      <section aria-labelledby="deck-awards">
        <RuledHeading id="deck-awards">Decks</RuledHeading>
        <div className="mt-6">
          <DeckSets
            sets={sets}
            awards={deckAwards(sets, j.deckLevels)}
            backs={backs}
            hideUnearned={hideUnearned}
          />
        </div>
      </section>
      <section aria-labelledby="habits">
        <RuledHeading id="habits">Habits</RuledHeading>
        <div className="mt-6">
          <UsageAwards
            counts={usageCounts(j.progress, j.facts.longestStreak)}
            hideUnearned={hideUnearned}
          />
        </div>
      </section>
    </div>
  );
}

/* ---------- notes and highlights ---------- */

/** "3 notes · 5 highlights · 1 saved", or a nudge when there are none. */
/** The journal row's line: what it holds, or how to start it. */
function journalDetail(progress: ProgressState) {
  const marks = liveMarks(progress);
  const reflections = progress.reflections.filter((r) => r.text.trim()).length;
  const answers = progress.answers.length;
  if (!marks.length && !reflections && !answers)
    return "Your notes, highlights, reflections and answers";
  const notes = marks.filter((m) => m.note).length;
  const lit = marks.filter((m) => m.tone).length;
  const saved = marks.filter((m) => !m.note && !m.tone).length;
  const n = (k: number, one: string, many = `${one}s`) =>
    k > 0 && `${k.toLocaleString()} ${k === 1 ? one : many}`;
  return [
    n(notes, "note"),
    n(lit, "highlight"),
    saved > 0 && `${saved} saved`,
    n(reflections, "reflection"),
    n(answers, "answer"),
  ]
    .filter(Boolean)
    .join(" · ");
}

/* ---------- bookmarks ---------- */

type BookShelf = {
  book: BibleBookProgress;
  info: (typeof BOOKS)[number];
  /** The stamp: every chapter read; a closing reflection is optional. */
  award?: Award;
  arcs: Award[];
};

/**
 * The books of the Bible, each with one award that grows. Its deck of
 * key-idea cards comes into colour as the book's ideas are read; reading
 * every chapter earns its stamp, and a closing reflection, optional, adds
 * Explorer plus's small diamond. Long books also mark their arcs. One
 * sideways row per section of the Bible, as on the Read shelf.
 */
function Bookmarks({ j, data }: { j: Journey; data: JourneyData }) {
  const marks = data.awards.filter(isBookmark);
  if (marks.length === 0) return null;
  const earned = new Set(j.earned.map((a) => a.id));
  const shelf: BookShelf[] = BOOKS.map((info) => {
    const id = bookSlug(info);
    const of = data.awards.filter(
      (a) => "book" in a.rule && a.rule.book === id,
    );
    return {
      info,
      book: j.bible.find((b) => b.id === id)!,
      award: of.find((a) => a.rule.type === "bible-book"),
      arcs: of.filter((a) => a.rule.type === "bible-arc"),
    };
  }).filter((s) => s.award || s.arcs.length > 0);
  const got = (s: BookShelf) => !!s.award && earned.has(s.award.id);
  const done = shelf.filter(got).length;
  const sections = bySection(shelf, (s) => s.info.osis);
  return (
    <section aria-labelledby="bookmarks">
      <RuledHeading id="bookmarks">Books of the Bible</RuledHeading>
      <p className="mt-4 max-w-prose font-ui text-sm text-ink-muted">
        Read a whole book in the Bible reader and write a short closing
        reflection, and its stamp is yours. In Scholar mode the book test earns
        a bronze, silver or gold seal. Open a book to see every chapter, what
        you have read and how each chapter quiz went.{" "}
        {done > 0 && `${done} of ${shelf.length} books read.`}
      </p>
      <div className="mt-6 space-y-8">
        {sections.map((g) => (
          <div key={g.id} role="group" aria-label={g.label}>
            <h3 className="flex items-baseline gap-3 font-ui">
              <span className="text-sm font-semibold">{g.label}</span>
              <span className="text-xs text-ink-muted tabular-nums">
                {g.books.filter(got).length} of {g.books.length} read
              </span>
            </h3>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-8">
              {g.books.map((s) => (
                <ShelfBook
                  key={s.book.id}
                  s={s}
                  j={j}
                  data={data}
                  earned={earned}
                />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * A book of the Bible on the shelf (Rob, 2026-12-12): its leather cover, with
 * its stamp or seal at the corner once begun, that opens onto every chapter.
 */
/** Each book leans a little its own way, the same every visit. */
const lean = (osis: string) => {
  let h = 0;
  for (const c of osis) h = (h * 31 + c.charCodeAt(0)) % 997;
  return ((h % 9) - 4) * 0.6;
};

function ShelfBook({
  s,
  j,
  data,
  earned,
}: {
  s: BookShelf;
  j: Journey;
  data: JourneyData;
  earned: Set<string>;
}) {
  const { award, book, info } = s;
  const gotMark = !!award && earned.has(award.id);
  const test = j.facts.bookTests?.get(book.id);
  return (
    <li className="relative flex w-[104px] flex-col items-center text-center">
      <JourneyBook
        j={j}
        data={data}
        book={book.id}
        width={98}
        tilt={lean(info.osis)}
      />
      <p className="mt-3 font-reading text-sm leading-tight">{info.name}</p>
      <p className="mt-0.5 font-ui text-xs text-ink-muted tabular-nums">
        {gotMark
          ? test?.tier
            ? `${TIER_LABEL[test.tier]} seal`
            : "Stamped"
          : `${book.chaptersRead} of ${book.chaptersTotal}`}
      </p>
    </li>
  );
}

/* ---------- export and import ---------- */

type Pending = Extract<ImportResult, { ok: true }>;

/** Saves this browser's progress as a dated JSON file. */
function downloadProgress() {
  const now = Date.now();
  const blob = new Blob([exportProgress(now)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `myrtle-progress-${localDay(now)}.json`;
  a.click();
  // Some browsers start the download after click() returns: revoking at
  // once can cancel it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** One group of settings on the Settings page, as a card. */
function settingsSections(account: boolean): Array<[string, string]> {
  return [
    // Only while sign-in shows here (account-signin, account-invite-codes),
    // and the band holds the progress file (account-band-top).
    ...(account ? [["account", "Account"] as [string, string]] : []),
    ["appearance", "Appearance"],
    ["reading", "Reading"],
    ["narration", "Narration"],
    ["art", "Art"],
    ["questions", "Questions"],
    ...(account
      ? []
      : [["your-data", "Your progress file"] as [string, string]]),
  ];
}

function SettingsPanel({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className={cn(CARD, "scroll-mt-(--space-6) py-(--space-4)")}
    >
      <h2 id={`${id}-h`} className="type-ui-heading text-ink">
        {title}
      </h2>
      <div className="mt-(--space-2)">{children}</div>
    </section>
  );
}

/** Where an import stands: the file asked about, and what was last said. */
function useHeldFile() {
  const [pending, setPending] = useState<Pending | null>(null);
  // Replace asks twice: it removes this browser's progress.
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [message, setMessage] = useState<{
    error: boolean;
    text: string;
    undo?: boolean;
  } | null>(null);
  return {
    pending,
    setPending,
    confirmReplace,
    setConfirmReplace,
    message,
    setMessage,
  };
}
type HeldFile = ReturnType<typeof useHeldFile>;

/** The progress file in its own card, while accounts are off. */
function ProgressFileCard({ data }: { data: JourneyData }) {
  return <YourData data={data} held={useHeldFile()} />;
}

/** A quiet link, 44px to tap: the band's progress file, the offer's Sign in. */
const QUIET_LINK =
  "link-underline inline-flex min-h-11 cursor-pointer items-center gap-(--space-2) type-ui-label text-ink focus-visible:outline-2 focus-visible:outline-focus";

/** The Account band, with the reader's portrait and the file at its foot. */
function AccountBand({ j, data }: { j: Journey; data: JourneyData }) {
  const portrait = usePortrait(levelStanding(j.xp.total).level);
  const stored = useSignedIn();
  // Held here, over the signed-in and signed-out bands, so signing out
  // doesn't lose an import's Undo.
  const held = useHeldFile();
  return (
    <AccountPanel
      portrait={portrait}
      stored={stored}
      file={(signedIn) => (
        <YourData data={data} held={held} band={signedIn ? "in" : "out"} />
      )}
    />
  );
}

/**
 * The progress file: its own card, or the Account band's foot (`band`), two
 * quiet links there instead of two pills.
 */
function YourData({
  data,
  held,
  band,
}: {
  data: JourneyData;
  held: HeldFile;
  band?: "in" | "out";
}) {
  const input = useRef<HTMLInputElement>(null);
  const {
    pending,
    setPending,
    confirmReplace,
    setConfirmReplace,
    message,
    setMessage,
  } = held;

  function download() {
    downloadProgress();
    setMessage({ error: false, text: "Your progress file is downloading." });
  }

  async function choose(file: File | undefined) {
    if (!file) return;
    setPending(null);
    setConfirmReplace(false);
    if (input.current) input.current.value = "";
    // Checked before reading, so a huge file is never loaded.
    if (file.size > MAX_IMPORT_BYTES) {
      setMessage({
        error: true,
        text: "This file is too large to be a progress file.",
      });
      return;
    }
    const r = parseImportFile(await file.text());
    if (!r.ok) setMessage({ error: true, text: r.error });
    else {
      setMessage(null);
      setPending(r);
    }
  }

  function apply(mode: "combine" | "replace") {
    if (!pending) return;
    const outcome: ImportOutcome =
      mode === "combine"
        ? combineProgress(pending.state)
        : replaceProgress(pending.state);
    setConfirmReplace(false);
    if (outcome === "no-room") {
      setPending(null);
      setMessage({
        error: true,
        text: "There isn't room in this browser to keep a copy of your progress before importing, so nothing was imported. Download my progress first, then try again.",
      });
      return;
    }
    // What the imported file had already reached isn't celebrated again.
    const s = getProgress();
    const today = localDay(Date.now());
    const sum = journeySummary(
      s,
      data.catalog,
      data.stations,
      data.awards,
      today,
    );
    markSeen([
      ...reachedKeys(sum, data.stations),
      ...allWovenKeys(s, data.catalog),
    ]);
    setPending(null);
    setMessage(
      outcome === "not-saved"
        ? {
            error: true,
            text: "This browser wouldn't save the imported progress (its storage may be full or blocked). It lasts until you close this page.",
            undo: true,
          }
        : {
            error: false,
            text:
              mode === "combine"
                ? "Imported. The file's progress was added to this browser's."
                : "Imported. This browser now has the file's progress.",
            undo: true,
          },
    );
  }

  function undo() {
    const out = undoImport();
    setMessage(
      out === "undone"
        ? {
            error: false,
            text: "Import undone. This browser has its progress from before.",
          }
        : out === "changed"
          ? {
              error: true,
              text: "Your progress has changed since the import, so it can't be undone without losing that.",
            }
          : out === "not-saved"
            ? {
                error: true,
                text: "This browser couldn't save the progress from before, so it lasts only until you close this page. Download your progress to keep it.",
              }
            : { error: true, text: "There's no import to undo." },
    );
  }

  const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;

  const picker = (
    <input
      ref={input}
      type="file"
      accept="application/json,.json"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => void choose(e.target.files?.[0])}
    />
  );
  const rest = (
    <>
      {pending && (
        <div
          role="region"
          aria-label="Confirm import"
          className={cn(PANEL_RAISED, "mt-5 p-5")}
        >
          <p className="font-semibold">Import this file?</p>
          <p className="mt-1 text-sm">
            It has {plural(pending.counts.reads, "read", "reads")} and{" "}
            {plural(pending.counts.answers, "quiz answer", "quiz answers")}
            {pending.exportedAt &&
              `, saved ${new Date(pending.exportedAt).toLocaleDateString()}`}
            .
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Combine keeps everything from both. Replace removes this
            browser&apos;s progress first.
          </p>
          {confirmReplace ? (
            <>
              <p className="mt-3 text-sm font-semibold">
                Replace removes everything this browser has: your reading,
                answers, notes and awards here. Replace it with the file&apos;s
                progress?
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button onClick={() => apply("replace")}>Yes, replace</Button>
                <Button
                  variant="secondary"
                  onClick={() => setConfirmReplace(false)}
                >
                  Back
                </Button>
              </div>
            </>
          ) : (
            <div className="mt-4 flex flex-wrap gap-3">
              <Button onClick={() => apply("combine")}>Combine</Button>
              <Button
                variant="secondary"
                onClick={() => setConfirmReplace(true)}
              >
                Replace
              </Button>
              <Button variant="secondary" onClick={() => setPending(null)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}

      <p
        role={message?.error ? "alert" : "status"}
        className={cn(
          "text-sm",
          (!band || message) && "mt-4",
          message?.error && "font-semibold",
        )}
      >
        {message?.text}
        {message?.undo && (
          <>
            {" "}
            <button
              type="button"
              onClick={undo}
              className="link-underline font-semibold text-ink"
            >
              Undo import
            </button>
          </>
        )}
      </p>
    </>
  );

  if (band)
    return (
      <div
        id="your-data"
        role="group"
        aria-label="Your progress file"
        className={BAND_FOOT}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-(--space-5) gap-y-(--space-2)">
          <p className="max-w-[30rem] type-ui-body text-ink-muted">
            {band === "in"
              ? "You can keep a copy of your progress in a file too."
              : "No account? Keep your progress in a file instead."}
          </p>
          <div className="-mb-(--space-3) flex flex-wrap gap-x-(--space-5) sm:-my-(--space-3)">
            <button type="button" onClick={download} className={QUIET_LINK}>
              <Download aria-hidden className="size-4 text-ink-muted" />
              Download my progress
            </button>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className={QUIET_LINK}
            >
              <Upload aria-hidden className="size-4 text-ink-muted" />
              Import a progress file
            </button>
            {picker}
          </div>
        </div>
        {rest}
      </div>
    );

  return (
    <section
      id="your-data"
      aria-labelledby="your-data-h"
      className={cn(CARD, "scroll-mt-(--space-6) py-(--space-4)")}
    >
      <h2 id="your-data-h" className="type-ui-heading text-ink">
        Your progress file
      </h2>
      <div className="mt-(--space-3) font-ui">
        <p className="text-sm leading-relaxed text-ink-muted">
          Your progress lives only in this browser. Download a copy to keep it
          safe or to move it to another device, then import it there.
        </p>
        {/* Side by side; on a phone the section's heading carries
            "progress file", so the pair says just Download and Import
            (settings-phone-tidy). One span per label, so the button's
            icon gap never opens between its words; wraps only when even
            the short pair can't fit (a very large text size). */}
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={download}>
            <span>
              Download<span className="hidden sm:inline"> my progress</span>
            </span>
          </Button>
          <Button variant="secondary" onClick={() => input.current?.click()}>
            <span>
              Import<span className="hidden sm:inline"> a progress file</span>
            </span>
          </Button>
          {picker}
        </div>

        {rest}
      </div>
    </section>
  );
}
