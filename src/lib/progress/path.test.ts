import { describe, expect, it } from "vitest";
import { pathsDone } from "./rules";
import { EMPTY_PROGRESS, type ProgressState } from "./model";
import {
  pathProgress,
  stopFinishedKey,
  sessionForIdea,
  sessionStatus,
  visibleSessions,
  type PathInfo,
} from "./path";

const card = (idea: string, questions = ["q1", "q2"]) => ({
  idea,
  quiz: `${idea}-quiz`,
  questions,
});

const PATH: PathInfo = {
  id: "whole-story",
  title: "The Whole Story",
  summary: "A test path.",
  sessions: [
    {
      id: "one",
      title: "One",
      era: "creation",
      minutes: 15,
      ideas: ["a", "b"],
      cards: [card("a"), card("b")],
    },
    {
      id: "two",
      title: "Two",
      era: "patriarchs",
      minutes: 15,
      ideas: ["c", "d"],
      // "d" has no card: reading it is enough
      cards: [card("c")],
    },
  ],
};

let clock = 1000;
// Done inside a session, unless `session` is null (the book's own pages).
const read = (idea: string, session: string | null = "s") => ({
  idea,
  book: "genesis",
  ...(session && { session }),
  at: clock++,
  day: "2026-12-01",
});
const answer = (
  idea: string,
  q: string,
  correct = true,
  session: string | null = "s",
) => ({
  quiz: `${idea}-quiz`,
  q,
  book: "genesis",
  idea,
  ...(session && { session }),
  choice: correct ? 0 : 1,
  correct,
  at: clock++,
  day: "2026-12-01",
});
const state = (over: Partial<ProgressState>): ProgressState => ({
  ...EMPTY_PROGRESS,
  ...over,
});
/** Read the idea and answer both of its questions right. */
const finish = (idea: string) => ({
  reads: [read(idea)],
  answers: [answer(idea, "q1"), answer(idea, "q2")],
});

describe("path progress", () => {
  it("starts at session 1 with nothing done", () => {
    const p = pathProgress(EMPTY_PROGRESS, PATH);
    expect(p.current?.n).toBe(1);
    expect(p.current?.questionsLeft).toBe(4);
    expect(p.percent).toBe(0);
    expect(p.started).toBe(false);
    expect(p.finished).toBe(false);
  });

  it("doesn't count the book's own reading and quizzes (Rob, 2026-12-06)", () => {
    // Read and quizzed on the book's pages: the book's progress, not the path's.
    const book = state({
      reads: [read("d", null), read("c", null)],
      answers: [answer("c", "q2", true, null), answer("c", "q1", true, null)],
    });
    const none = pathProgress(book, PATH);
    expect(none.started).toBe(false);
    expect(none.completed).toBe(0);
  });

  it("credits a later session done first", () => {
    // Session 2 done inside the session, before session 1.
    const s = state({
      reads: [read("d"), read("c")],
      answers: [answer("c", "q2"), answer("c", "q1")],
    });
    const p = pathProgress(s, PATH);
    expect(p.sessions[1].complete).toBe(true);
    // Session 1 is still the current one: it isn't done yet.
    expect(p.current?.id).toBe("one");
    expect(p.completed).toBe(1);
    expect(p.started).toBe(true);
    // 3 of 7 steps: c read, d read, c's card.
    expect(p.percent).toBe(42);
  });

  it("describes a session that is partly done", () => {
    const a = finish("a");
    const s = state({
      reads: [...a.reads, read("b")],
      answers: [...a.answers, answer("b", "q1"), answer("b", "q2", false)],
    });
    const one = pathProgress(s, PATH).sessions[0];
    expect(one.complete).toBe(false);
    expect(one.started).toBe(true);
    expect(one.read).toEqual(["a", "b"]);
    expect(one.collected).toEqual(["a"]);
    expect(one.toRead).toEqual([]);
    expect(one.questionsLeft).toBe(1);
  });

  it("counts a card won on the stop as its idea read, and still needs the rest", () => {
    const s = state({ answers: [answer("a", "q1"), answer("a", "q2")] });
    const one = pathProgress(s, PATH).sessions[0];
    expect(one.collected).toEqual(["a"]);
    expect(one.read).toEqual(["a"]);
    expect(one.toRead).toEqual(["b"]);
    expect(one.complete).toBe(false);
  });

  it("never takes a session away once its cards are collected", () => {
    const a = finish("a");
    const b = finish("b");
    const s = state({
      reads: [...a.reads, ...b.reads],
      // a later miss on a's question doesn't uncollect a's card
      answers: [...a.answers, ...b.answers, answer("a", "q1", false)],
    });
    expect(pathProgress(s, PATH).sessions[0].complete).toBe(true);
  });

  it("finishes the path", () => {
    const parts = ["a", "b", "c"].map(finish);
    const s = state({
      reads: [...parts.flatMap((p) => p.reads), read("d")],
      answers: parts.flatMap((p) => p.answers),
    });
    const p = pathProgress(s, PATH);
    expect(p.finished).toBe(true);
    expect(p.current).toBeNull();
    expect(p.percent).toBe(100);
    expect(p.completed).toBe(2);
  });

  it("finds the session an idea belongs to", () => {
    expect(sessionForIdea(PATH, "c")?.n).toBe(2);
    expect(sessionForIdea(PATH, "zzz")).toBeNull();
  });
});

