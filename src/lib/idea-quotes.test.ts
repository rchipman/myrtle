import { expect, it } from "vitest";
import { quotesTogether } from "./idea-quotes";

const q = (ref: string, text: string, translation = "BSB") => ({
  ref,
  text,
  translation,
});

it("reads a verse once when a longer quote holds it", () => {
  const long = q("Gen 22:11-12", "Just then. Do not lay a hand on the boy.");
  const short = q("Gen 22:12", "Do not lay a hand on the boy.");
  expect(quotesTogether([short, long])).toEqual([long]);
});

it("keeps the same words from two places, or in two translations", () => {
  const refrain = [
    q("Judg 17:6", "In those days there was no king."),
    q("Judg 21:25", "In those days there was no king."),
    q("Judg 21:25", "In those days there was no king.", "KJV"),
  ];
  expect(quotesTogether(refrain)).toEqual(refrain);
});

it("keeps one of two quotes that are the same", () => {
  const same = q("Ruth 1:16", "Where you go, I will go.");
  expect(quotesTogether([same, { ...same }])).toEqual([same]);
});
