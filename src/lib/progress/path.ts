/**
 * Progress along a Path, derived from the progress records (no stored
 * "current session"). Only reads and answers made inside a session count
 * (sessionSide): session progress is its own, apart from a book's key ideas
 * and the Bible's chapters (Rob, 2026-12-06). The card shelf is shared.
 *
 * The rules (recorded in docs/DECISIONS.md):
 *  - A session carries two stamps, two finishes of one stamp (Rob,
 *    2026-12-22). The ink stamp, a traveller's, is given for finishing the
 *    stop: reaching its stamp slide with every slide its mode asks for read
 *    (a `stop:<path>:<session>` mark in `seen`, set by session-steps by
 *    the rule in ./slide-reads.ts),
 *    or, as before, every idea read and every card collected, an Explorer's
 *    taken card too. The gilt stamp, a Scholar's, is laid over the ink one
 *    when every idea is read and every card is won by its questions
 *    (collectedCards: every question of the idea's quiz has a right latest
 *    answer, never taken away once held). A stop with no card needs nothing
 *    more for the gilt than the ink. A session is complete when it has its
 *    ink; only a path whose every stop is gilt is `gilded`, and opens the
 *    path test. A card won by its questions inside a session counts as that
 *    idea read (an Explorer's taken card does not).
 *  - The current session is the first one not complete. When every session
 *    is complete the path is finished and there is no current session.
 *  - The percentage counts steps: one per idea read and one per card
 *    collected, across the path's (visible) sessions.
 *  - Sessions follow the draft rule: a session takes its path's status
 *    unless it sets its own, and a session in a draft path is always a draft.
 *  - Side stops (optional detours off the road) are complete by the same
 *    rule, but are never part of the road: they don't count toward the
 *    current session, the total, the percentage, started or finished.
 *
 * All functions are pure.
 */
import type { Status } from "@/lib/content/schema";
import { collectedCards } from "./milestones";
import { sessionSide, type ProgressState } from "./model";
import { latestAnswers, questionKey, readerMode, type Catalog } from "./rules";

/** The mark that a reader reached a stop's Reflect: its ink stamp. */
export const stopFinishedKey = (path: string, session: string) =>
  `stop:${path}:${session}`;

/** What the path rules need about one session: ids, plus what the UI shows. */
export type PathSessionInfo = {
  id: string;
  title: string;
  era: string;
  minutes: number;
  /** Key-idea ids, in reading order. */
  ideas: string[];
  /** Collectible cards in the session: an idea, its quiz and that quiz's question ids. */
  cards: Array<{ idea: string; quiz: string; questions: string[] }>;
};

export type PathInfo = {
  id: string;
  title: string;
  summary: string;
  /** The road. */
  sessions: PathSessionInfo[];
  /** Optional detours, each after the road session `after`. Never required. */
  sideStops?: Array<PathSessionInfo & { after: string }>;
};

/** A session's effective status: a draft path makes every session a draft. */
export function sessionStatus(
  pathStatus: Status,
  session: { status?: Status },
): Status {
  if (pathStatus === "draft") return "draft";
  return session.status ?? pathStatus;
}

/**
 * The sessions that may be shown, in order. `visible` is the draft rule
 * (`isVisible` from the content loader), passed in so this stays pure.
 */
export function visibleSessions<S extends { status?: Status }>(
  path: { status: Status; sessions: S[] },
  visible: (item: { status: Status }) => boolean,
): S[] {
  return path.sessions.filter((s) =>
    visible({ status: sessionStatus(path.status, s) }),
  );
}

export type SessionProgress = {
  id: string;
  /** 1-based position on the path. */
  n: number;
  title: string;
  /** Ideas with a read record. */
  read: string[];
  /** Ideas whose card is collected. */
  collected: string[];
  /** Questions still to answer right before this session's cards are all collected. */
  questionsLeft: number;
  /** Ideas not read yet. */
  toRead: string[];
  /** Stamped: the ink stamp is on (finished, or its cards taken). */
  complete: boolean;
  /** The gilt stamp is on: its questions answered (or nothing to answer). */
  gilt: boolean;
  /** Something was done here (a read or a collected card). */
  started: boolean;
};

export type PathProgress = {
  /** The road's sessions. */
  sessions: SessionProgress[];
  /** Each side stop's own progress (its `n` is the road session it branches from). Counted nowhere else. */
  sideStops: SessionProgress[];
  /** The first session not complete, or null when the path is finished. */
  current: SessionProgress | null;
  completed: number;
  total: number;
  /** Steps done (ideas read + cards collected) as a share of all steps, 0–100, rounded down. */
  percent: number;
  finished: boolean;
  /** Every stop of the road is gilt: the path test is open to a Scholar. */
  gilded: boolean;
  /** Anything on the path done at all. */
  started: boolean;
};

