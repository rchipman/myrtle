import { describe, expect, it } from "vitest";
import { pictureKeys, workOf } from "./picture-work";

const C = "https://commons.wikimedia.org/wiki/";

describe("workOf (go-further-same-picture-two-files)", () => {
  it("names two files of one Commons file as one work", () => {
    const a = {
      src: "/art/paths/x.webp",
      sourceUrl: `${C}File:Carl_Bloch_-_A.jpg`,
    };
    const b = {
      src: "/art/ideas/y.webp",
      sourceUrl: `${C}File:Carl%20Bloch%20-%20a.jpg`,
    };
    expect(workOf(a)).toBe(workOf(b));
  });

  it("keeps a '?' that is part of the title", () => {
    const a = {
      src: "/a.webp",
      sourceUrl: `${C}File:Toulouse(?),_Fol._238r.tif`,
    };
    const b = {
      src: "/b.webp",
      sourceUrl: `${C}File:Toulouse(%3F),_Fol._247v.jpg`,
    };
    expect(workOf(a)).not.toBe(workOf(b));
  });

  it("leaves a picture citing another page, or none, its own work", () => {
    const page = "https://www.metmuseum.org/art/collection";
    expect(workOf({ src: "/a.webp", sourceUrl: page })).toBe("/a.webp");
    expect(workOf({ src: "/b.webp", sourceUrl: page })).toBe("/b.webp");
    expect(workOf({ src: "/c.webp" })).toBe("/c.webp");
  });

  it("knows a picture by its file, its swap's and both works", () => {
    const keys = pictureKeys({
      src: "/a.webp",
      sourceUrl: `${C}File:A.jpg`,
      swap: { src: "/a-swap.webp", sourceUrl: `${C}File:A.jpg` },
    });
    expect(keys).toEqual([
      "/a.webp",
      "work:file:a.jpg",
      "/a-swap.webp",
      "work:file:a.jpg",
    ]);
  });
});
