import type { ReactNode } from "react";
import Image from "@/components/myrtle/media-image";
import { CardBack } from "@/components/myrtle/card-back";
import {
  AWARD,
  AWARD_NAME,
  AWARD_PANEL,
  FAINT_CARD,
  EARNED_WIDE,
  ONE_LEFT,
  awardsClass,
  earnedNameLines,
  NOTHING_EARNED,
  NOTHING_EARNED_LINE,
  ROW,
  sectionNameLines,
} from "@/components/progress/award-row";
import { cn } from "@/lib/cn";
import type { CardBackView } from "@/lib/content/card-back";
import {
  DECK_LEVELS,
  deckAwardsEarned,
  reached,
  type DeckAward,
  type DeckLevel,
} from "@/lib/progress/deck-awards";
import {
  deckSetsEarned,
  fanDecks,
  type DeckSet,
  type SetDeck,
} from "@/lib/progress/deck-sets";
import { PANEL_RAISED } from "@/lib/ui";
import { TierLine } from "./tier-mark";

type LevelWords = {
  name: string;
  /** What it takes, for a testament's decks and for all 66. */
  testament: string;
  /** The same before it is earned, where the words would read as done. */
  ahead?: string;
  whole: string;
  /** The same as the next thing to do, in the row's standing line. */
  next: string;
};

const LEVEL: Record<DeckLevel, LevelWords> = {
  stamp: {
    name: "Every card",
    testament: "All collected",
    ahead: "Collect them all",
    whole: "Both testaments",
    next: "every card",
  },
  bronze: {
    name: "Bronze",
    testament: "80% answered right",
    whole: "Bronze in both",
    next: "80% answered right",
  },
  silver: {
    name: "Silver",
    testament: "90% answered right",
    whole: "Silver in both",
    next: "90% answered right",
  },
  gold: {
    name: "Gold",
    testament: "Every answer right",
    whole: "Gold in both",
    next: "every answer right",
  },
};

/** "Bronze. Next: 90% answered right in every deck, 12 of 27 so far". */
function standing({ level, next, decks }: DeckAward) {
  return [
    level ? `${LEVEL[level].name}.` : "Not earned yet.",
    next
      ? `Next: ${LEVEL[next.level].next} in every deck${next.there ? `, ${next.there} of ${decks} so far` : ""}`
      : "Every level earned",
  ].join(" ");
}

/**
 * The Awards page's Decks panel (deck-sets-by-section, mock A, and
 * deck-awards; Rob, 2026-12-28), apart from the reading awards and laid out as
 * the Bible panel is, hardest first: all 66 decks, then each testament's by how
 * far they have climbed, with a set of decks for each of its sections.
 * Everything is drawn as cards, fanned face down, never as a stamp; what is to
 * come is faint, or left out with `hideUnearned` (awards-hide-unearned). Only the levels wear diamonds: a set has no tiers.
 */