export const asCatalog = (
  path: PathInfo,
  sessions: PathSessionInfo[],
): Catalog => ({
  books: [
    {
      id: path.id,
      title: path.title,
      ideas: [],
      questions: [],
      cards: sessions.flatMap((s) => s.cards),
    },
  ],
});

/** Every session's progress and the path's, from the reader's records. */
export function pathProgress(
  state: ProgressState,
  path: PathInfo,
): PathProgress {
  // Only what was done inside the sessions: the books keep their own.
  state = sessionSide(state);
  const read = new Set(state.reads.map((r) => r.idea));
  // A card taken without its questions counts on the way only while the
  // reader explores: a Scholar's path asks for the questions.
  const scholar = readerMode(state) === "scholar";
  const finishedMarks = (id: string) =>
    Object.hasOwn(state.seen, stopFinishedKey(path.id, id));
  const sides = path.sideStops ?? [];
  const cards = collectedCards(
    state,
    asCatalog(path, [...path.sessions, ...sides]),
  );
  const collected = new Set(
    cards.filter((c) => !(scholar && c.explorer)).map((c) => c.idea),
  );
  // Answered: won by its questions, never one earned by reading.
  const answered = new Set(cards.filter((c) => !c.explorer).map((c) => c.idea));
  // Taken by choice counts toward the ink stamp in either mode: those old
  // takes keep theirs. A card a book's deck gave never does (sessionSide).
  const taken = new Set(cards.map((c) => c.idea));
  // A card won by answering its questions on a stop says the idea was read
  // there, though the read's 20 seconds never counted (passport-wrong-stamp:
  // Miriam's song left unstamped behind a finished Deborah).
  for (const c of cards) if (!c.explorer) read.add(c.idea);
  const latest = latestAnswers(state.answers);
  const row = (s: PathSessionInfo, n: number): SessionProgress => {
    const cardIdeas = new Set(s.cards.map((c) => c.idea));
    const readHere = s.ideas.filter((id) => read.has(id));
    const collectedHere = s.ideas.filter(
      (id) => cardIdeas.has(id) && collected.has(id),
    );
    const questionsLeft = s.cards
      .filter((c) => !collected.has(c.idea))
      .reduce(
        (n, c) =>
          n +
          c.questions.filter(
            (q) => !latest.get(questionKey(c.quiz, q))?.correct,
          ).length,
        0,
      );
    const readAll = readHere.length === s.ideas.length;
    const takenAll = readAll && [...cardIdeas].every((id) => taken.has(id));
    const ink = finishedMarks(s.id) || takenAll;
    const gilt =
      cardIdeas.size === 0
        ? ink
        : readAll && [...cardIdeas].every((id) => answered.has(id));
    const complete = ink || gilt;
    return {
      id: s.id,
      n,
      title: s.title,
      read: readHere,
      collected: collectedHere,
      questionsLeft,
      toRead: s.ideas.filter((id) => !read.has(id)),
      complete,
      gilt,
      started:
        readHere.length > 0 || collectedHere.length > 0 || finishedMarks(s.id),
    };
  };
  // The road alone makes the path's steps, share, current and finish.
  let steps = 0;
  let done = 0;
  const sessions = path.sessions.map((s, i) => {
    const r = row(s, i + 1);
    const all = s.ideas.length + new Set(s.cards.map((c) => c.idea)).size;
    steps += all;
    // A stamped stop is all done, though its reads never reached 20 seconds.
    done += r.complete ? all : r.read.length + r.collected.length;
    return r;
  });
  const sideStops = sides.map((s) =>
    row(s, path.sessions.findIndex((x) => x.id === s.after) + 1),
  );
  const current = sessions.find((s) => !s.complete) ?? null;
  const completed = sessions.filter((s) => s.complete).length;
  return {
    sessions,
    sideStops,
    current,
    completed,
    total: sessions.length,
    percent: steps ? Math.floor((done / steps) * 100) : 0,
    finished: sessions.length > 0 && current === null,
    gilded: sessions.length > 0 && sessions.every((x) => x.gilt),
    started: sessions.some((s) => s.started),
  };
}

/** The session an idea belongs to (the first, if it is in more than one). */
export function sessionForIdea(
  path: Pick<PathInfo, "sessions">,
  idea: string,
): { n: number; session: PathSessionInfo } | null {
  const i = path.sessions.findIndex((s) => s.ideas.includes(idea));
  return i === -1 ? null : { n: i + 1, session: path.sessions[i] };
}