describe("cards taken without their questions, on a path", () => {
  const taken = (idea: string) => ({ idea, at: clock++, day: "2026-12-01" });
  const s = state({
    reads: [read("d"), read("c")],
    takes: [taken("c")],
  });
  it("count while the reader explores", () => {
    expect(pathProgress(s, PATH).sessions[1].complete).toBe(true);
  });
  it("keep their ink stamp for a Scholar, who still has the gilt to earn", () => {
    const scholar = { ...s, mode: { mode: "scholar" as const, at: clock++ } };
    const two = pathProgress(scholar, PATH).sessions[1];
    expect(two.complete).toBe(true);
    expect(two.gilt).toBe(false);
  });
  it("stamp no stop when a book's deck gave them for reading it", () => {
    const given = { ...s, takes: [{ ...taken("c"), given: true as const }] };
    const catalog = {
      books: [
        {
          id: "genesis",
          title: "Genesis",
          ideas: ["c"],
          questions: [],
          cards: [card("c")],
        },
      ],
      paths: [
        {
          id: "whole-story",
          sessions: PATH.sessions.map((x) => ({
            id: x.id,
            ideas: x.ideas,
            cards: x.cards.map((c) => c.idea),
          })),
        },
      ],
    };
    // the same card taken by choice, before, still does
    expect(pathsDone(s, catalog).get("whole-story")?.done).toBe(1);
    for (const mode of ["explorer", "scholar"] as const) {
      const reader = { ...given, mode: { mode, at: clock++ } };
      expect(pathProgress(reader, PATH).sessions[1].complete).toBe(false);
      expect(pathsDone(reader, catalog).get("whole-story")?.done).toBe(0);
    }
  });
});

// passport-two-stamps: ink for finishing a stop, gilt for answering it.
describe("two stamps per stop", () => {
  const finished = (...ids: string[]) => ({
    seen: Object.fromEntries(
      ids.map((id) => [stopFinishedKey("whole-story", id), clock++]),
    ),
  });
  const explorer = (over = {}) => state(over);
  const scholar = (over = {}) =>
    state({ mode: { mode: "scholar" as const, at: clock++ }, ...over });

  it("an Explorer who finishes a stop has its ink stamp with nothing to tap", () => {
    const one = pathProgress(explorer(finished("one")), PATH).sessions[0];
    expect(one.complete).toBe(true);
    expect(one.gilt).toBe(false);
    expect(one.started).toBe(true);
  });

  it("a Scholar who only finishes has the ink stamp, not the gilt", () => {
    const one = pathProgress(scholar(finished("one")), PATH).sessions[0];
    expect(one.complete).toBe(true);
    expect(one.gilt).toBe(false);
  });

  it("answering a stop's questions gilds it, over the ink if it was there", () => {
    const a = finish("a");
    const b = finish("b");
    const answered = {
      reads: [...a.reads, ...b.reads],
      answers: [...a.answers, ...b.answers],
    };
    const ink = pathProgress(scholar(finished("one")), PATH).sessions[0];
    expect([ink.complete, ink.gilt]).toEqual([true, false]);
    const both = pathProgress(
      scholar({ ...answered, ...finished("one") }),
      PATH,
    ).sessions[0];
    expect([both.complete, both.gilt]).toEqual([true, true]);
    // an Explorer who comes back and answers earns the same gilt
    const back = pathProgress(
      explorer({ ...answered, ...finished("one") }),
      PATH,
    ).sessions[0];
    expect([back.complete, back.gilt]).toEqual([true, true]);
  });

  it("a stop with no card is gilt as soon as it is inked", () => {
    const bare = { ...PATH, sessions: [{ ...PATH.sessions[1], cards: [] }] };
    const none = pathProgress(explorer(), bare).sessions[0];
    expect([none.complete, none.gilt]).toEqual([false, false]);
    const done = pathProgress(explorer(finished("two")), bare).sessions[0];
    expect([done.complete, done.gilt]).toEqual([true, true]);
  });

  it("the path is finished with ink, gilded only when every stop is gilt", () => {
    const ink = pathProgress(explorer(finished("one", "two")), PATH);
    expect(ink.finished).toBe(true);
    expect(ink.gilded).toBe(false);
    expect(ink.percent).toBe(100);
    const parts = ["a", "b", "c"].map(finish);
    const gilt = pathProgress(
      scholar({
        reads: [...parts.flatMap((p) => p.reads), read("d")],
        answers: parts.flatMap((p) => p.answers),
      }),
      PATH,
    );
    expect(gilt.finished).toBe(true);
    expect(gilt.gilded).toBe(true);
  });

  it("a stop finished on another path's name is not stamped here", () => {
    const other = { seen: { [stopFinishedKey("exodus", "one")]: clock++ } };
    expect(pathProgress(explorer(other), PATH).sessions[0].complete).toBe(
      false,
    );
  });
});

