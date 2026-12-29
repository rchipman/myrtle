"use client";
/**
 * The big celebrations, played where each award is earned (Rob, 2026-12-12:
 * "lets get them in context for each place you would earn them"): a book's
 * stamp when its last chapter is read, its seal when its test is
 * passed or bettered, a deck when its last card is collected, a passport
 * when its last step is done. Each lifts in the middle of the page the
 * reader is on, plays, and sets down; the quiet toast for it is skipped.
 * One at a time, before any toast.
 */
import { useEffect } from "react";
import { SupportNote } from "@/components/myrtle/support-note";
import { BookAward } from "@/components/myrtle/book-stamp";
import type { LiftData } from "@/app/api/journey/lifts/route";
import { fullArcs } from "@/components/passport/path-arcs";
import type { CardFaceDisplay } from "@/lib/card-faces";
import type { BookmarkTier } from "@/lib/progress/chapters";
import { useFetchedJson, type JourneyData } from "@/lib/progress/hooks";
import { markSeen } from "@/lib/progress/store";
import { BookCelebration } from "./book-celebration";
import { bookPages } from "./book-pages";
import { DeckCelebration } from "./deck-celebration";
import type { BookWon } from "./journey-row";
import { PassportCelebration } from "./passport-celebration";
import type { Journey, Lift } from "./lifts";

function award(name: string) {
  return function draw(won: BookWon | null, size: number) {
    const tier = won && won !== "stamp" ? won : undefined;
    return (
      <BookAward
        book={name}
        earned={!!won}
        tier={tier}
        tested={!!tier}
        size={size}
      />
    );
  };
}

/** What a finished deck's level says (lib/progress/deck-awards.ts). */
const DECK_LINE: Record<BookWon, string> = {
  stamp:
    "Every card in the deck. Answer 80% of its questions right to make it bronze.",
  bronze: "At least 80% of its questions answered right. The deck is bronze.",
  silver: "At least 90% of its questions answered right. The deck is silver.",
  gold: "Every question answered right. The deck is gold.",
};

const SEAL_LINE: Record<BookmarkTier, string> = {
  bronze: "You passed the book test.",
  silver: "A better score on the book test.",
  gold: "Every answer on the book test right.",
};

/** Plays the lift given, then marks it seen. */
export function AwardLift({
  lift,
  j,
  data,
}: {
  lift: Lift;
  j: Journey;
  data: JourneyData;
}) {
  const extra = useFetchedJson<LiftData>(
    lift.kind === "book" ? null : "/api/journey/lifts",
  );
  const faces = useFetchedJson<CardFaceDisplay[]>(
    lift.kind === "deck" ? "/api/journey/faces" : null,
  );
  const done = () => markSeen(lift.keys);
  // a deck without its back (a book not shown yet): nothing to lift, so it
  // is let go rather than holding up the toasts behind it
  const missing = lift.kind === "deck" && !!extra && !extra.backs[lift.book];
  useEffect(() => {
    if (missing) markSeen(lift.keys);
  }, [missing, lift.keys]);

  if (lift.kind === "book") {
    const pages = bookPages(
      j.progress,
      data,
      lift.book,
      j.facts.chapters.get(lift.book),
    );
    if (!pages) return null;
    const name = pages.cover.name;
    const to = lift.to;
    return (
      <BookCelebration
        key={lift.keys.join()}
        s={pages.cover}
        of={pages.chapters.length}
        title={pages.award?.title}
        chapters={pages.chapters}
        parts={pages.parts}
        from={lift.from}
        to={to}
        award={award(name)}
        caption={
          to === "stamp"
            ? {
                title: `${name}, explored`,
                line: "Every chapter read and your reflection written.",
              }
            : {
                title: `A ${to} seal for ${name}`,
                line:
                  lift.from === "stamp" && to !== "gold"
                    ? SEAL_LINE.bronze
                    : SEAL_LINE[to],
              }
        }
        note={
          to === "stamp" ? (
            <SupportNote from="book-end" progress={j.progress} />
          ) : undefined
        }
        onClose={done}
      />
    );
  }

  if (lift.kind === "deck") {
    const back = extra?.backs[lift.book];
    const deck = faces?.filter((f) => f.book === lift.book);
    if (!back || !deck?.length) return null;
    const taken = new Set(j.cards.filter((c) => c.explorer).map((c) => c.idea));
    return (
      <DeckCelebration
        key={lift.keys.join()}
        back={back}
        cards={deck.map((face) => ({ face, explorer: taken.has(face.idea) }))}
        won={lift.won}
        caption={{
          title: `Every ${back.name} card`,
          line: DECK_LINE[lift.won],
        }}
        onClose={done}
      />
    );
  }

  const arcs = fullArcs(lift.path);
  const title = extra?.paths[lift.path];
  if (!arcs || !title) return null;
  return (
    <PassportCelebration
      key={lift.keys.join()}
      id={lift.path}
      title={title}
      arcs={arcs}
      to="stamp"
      caption={{
        title: `${title}, walked`,
        line: "Every step stamped. Its stamp is in the passport.",
      }}
      note={<SupportNote from="path-end" progress={j.progress} />}
      onClose={done}
    />
  );
}
