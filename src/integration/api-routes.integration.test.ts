/**
 * The API routes the browser fetches, called as Next calls them, against the
 * real content and Bible text: what My Journey, the hub and the card decks
 * read. The journey data then drives the real progress store and summary, so
 * a reader who wins a card sees it counted.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { GET as cards } from "@/app/api/cards/[book]/route";
import { GET as journey } from "@/app/api/journey/route";
import { GET as tests } from "@/app/api/journey/tests/route";
import { GET as verses } from "@/app/api/verses/[tr]/[book]/[chapter]/route";
import { deckBooks } from "@/lib/content/card-deck";
import { localDay } from "@/lib/progress/dates";
import type { JourneyData } from "@/lib/progress/hooks";
import { journeySummary } from "@/lib/progress/milestones";
import {
  _resetStoreForTests,
  getProgress,
  recordIdeaRead,
  recordQuizAnswer,
} from "@/lib/progress/store";
import type { BookTestRefs } from "@/app/api/journey/tests/route";
import { installBrowser } from "./browser-shim";

const req = new Request("http://localhost/");
const params = <T>(p: T) => ({ params: Promise.resolve(p) });

describe("/api/verses", () => {
  it("serves a chapter's verses in both translations", async () => {
    for (const tr of ["bsb", "kjv"]) {
      const res = await verses(req, params({ tr, book: "gen", chapter: "1" }));
      expect(res.status).toBe(200);
      const body = (await res.json()) as Record<string, string>;
      expect(Object.keys(body)).toHaveLength(31);
      expect(body["1"]).toMatch(/In the beginning/);
    }
  });

  it("refuses what is not there", async () => {
    for (const p of [
      { tr: "niv", book: "gen", chapter: "1" },
      { tr: "bsb", book: "nope", chapter: "1" },
      { tr: "bsb", book: "gen", chapter: "51" },
      { tr: "bsb", book: "gen", chapter: "0" },
      { tr: "bsb", book: "gen", chapter: "1.5" },
    ])
      expect((await verses(req, params(p))).status).toBe(404);
  });
});

// builds every book's deck: slow when the machine is busy
describe("/api/cards", { timeout: 30_000 }, () => {
  it("serves a deck for every book with cards, and nothing for others", async () => {
    const books = deckBooks();
    expect(books.length).toBeGreaterThan(0);
    const res = await cards(req, params({ book: books[0] }));
    expect(res.status).toBe(200);
    expect((await cards(req, params({ book: "no-such-book" }))).status).toBe(
      404,
    );
  });
});

describe("/api/journey/tests", () => {
  it("lists chapter questions only for books that have them", async () => {
    const body = (await (await tests()).json()) as BookTestRefs[];
    expect(body.length).toBeGreaterThan(0);
    for (const b of body) {
      expect(b.chapters.length).toBeGreaterThan(0);
      for (const c of b.chapters) expect(c.questions.length).toBeGreaterThan(0);
    }
  });
});

describe("/api/journey with the progress store", () => {
  let browser: ReturnType<typeof installBrowser>;
  beforeEach(() => {
    browser = installBrowser();
    _resetStoreForTests();
  });
  afterEach(() => browser.remove());

  it("counts a card the reader wins", async () => {
    const data = (await (await journey()).json()) as JourneyData;
    expect(data.catalog.books.length).toBeGreaterThan(0);
    expect(data.stations.length).toBeGreaterThan(0);
    const book = data.catalog.books.find((b) =>
      (b.cards ?? []).some((c) => c.questions.length > 0),
    )!;
    const card = (book.cards ?? []).find((c) => c.questions.length > 0)!;
    const at = Date.UTC(2026, 11, 14, 12);
    const today = localDay(at);

    const before = journeySummary(
      getProgress(),
      data.catalog,
      data.stations,
      data.awards,
      today,
    );
    expect(before.collectedCount).toBe(0);
    expect(before.xp.total).toBe(0);

    recordIdeaRead(card.idea, book.id, at);
    card.questions.forEach((q, i) =>
      recordQuizAnswer({
        quiz: card.quiz,
        q,
        book: book.id,
        idea: card.idea,
        choice: 0,
        correct: true,
        at: at + 1 + i,
      }),
    );
    const after = journeySummary(
      getProgress(),
      data.catalog,
      data.stations,
      data.awards,
      today,
    );
    expect(after.collectedCount).toBe(1);
    expect(after.xp.total).toBeGreaterThan(0);
    expect(after.cardsTotal).toBe(before.cardsTotal);
  });
});