describe("session visibility", () => {
  const sessions = [{ id: "x" }, { id: "y", status: "draft" as const }];
  const production = (i: { status: string }) => i.status === "approved";
  const development = () => true;

  it("a draft path makes every session a draft", () => {
    expect(sessionStatus("draft", { status: "approved" })).toBe("draft");
    expect(visibleSessions({ status: "draft", sessions }, production)).toEqual(
      [],
    );
  });

  it("hides draft sessions of an approved path in production only", () => {
    expect(sessionStatus("approved", {})).toBe("approved");
    expect(
      visibleSessions({ status: "approved", sessions }, production).map(
        (s) => s.id,
      ),
    ).toEqual(["x"]);
    expect(
      visibleSessions({ status: "approved", sessions }, development),
    ).toHaveLength(2);
  });
});

describe("side stops", () => {
  const WITH_SIDE: PathInfo = {
    ...PATH,
    sideStops: [
      {
        id: "detour",
        after: "one",
        title: "Detour",
        era: "creation",
        minutes: 8,
        ideas: ["x"],
        cards: [card("x")],
      },
    ],
  };
  it("are never needed to finish the path", () => {
    const r = pathProgress(
      state({
        reads: [read("a"), read("b"), read("c"), read("d")],
        answers: ["a", "b", "c"].flatMap((i) => [
          answer(i, "q1"),
          answer(i, "q2"),
        ]),
      }),
      WITH_SIDE,
    );
    expect(r.finished).toBe(true);
    expect(r.current).toBeNull();
    expect(r.completed).toBe(2);
    expect(r.total).toBe(2);
    expect(r.percent).toBe(100);
    expect(r.sideStops[0]).toMatchObject({ id: "detour", complete: false });
  });

  it("count nothing on the road when walked, but report their own progress", () => {
    const s = state({
      reads: [read("x")],
      answers: [answer("x", "q1"), answer("x", "q2")],
    });
    const plain = pathProgress(state({}), WITH_SIDE);
    const walked = pathProgress(s, WITH_SIDE);
    for (const k of ["completed", "total", "percent", "finished"] as const)
      expect(walked[k]).toEqual(plain[k]);
    expect(walked.current?.id).toBe("one");
    expect(walked.sessions.map((x) => x.id)).toEqual(["one", "two"]);
    expect(walked.sideStops[0]).toMatchObject({
      id: "detour",
      n: 1,
      complete: true,
    });
  });

  it("the path award counts an ink-stamped stop too", () => {
    const catalog = {
      books: [],
      paths: [
        {
          id: "whole-story",
          sessions: PATH.sessions.map((x) => ({
            id: x.id,
            ideas: x.ideas,
            cards: x.cards.map((c) => c.idea),
          })),
        },
      ],
    };
    const s = state({
      seen: {
        [stopFinishedKey("whole-story", "one")]: 1,
        [stopFinishedKey("whole-story", "two")]: 2,
      },
    });
    expect(pathsDone(s, catalog).get("whole-story")).toEqual({
      done: 2,
      total: 2,
    });
  });
});
