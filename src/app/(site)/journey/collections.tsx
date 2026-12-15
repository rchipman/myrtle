"use client";
/**
 * The hub's row (Rob, 2026-12-12, from /tfl/ideas/journey-rethink): three
 * collections, each counting the small things until the reader finishes a
 * whole set, then the sets, with the small count beneath: cards until a deck
 * is complete, then decks; chapters until a book is read, then books; stamps
 * until a passport is full, then passports. Each fan has the latest on top,
 * every item wears the same progress bar, and each opens its progress.
 * Once won, a set wears its award: the metal, the diamonds on its bar and,
 * in gold, the sheen (won.ts).
 */
import { CardBack } from "@/components/myrtle/card-back";
import type { ReactNode } from "react";
import { FixedFace } from "@/components/progress/card-face";
import {
  BookCover,
  DeckCard,
  Glance,
  PassportCard,
  bookPop,
  pathPop,
  type PopBook,
} from "@/components/progress/journey-row";
import { Poppable, type PopInfo } from "@/components/progress/progress-pop";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import type { CardBackView } from "@/lib/content/card-back";
import { canonGenre } from "@/lib/content/read";
import type { CardFaceDisplay } from "@/lib/card-faces";
import type { useJourney } from "@/lib/progress/hooks";
import { pathProgress, type PathInfo } from "@/lib/progress/path";
import { bookWon, deckWon, passportWon } from "@/components/progress/won";
import { pathTestStanding } from "@/lib/progress/path-test";

type Journey = NonNullable<ReturnType<typeof useJourney>>;

const INFO = new Map(BOOKS.map((b) => [bookSlug(b), b]));
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
const of = (n: number, total: number, noun: string) =>
  `${n.toLocaleString()} of ${total.toLocaleString()} ${noun}`;

/** The latest first, then the rest in their own order (a stable sort). */
function latestFirst<T>(xs: T[], at: (x: T) => number) {
  return xs
    .map((x, i) => ({ x, i, t: at(x) }))
    .sort((a, b) => b.t - a.t || a.i - b.i)
    .map((e) => e.x);
}

const pop = (info: PopInfo, el: ReactNode, key: string) => (
  <Poppable key={key} info={info} lift>
    {el}
  </Poppable>
);

