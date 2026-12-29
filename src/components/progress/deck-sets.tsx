import type { ReactNode } from "react";
import Image from "@/components/myrtle/media-image";
import { CardBack } from "@/components/myrtle/card-back";
import {
  AWARD,
  AWARD_NAME,
  AWARD_PANEL,
  AWARDS,
  FAINT,
  ROW,
  sectionNameLines,
} from "@/components/progress/award-row";
import type { Testament } from "@/lib/bible/books";
import { cn } from "@/lib/cn";
import type { CardBackView } from "@/lib/content/card-back";
import {
  deckSetsEarned,
  fanDecks,
  type DeckSet,
} from "@/lib/progress/deck-sets";
import { TESTAMENT_NAME } from "@/lib/progress/testament-test";
import { PANEL_RAISED } from "@/lib/ui";

const TESTAMENTS: readonly Testament[] = ["NT", "OT"];

/**
 * The Awards page's Decks panel (deck-sets-by-section, mock A; Rob,
 * 2026-12-28): a set of decks for each section of the Bible, apart from the
 * reading awards. A set is drawn as its cards, fanned face down, never as a
 * stamp; the decks still to complete are faint. The New Testament comes first,
 * as in the Bible panel.
 */
export function DeckSets({
  sets,
  backs,
}: {
  sets: readonly DeckSet[];
  backs: Record<string, CardBackView>;
}) {
  return (
    <div className={cn(PANEL_RAISED, AWARD_PANEL)}>
      <p className="text-right font-ui text-sm text-ink-muted tabular-nums">
        {deckSetsEarned(sets)} of {sets.length} sets complete
      </p>
      <p className="mt-1 font-ui text-sm text-ink-muted">
        A set is complete when you hold every card in every one of its decks.
      </p>
      <ul className="mt-2 divide-y divide-rule">
        {TESTAMENTS.map((t) => (
          <SetRow
            key={t}
            name={TESTAMENT_NAME[t]}
            sets={sets.filter((s) => s.testament === t)}
            backs={backs}
          />
        ))}
      </ul>
    </div>
  );
}

function SetRow({
  name,
  sets,
  backs,
}: {
  name: string;
  sets: readonly DeckSet[];
  backs: Record<string, CardBackView>;
}) {
  const done = sets.filter((s) => s.earned);
  const decks = sets.reduce((n, s) => n + s.decks.length, 0);
  const cards = sets.reduce((n, s) => n + s.cards, 0);
  return (
    <li className={ROW}>
      <div>
        <h3 className="type-headline-s">{name}</h3>
        <p className="font-ui text-xs text-ink-muted tabular-nums">
          {sets.length} sets, {decks} decks, {cards} cards
        </p>
        {done.length > 0 && (
          <p className="mt-1 font-ui text-xs text-ink-muted tabular-nums">
            {done.length === 1
              ? `${done[0].name} is complete`
              : `${done.length} sets are complete`}
          </p>
        )}
      </div>
      <ul
        // so the keyboard can reach a row that swipes, in Safari too
        tabIndex={0}
        aria-label={`${name}, deck sets`}
        className={cn(AWARDS, sets.length > 3 ? "grid-cols-6" : "grid-cols-3")}
      >
        {sets.map((s) => (
          <li key={s.id} className={AWARD}>
            <Fan set={s} backs={backs} />
            <span
              className={cn(
                AWARD_NAME,
                sectionNameLines(sets.length),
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
    </li>
  );
}

const CARD = 76;
/** The paintings are landscape, cropped to a standing card: fetched wide
 * enough for the card's height, or they blur. */
const SIZES = `${Math.round(CARD * 2.2)}px`;
/** Each card's lean, the front one first. */
const LEAN = [0, -6, 6, -12, 12];

/** A set's cards, fanned: one book's back in front, four more behind. */
function Fan({
  set,
  backs,
}: {
  set: DeckSet;
  backs: Record<string, CardBackView>;
}) {
  const cards = fanDecks(set).map((deck, i): ReactNode => {
    const back = backs[deck.book];
    return (
      <span
        key={deck.book}
        // solid behind, so a faint card doesn't show the one under it
        className="absolute inset-0 origin-[50%_110%] overflow-hidden rounded-sm bg-surface-raised"
        style={{ transform: `rotate(${LEAN[i]}deg)` }}
      >
        <span className={cn("absolute inset-0 block", !deck.complete && FAINT)}>
          {back && i === 0 ? (
            <CardBack
              back={back}
              width={CARD}
              sizes={SIZES}
              scrim={false}
              className="rounded-none border-0 shadow-none"
            />
          ) : (
            back?.painting && (
              // only its edge shows, so its painting is enough
              <Image
                src={back.painting.src}
                alt=""
                fill
                sizes={SIZES}
                className="object-cover"
              />
            )
          )}
        </span>
        <span className="absolute inset-0 rounded-sm border border-rule" />
      </span>
    );
  });
  return (
    <span
      role="img"
      aria-label={
        set.earned
          ? `${set.name}, set complete`
          : `${set.name}, ${set.complete || "no"} ${set.complete === 1 ? "deck" : "decks"} complete`
      }
      className="relative mx-auto mt-3.5 mb-3 block aspect-[5/7]"
      style={{ width: CARD }}
    >
      {cards.reverse()}
    </span>
  );
}
