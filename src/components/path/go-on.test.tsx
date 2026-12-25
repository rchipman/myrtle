import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { slidesLeft, stampLeft } from "./go-on";

// reflect-stamp-whats-left: the line under Reflect names what a stop still
// needs for its gilt stamp, by pathProgress's rule, and links to that step.
const ideas = [
  { id: "a", title: "A promised son", card: true },
  { id: "b", title: "The ram", card: true },
  { id: "c", title: "No card here", card: false },
];
const row = (toRead: string[], collected: string[], gilt = false) => ({
  gilt,
  toRead,
  collected,
});
const html = (n: ReturnType<typeof stampLeft>) =>
  n === null ? null : renderToStaticMarkup(<>{n}</>);

describe("stampLeft", () => {
  it("says nothing on a gilt stop, or before the records load", () => {
    expect(stampLeft(row([], ["a", "b"], true), ideas)).toBeNull();
    expect(stampLeft(undefined, ideas)).toBeNull();
  });

  it("names one idea to read and its card, linked to its read step", () => {
    const one = [ideas[0]];
    expect(html(stampLeft(row(["a"], []), one))).toBe(
      'Read <a href="#read-1" class="link-underline hover:text-ink">A promised son</a> and win its card to gild this stop’s stamp.',
    );
  });

  it("links a card still to win to its check step", () => {
    const out = html(stampLeft(row([], ["a"]), ideas))!;
    expect(out).toMatch(/^Win the card for .*#check-2.*The ram.* to gild/);
    expect(out).not.toContain("#read-");
  });

  it("names each idea once when all are unread and carded", () => {
    const two = ideas.slice(0, 2);
    const out = html(stampLeft(row(["a", "b"], []), two))!;
    expect(out).toMatch(
      /^Read .*#read-1.* and .*#read-2.*, and win their cards to gild this stop’s stamp\.$/,
    );
    expect(out).not.toContain("#check-");
  });

  it("lists what's left to read and to win together", () => {
    const out = html(stampLeft(row(["b", "c"], ["a"]), ideas))!;
    expect(out).toMatch(
      /^Read .*#read-2.*The ram.* and .*#read-3.*No card here.*, and win the card for .*#check-2.*The ram.* to gild this stop’s stamp\.$/,
    );
  });
});

// stamp-needs-every-slide-read: the line counts the slides read and names
// the first still unread before the ink stamp, a tap away.
describe("slidesLeft", () => {
  const go = () => {};
  const u = (name: string, step = 0, slide = 0) => ({ step, slide, name });

  it("says nothing when every slide is read", () => {
    expect(slidesLeft([], 16, go)).toBeNull();
  });

  it("names a single slide left", () => {
    expect(html(slidesLeft([u("Genesis 10:32", 4, 3)], 16, go))).toBe(
      'Read <button type="button" class="link-underline hover:text-ink">Genesis 10:32</button> to stamp this stop.',
    );
  });

  it("counts what is read, never what is left, and names the first unread", () => {
    const out = html(
      slidesLeft([u("A flood"), u("Genesis 6:5–6", 0, 1)], 16, go),
    )!;
    expect(out).toMatch(
      /^14 of 16 slides read\. Read on from <button[^>]*>A flood<\/button> to stamp this stop\.$/,
    );
  });
});