export function Collections({
  j,
  faces,
  backs,
  paths,
}: {
  j: Journey;
  faces: CardFaceDisplay[];
  backs: Record<string, CardBackView>;
  paths: PathInfo[];
}) {
  const state = j.progress;

  /* ---- cards and decks ---- */
  const deckOf = new Map<string, CardFaceDisplay[]>();
  for (const f of faces)
    if (backs[f.book]) deckOf.set(f.book, [...(deckOf.get(f.book) ?? []), f]);
  const got = new Set(j.cards.map((c) => c.idea));
  const have = new Map<string, number>();
  const explorerIn = new Map<string, number>();
  const lastCard = new Map<string, number>();
  for (const c of j.cards) {
    have.set(c.book, (have.get(c.book) ?? 0) + 1);
    if (c.explorer) explorerIn.set(c.book, (explorerIn.get(c.book) ?? 0) + 1);
    lastCard.set(c.book, Math.max(lastCard.get(c.book) ?? 0, c.collectedAt));
  }
  const chaptersOf = (id: string) =>
    j.bible.find((b) => b.id === id)?.chaptersRead ?? 0;
  /** A book as its popover needs it: the cards to collect, the next one first. */
  const popBook = (id: string): PopBook | null => {
    const info = INFO.get(id);
    if (!info) return null;
    const deck = deckOf.get(id) ?? [];
    return {
      osis: info.osis,
      id: deck.length ? id : undefined,
      name: info.name,
      chapters: info.chapters,
      ideas: [
        ...deck.filter((f) => got.has(f.idea)),
        ...deck.filter((f) => !got.has(f.idea)),
      ].map((f) => ({ id: f.idea, title: f.title })),
    };
  };
  const deckPop = (id: string) => {
    const b = popBook(id);
    return b && bookPop(b, chaptersOf(id), have.get(id) ?? 0, "Deck");
  };
  const deckIds = latestFirst(
    [...deckOf.keys()],
    (id) => lastCard.get(id) ?? 0,
  );
  const deckDone = (id: string) =>
    (have.get(id) ?? 0) >= (deckOf.get(id)?.length ?? 1);
  const decksDone = deckIds.filter(deckDone).length;
  const topDeck = j.cards.length ? deckIds[0] : undefined;
  const deckNow = topDeck
    ? ([
        deckDone(topDeck) ? "Finished" : "Collecting",
        backs[topDeck]?.name ?? "",
        of(have.get(topDeck) ?? 0, deckOf.get(topDeck)?.length ?? 0, "cards"),
      ] as [string, string, string])
    : undefined;
  const newest = [...j.cards]
    .sort((a, b) => b.collectedAt - a.collectedAt)
    .map((c) => faces.find((f) => f.idea === c.idea))
    .filter((f): f is CardFaceDisplay => !!f);
  const cardItems = (
    decksDone
      ? deckIds.slice(0, 3).map((id) => {
          const el = (
            <DeckCard
              back={backs[id]}
              has={have.get(id) ?? 0}
              all={deckOf.get(id)?.length ?? 0}
              won={deckWon(
                have.get(id) ?? 0,
                deckOf.get(id)?.length ?? 0,
                explorerIn.get(id) ?? 0,
              )}
            />
          );
          const info = deckPop(id);
          return info ? pop(info, el, id) : <span key={id}>{el}</span>;
        })
      : [...newest, ...faces.filter((f) => !got.has(f.idea))]
          .slice(0, 3)
          .map((f) => {
            const el = (
              <span
                inert
                className="block overflow-hidden rounded-md shadow-raised [&_.animate-bounce]:hidden"
              >
                {/* not yet collected: face down (Rob, 2026-12-15) */}
                {!got.has(f.idea) && backs[f.book] ? (
                  <CardBack
                    back={backs[f.book]!}
                    width={112}
                    simple
                    className="border-0 shadow-none"
                  />
                ) : (
                  <FixedFace
                    face={f}
                    width={112}
                    scene={false}
                    className="rounded-md border-0 shadow-none"
                  />
                )}
              </span>
            );
            const info = deckPop(f.book);
            return info ? (
              pop(info, el, f.idea)
            ) : (
              <span key={f.idea}>{el}</span>
            );
          })
  ) as ReactNode[];

  /* ---- chapters and books ---- */
  const lastChapter = new Map<string, number>();
  for (const c of state.chapters)
    if (c.read)
      lastChapter.set(c.book, Math.max(lastChapter.get(c.book) ?? 0, c.at));
  const done = (b: Journey["bible"][number]) =>
    b.chaptersTotal > 0 && b.chaptersRead >= b.chaptersTotal;
  const chaptersRead = j.bible.reduce((n, b) => n + b.chaptersRead, 0);
  const chaptersAll = j.bible.reduce((n, b) => n + b.chaptersTotal, 0);
  const booksDone = j.bible.filter(done).length;
  const books = latestFirst(j.bible, (b) =>
    b.chaptersRead > 0 ? (lastChapter.get(b.id) ?? 1) : 0,
  );
  const topBook = chaptersRead ? books[0] : undefined;
  const bookItems = books.slice(0, 3).map((b, i) => {
    const info = INFO.get(b.id)!;
    const el = (
      <BookCover
        s={{
          osis: info.osis,
          name: info.name,
          era: backs[b.id]?.era,
          genre: canonGenre(info.osis),
        }}
        read={b.chaptersRead}
        of={b.chaptersTotal || 1}
        ribbon={i === 0}
        won={bookWon(state, j.earned, b.id, j.facts.bookTests?.get(b.id))}
        reflected={b.reflected}
      />
    );
    const pb = popBook(b.id);
    return pb
      ? pop(bookPop(pb, b.chaptersRead, have.get(b.id) ?? 0, "Book"), el, b.id)
      : el;
  });

  /* ---- stamps and passports ---- */
  const walked = paths.map((p) => {
    const pr = pathProgress(state, p);
    const ids = new Set(p.sessions.map((s) => s.id));
    let at = 0;
    for (const r of [...state.reads, ...state.answers])
      if (r.session && ids.has(r.session)) at = Math.max(at, r.at);
    return { p, pr, at };
  });
  const stamps = walked.reduce((n, w) => n + w.pr.completed, 0);
  const stampsAll = walked.reduce((n, w) => n + w.pr.total, 0);
  const passportsDone = walked.filter((w) => w.pr.finished).length;
  const passports = latestFirst(walked, (w) => w.at);
  const topPass = passports[0]?.pr.started ? passports[0] : undefined;
  const passItems = passports.slice(0, 3).map(({ p, pr }) =>
    pop(
      pathPop(
        {
          id: p.id,
          title: p.title,
          stops: p.sessions.map((s) => ({ id: s.id, title: s.title })),
        },
        pr.completed,
      ),
      <PassportCard
        id={p.id}
        title={p.title}
        share={pr.total ? pr.completed / pr.total : 0}
        won={passportWon(pr.finished, pathTestStanding(state, p).tier)}
      />,
      p.id,
    ),
  );

  return (
    <ul className="grid grid-cols-3 gap-2">
      <Glance
        href="/journey/cards"
        items={cardItems}
        value={decksDone || j.collectedCount}
        label={
          decksDone
            ? plural(decksDone, "Deck complete", "Decks complete")
            : plural(j.collectedCount, "Card collected", "Cards collected")
        }
        sub={
          decksDone ? of(j.collectedCount, faces.length, "cards") : undefined
        }
        now={decksDone === deckIds.length ? undefined : deckNow}
      />
      <Glance
        href="/journey/books"
        items={bookItems}
        value={booksDone || chaptersRead}
        label={
          booksDone
            ? plural(booksDone, "Book read", "Books read")
            : plural(chaptersRead, "Chapter read", "Chapters read")
        }
        sub={booksDone ? of(chaptersRead, chaptersAll, "chapters") : undefined}
        now={
          topBook && booksDone < j.bible.length
            ? [
                done(topBook) ? "Finished" : "Reading",
                topBook.name,
                of(topBook.chaptersRead, topBook.chaptersTotal, "chapters"),
              ]
            : undefined
        }
      />
      <Glance
        href="/paths"
        items={passItems}
        value={passportsDone || stamps}
        label={
          passportsDone
            ? plural(passportsDone, "Passport complete", "Passports complete")
            : plural(stamps, "Passport stamp", "Passport stamps")
        }
        sub={passportsDone ? of(stamps, stampsAll, "stamps") : undefined}
        now={
          topPass && passportsDone < walked.length
            ? [
                topPass.pr.finished ? "Finished" : "Walking",
                topPass.p.title,
                of(topPass.pr.completed, topPass.pr.total, "stamps"),
              ]
            : undefined
        }
      />
    </ul>
  );
}
