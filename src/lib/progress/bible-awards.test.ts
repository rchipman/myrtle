import { describe, expect, it } from "vitest";
import { BOOKS, bookSlug, type Testament } from "@/lib/bible/books";
import { SECTIONS } from "@/lib/bible/sections";
import {
  BIBLE_AWARDS_TOTAL,
  bibleAwards,
  bibleAwardsEarned,
  sectionAwards,
  type TestamentTests,
} from "./bible-awards";

/** Every book, with these testaments read and reflected on, but for `except`. */
const books = (
  read: Testament[],
  reflected: Testament[] = [],
  except: { unread?: string; unreflected?: string } = {},
) =>
  BOOKS.map((b) => {
    const id = bookSlug(b);
    const short = !read.includes(b.testament) || id === except.unread;
    return {
      id,
      chaptersTotal: b.chapters,
      chaptersRead: short ? b.chapters - 1 : b.chapters,
      reflected: reflected.includes(b.testament) && id !== except.unreflected,
    };
  });
const BOTH: Testament[] = ["OT", "NT"];
const earned = (...args: Parameters<typeof bibleAwards>) =>
  Object.fromEntries(bibleAwards(...args).map((a) => [a.id, [...a.earned]]));

describe("the Bible's awards", () => {
  it("count the canon", () => {
    expect(bibleAwards([]).map((a) => [a.name, a.books, a.chapters])).toEqual([
      ["New Testament", 27, 260],
      ["Old Testament", 39, 929],
      ["The whole Bible", 66, 1189],
    ]);
    expect(BIBLE_AWARDS_TOTAL).toBe(15);
  });

  it("start with nothing earned and Explorer next", () => {
    const all = bibleAwards([]);
    expect(bibleAwardsEarned(all)).toBe(0);
    expect(all.map((a) => [a.highest, a.next])).toEqual(
      Array(3).fill([null, "explorer"]),
    );
  });

  it("give a testament Explorer for every chapter, and not one short", () => {
    expect(earned(books(["NT"]))).toEqual({
      whole: [],
      OT: [],
      NT: ["explorer"],
    });
    expect(earned(books(["NT"], [], { unread: "jude" })).NT).toEqual([]);
  });

  it("give Explorer plus once every book is read and reflected on", () => {
    expect(earned(books(["OT"], ["OT"])).OT).toEqual(["explorer", "plus"]);
    expect(
      earned(books(["OT"], ["OT"], { unreflected: "obadiah" })).OT,
    ).toEqual(["explorer"]);
    // reflections alone, on a testament with a chapter to go, earn nothing
    expect(earned(books(["OT"], ["OT"], { unread: "ruth" })).OT).toEqual([]);
  });

  it("give the whole Bible the lower of the two testaments", () => {
    expect(earned(books(BOTH, ["NT"])).whole).toEqual(["explorer"]);
    const both = bibleAwards(books(BOTH, BOTH));
    expect(bibleAwardsEarned(both)).toBe(6);
    expect(both[2]).toMatchObject({ highest: "plus", next: "bronze" });
    const tested = (tests: TestamentTests) =>
      earned(books(BOTH, BOTH), tests).whole;
    expect(tested({ OT: "gold" })).toEqual(["explorer", "plus"]);
    expect(tested({ OT: "bronze", NT: "gold" })).toEqual([
      "explorer",
      "plus",
      "bronze",
    ]);
  });

  it("take a test's tier with those under it, and only once all is read", () => {
    expect(earned(books(["NT"]), { NT: "silver" }).NT).toEqual([
      "explorer",
      "bronze",
      "silver",
    ]);
    expect(earned(books([]), { NT: "gold" }).NT).toEqual([]);
    const all = bibleAwards(books(BOTH, BOTH), { OT: "gold", NT: "gold" });
    expect(bibleAwardsEarned(all)).toBe(BIBLE_AWARDS_TOTAL);
    expect(all[2]).toMatchObject({ highest: "gold", next: null });
  });

  it("name the lowest tier missing when a test came before the reflections", () => {
    const nt = bibleAwards(books(["NT"]), { NT: "bronze" })[0];
    expect(nt).toMatchObject({ highest: "bronze", next: "plus" });
  });
});

describe("the section stamps", () => {
  const stamped = (...args: Parameters<typeof books>) =>
    sectionAwards(books(...args))
      .filter((s) => s.earned)
      .map((s) => s.name);

  it("start with nothing read", () => {
    const all = sectionAwards([]);
    expect(all).toHaveLength(9);
    expect(all.every((s) => s.read === 0 && !s.earned)).toBe(true);
  });

  it("are each earned only on the section's last chapter", () => {
    expect(stamped(BOTH)).toHaveLength(9);
    for (const { id, testament, books: held } of SECTIONS)
      for (const b of held) {
        // one chapter short, in any of its books
        const all = sectionAwards(
          books([testament], [], { unread: bookSlug(b) }),
        );
        const s = all.find((x) => x.id === id)!;
        expect(s).toMatchObject({ earned: false, read: s.chapters - 1 });
        expect(all.filter((x) => x.earned)).toHaveLength(
          SECTIONS.filter((x) => x.testament === testament).length - 1,
        );
      }
  });

  it("need no reflection", () => {
    expect(stamped(["NT"])).toEqual([
      "Gospels and Acts",
      "Paul’s Letters",
      "Other Letters and Revelation",
    ]);
  });
});