export function DeckSets({
  sets,
  awards,
  backs,
  hideUnearned = false,
}: {
  sets: readonly DeckSet[];
  awards: readonly DeckAward[];
  backs: Record<string, CardBackView>;
  hideUnearned?: boolean;
}) {
  const rows = awards
    .map((a) => ({
      a,
      levels: DECK_LEVELS.filter((l) => !hideUnearned || reached(a, l)),
      mine: sets.filter(
        (s) => s.testament === a.id && (!hideUnearned || s.earned),
      ),
      all: sets.filter((s) => s.testament === a.id).length,
    }))
    .filter(({ levels, mine }) => levels.length > 0 || mine.length > 0);
  return (
    <div className={cn(PANEL_RAISED, AWARD_PANEL)}>
      <p className="text-right font-ui text-sm text-ink-muted tabular-nums">
        {deckSetsEarned(sets) + deckAwardsEarned(awards)} of{" "}
        {sets.length + awards.length * DECK_LEVELS.length} earned
      </p>
      <p className="mt-1 max-w-2xl font-ui text-sm text-ink-muted">
        Collect every card in a deck, then answer its questions right to raise
        it to bronze, silver and gold. A testament stands where its lowest deck
        does.
      </p>
      {rows.length === 0 && (
        <p className={NOTHING_EARNED_LINE}>{NOTHING_EARNED}</p>
      )}
      <ul className="mt-2 divide-y divide-rule">
        {rows.map(({ a, levels, mine, all }) => (
          <li
            key={a.id}
            className={cn(ROW, levels.length + mine.length === 1 && ONE_LEFT)}
          >
            <div>
              <h3
                className={
                  a.id === "whole" ? "type-headline-m" : "type-headline-s"
                }
              >
                {a.name}
              </h3>
              <p className="font-ui text-xs text-ink-muted tabular-nums">
                {a.decks} decks, {a.cards} cards
              </p>
              <p className="mt-1 font-ui text-xs text-ink-muted tabular-nums">
                {levels.length
                  ? standing(a)
                  : `${mine.length} ${mine.length === 1 ? "set" : "sets"} complete`}
              </p>
            </div>
            {levels.length > 0 && (
              <ul
                // so the keyboard can reach a row that swipes, in Safari too
                tabIndex={0}
                aria-label={`${a.name}, ${hideUnearned ? "deck awards earned" : "four deck awards"}`}
                className={cn(
                  awardsClass(levels.length, DECK_LEVELS.length, "grid-cols-4"),
                  a.id === "whole" &&
                    levels.length < DECK_LEVELS.length &&
                    EARNED_WIDE,
                )}
              >
                {levels.map((l) => (
                  <LevelItem key={l} award={a} level={l} backs={backs} />
                ))}
              </ul>
            )}
            {mine.length > 0 && (
              <Sets
                name={a.name}
                sets={mine}
                backs={backs}
                total={all}
                headed={levels.length > 0}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LevelItem({
  award,
  level,
  backs,
}: {
  award: DeckAward;
  level: DeckLevel;
  backs: Record<string, CardBackView>;
}) {
  const has = reached(award, level);
  const words = LEVEL[level];
  const whole = award.id === "whole";
  return (
    <li className={AWARD}>
      <Fan
        label={`${award.name} decks, ${words.name.toLowerCase()}${has ? "" : ", not yet"}`}
        decks={award.fan.map((book) => ({ book, complete: has }))}
        backs={backs}
        width={whole ? 92 : CARD}
        // a narrow panel's fans are all one size, or the larger ones touch
        className={whole ? "@max-5xl:scale-[0.825]" : undefined}
      />
      <TierLine won={level} earned={has} />
      <span className={cn(AWARD_NAME, !has && "text-ink-muted")}>
        {words.name}
      </span>
      <span className="font-ui text-xs text-ink-muted">
        {whole ? words.whole : (!has && words.ahead) || words.testament}
      </span>
    </li>
  );
}

/** A testament's sets, under its levels: the same two columns. */
function Sets({
  name,
  sets,
  backs,
  total,
  headed,
}: {
  name: string;
  sets: readonly DeckSet[];
  backs: Record<string, CardBackView>;
  /** How many the testament has, shown or not. */
  total: number;
  /** Under the levels they need a heading; alone they stand beside the name. */
  headed: boolean;
}) {
  return (
    <>
      {headed && (
        <div className="mt-(--space-3)">
          <h4 className="font-ui text-sm font-medium">Its sets</h4>
          <p className="font-ui text-xs text-ink-muted">
            Complete when you hold every card in every one of a set&apos;s decks
          </p>
        </div>
      )}
      <ul
        tabIndex={0}
        aria-label={`${name}, deck sets`}
        className={cn(
          awardsClass(
            sets.length,
            total,
            total > 3 ? "grid-cols-6" : "grid-cols-3",
          ),
          headed && "@5xl:mt-(--space-3)",
        )}
      >
        {sets.map((s) => (
          <li key={s.id} className={AWARD}>
            <Fan
              label={
                s.earned
                  ? `${s.name}, set complete`
                  : `${s.name}, ${s.complete || "no"} ${s.complete === 1 ? "deck" : "decks"} complete`
              }
              decks={fanDecks(s)}
              backs={backs}
            />
            <span
              className={cn(
                AWARD_NAME,
                sets.length === total
                  ? sectionNameLines(total)
                  : earnedNameLines(sets.map((x) => x.name)),
                !s.complete && "text-ink-muted",
              )}
            >
              {s.name}
            </span>
            {/* two lines, so a row's counts don't run together */}
            <span
              className={cn(
                "font-ui text-xs tabular-nums",
                !s.earned && "text-ink-muted",
              )}
            >
              {s.earned
                ? `All ${s.decks.length} decks complete`
                : `${s.complete} of ${s.decks.length} decks`}
            </span>
            <span className="-mt-(--space-1) font-ui text-xs text-ink-muted tabular-nums">
              {s.cards} cards
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

const CARD = 76;
/** The paintings are landscape, cropped to a standing card: fetched wide
 * enough for the card's height, or they blur. */
const sizesFor = (width: number) => `${Math.round(width * 2.2)}px`;
/** Each card's lean, the front one first. */
const LEAN = [0, -6, 6, -12, 12];

/** Cards fanned: one book's back in front, up to four more behind. */
function Fan({
  label,
  decks,
  backs,
  width = CARD,
  className,
}: {
  label: string;
  /** The front one first; one not complete is faint. */
  decks: readonly Pick<SetDeck, "book" | "complete">[];
  backs: Record<string, CardBackView>;
  width?: number;
  className?: string;
}) {
  const cards = decks.map((deck, i): ReactNode => {
    const back = backs[deck.book];
    return (
      <span
        key={deck.book}
        // solid behind, so a faint card doesn't show the one under it
        className="absolute inset-0 origin-[50%_110%] overflow-hidden rounded-sm bg-surface-raised"
        style={{ transform: `rotate(${LEAN[i]}deg)` }}
      >
        <span
          className={cn("absolute inset-0 block", !deck.complete && FAINT_CARD)}
        >
          {back && i === 0 ? (
            <CardBack
              back={back}
              width={width}
              sizes={sizesFor(width)}
              scrim={false}
              // ink turns pale in the dark theme: stay dark while it loads
              className="rounded-none border-0 shadow-none ink:bg-surface-sunken"
            />
          ) : (
            back?.painting && (
              // only its edge shows, so its painting is enough
              <Image
                src={back.painting.src}
                alt=""
                fill
                sizes={sizesFor(width)}
                className="object-cover"
              />
            )
          )}
        </span>
        <span
          className={cn(
            "absolute inset-0 rounded-sm border border-rule",
            !deck.complete && "ink:border-rule-strong",
          )}
        />
      </span>
    );
  });
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "relative mx-auto mt-3.5 mb-3 block aspect-[5/7]",
        className,
      )}
      style={{ width }}
    >
      {cards.reverse()}
    </span>
  );
}
