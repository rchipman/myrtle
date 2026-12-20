import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { stampLeft } from "./go-on";

// reflect-stamp-whats-left: the line under Reflect names what a stop still
// needs for its stamp, by pathProgress's rule, and links to that step.
const ideas = [
  { id: "a", title: "A promised son", card: true },
  { id: "b", title: "The ram", card: true },
  { id: "c", title: "No card here", card: false },
];
const row = (toRead: string[], collected: string[], complete = false) => ({
  complete,
  toRead,
  collected,
});
const html = (n: ReturnType<typeof stampLeft>) =>
  n === null ? null : renderToStaticMarkup(<>{n}</>);

describe("stampLeft", () => {
  it("says nothing on a stamped stop, or before the records load", () => {
    expect(stampLeft(row([], ["a", "b"], true), ideas)).toBeNull();
    expect(stampLeft(undefined, ideas)).toBeNull();
  });

  it("names one idea to read and its card, linked to its read step", () => {
    const one = [ideas[0]];
    expect(html(stampLeft(row(["a"], []), one))).toBe(
      'Read <a href="#read-1" class="link-underline hover:text-ink">A promised son</a> and win its card to stamp this stop.',
    );
  });

  it("links a card still to win to its check step", () => {
    const out = html(stampLeft(row([], ["a"]), ideas))!;
    expect(out).toMatch(/^Win the card for .*#check-2.*The ram.* to stamp/);
    expect(out).not.toContain("#read-");
  });

  it("names each idea once when all are unread and carded", () => {
    const two = ideas.slice(0, 2);
    const out = html(stampLeft(row(["a", "b"], []), two))!;
    expect(out).toMatch(
      /^Read .*#read-1.* and .*#read-2.*, and win their cards to stamp this stop\.$/,
    );
    expect(out).not.toContain("#check-");
  });

  it("lists what's left to read and to win together", () => {
    const out = html(stampLeft(row(["b", "c"], ["a"]), ideas))!;
    expect(out).toMatch(
      /^Read .*#read-2.*The ram.* and .*#read-3.*No card here.*, and win the card for .*#check-2.*The ram.* to stamp this stop\.$/,
    );
  });
});
