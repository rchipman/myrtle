"use client";
/**
 * The big celebrations, played where each award is earned (Rob, 2026-12-12:
 * "lets get them in context for each place you would earn them"): a book's
 * stamp when its closing reflection is written, its seal when its test is
 * passed or bettered, a deck when its last card is collected, a passport
 * when its last step is done. Each lifts in the middle of the page the
 * reader is on, plays, and sets down; the quiet toast for it is skipped.
 * One at a time, before any toast.
 */
import { useEffect } from "react";
import { BookAward } from "@/components/myrtle/book-stamp";
import type { LiftData } from "@/app/api/journey/lifts/route";
import { fullArcs } from "@/app/design/journey-passports/path-arcs";
import type { CardFaceDisplay } from "@/lib/card-faces";
import type { BookmarkTier } from "@/lib/progress/chapters";
import {
  useFetchedJson,
  type JourneyData,
  type useJourney,
} from "@/lib/progress/hooks";
import { readerMode } from "@/lib/progress/rules";
import { markSeen } from "@/lib/progress/store";
import { BookCelebration } from "./book-celebration";
import { bookPages } from "./book-pages";
import { DeckCelebration } from "./deck-celebration";
import type { BookWon } from "./journey-row";
import { PassportCelebration } from "./passport-celebration";
import { bookWon } from "./won";

type Journey = NonNullable<ReturnType<typeof useJourney>>;

const TIERS: BookmarkTier[] = ["bronze", "silver", "gold"];
const sealKey = (book: string, tier: BookmarkTier) => `seal:${book}:${tier}`;
/** The seals up to this tier: winning gold at once is bronze and silver seen too. */
const sealKeys = (book: string, tier: BookmarkTier) =>
  TIERS.slice(0, TIERS.indexOf(tier) + 1).map((t) => sealKey(book, t));

export type Lift =
  | {
      kind: "book";
      keys: string[];
      book: string;
      from: BookWon | null;
      to: BookWon;
    }
  | { kind: "deck"; keys: string[]; book: string }
  | { kind: "passport"; keys: string[]; path: string };

/** The next big celebration due, if any; its keys are marked seen once it closes. */
export function nextLift(
  j: Journey,
  data: Pick<JourneyData, "catalog">,
  seen: Record<string, number>,
): Lift | null {
  const pending = j.earned.filter((a) => !(`award:${a.id}` in seen));
  const scholar = readerMode(j.progress) === "scholar";

  for (const a of pending) {
    // a book's stamp, or (a Scholar who took its test first) its seal at once
    if (a.rule.type === "bible-book") {
      const book = a.rule.book;
      const to = bookWon(
        j.progress,
        j.earned,
        book,
        j.facts.bookTests?.get(book),
      );
      if (!to) continue;
      return {
        kind: "book",
        book,
        from: null,
        to,
        keys: [`award:${a.id}`, ...(to === "stamp" ? [] : sealKeys(book, to))],
      };
    }
    // a path with no passport drawn yet keeps its toast
    if (a.rule.type === "path-complete" && fullArcs(a.rule.path))
      return { kind: "passport", path: a.rule.path, keys: [`award:${a.id}`] };
  }

  // a seal won or bettered on a book already stamped
  if (scholar)
    for (const [book, test] of j.facts.bookTests ?? []) {
      const to = test.tier;
      if (!to || sealKey(book, to) in seen) continue;
      const stamped = j.earned.find(
        (a) => a.rule.type === "bible-book" && a.rule.book === book,
      );
      if (!stamped || !(`award:${stamped.id}` in seen)) continue;
      const below = TIERS.slice(0, TIERS.indexOf(to)).filter(
        (t) => sealKey(book, t) in seen,
      );
      return {
        kind: "book",
        book,
        from: below.at(-1) ?? "stamp",
        to,
        keys: sealKeys(book, to),
      };
    }

  // a deck whose last card was just collected: gold when every card is
  // answered, the open diamond while any is an Explorer card ("deck:x:open"),
  // and gold again later once those are answered
  for (const b of data.catalog.books) {
    const all = b.cards?.length ?? 0;
    if (!all || `deck:${b.id}` in seen) continue;
    const mine = j.cards.filter((c) => c.book === b.id);
    if (mine.length < all) continue;
    const fresh = mine.filter((c) => !(`card:${c.idea}` in seen));
    const open = `deck:${b.id}:open`;
    const gold = !mine.some((c) => c.explorer);
    if (gold ? fresh.length > 0 || open in seen : !(open in seen))
      return {
        kind: "deck",
        book: b.id,
        keys: [
          ...(gold ? [`deck:${b.id}`] : []),
          open,
          ...fresh.map((c) => `card:${c.idea}`),
        ],
      };
  }
  return null;
}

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
        caption={{
          title: `Every ${back.name} card`,
          line: taken.size
            ? "Every card in the deck. Answer the Explorer cards' questions to make it gold."
            : "Every card answered. The deck is gold.",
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
      onClose={done}
    />
  );
}
