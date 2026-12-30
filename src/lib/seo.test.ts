import { describe as group, expect, it } from "vitest";
import {
  aboutPage,
  article,
  bookDescription,
  bookTitle,
  breadcrumbs,
  describe,
  diveTitle,
  entityTitle,
  ideaTitle,
  pathTitle,
  idQualifier,
  eraTitle,
  jsonLd,
  place,
  referenceTitle,
} from "./seo";

const parse = (p: { dangerouslySetInnerHTML: { __html: string } }) =>
  JSON.parse(p.dangerouslySetInnerHTML.__html);

group("jsonLd", () => {
  it("escapes < so no string can close the script tag", () => {
    const p = jsonLd({ name: "</script><b>" });
    expect(p.type).toBe("application/ld+json");
    expect(p.dangerouslySetInnerHTML.__html).not.toContain("<");
    expect(parse(p).name).toBe("</script><b>");
  });
});

group("aboutPage", () => {
  it("is about Myrtle and names Rob, and only his name", () => {
    const a = parse(
      aboutPage({
        name: "About Myrtle",
        description: "D",
        path: "/about",
        modified: "2026-12-30",
      }),
    );
    expect(a["@type"]).toBe("AboutPage");
    expect(new URL(a.url).pathname).toBe("/about");
    expect(a.dateModified).toBe("2026-12-30");
    expect(a.mainEntity["@type"]).toBe("Organization");
    expect(a.mainEntity.name).toBe("Myrtle");
    expect(a.mainEntity.founder).toEqual({
      "@type": "Person",
      name: "Rob Chipman",
    });
  });
});

group("article", () => {
  it("makes paths absolute and gives a nude painting's swap", () => {
    const a = parse(
      article({
        headline: "H",
        description: "D",
        path: "/read/x",
        image: { src: "/a.webp", nudity: true, swap: { src: "/b.webp" } },
      }),
    );
    expect(a.url).toBe("https://myrtlebible.org/read/x");
    expect(a.image).toBe("https://myrtlebible.org/b.webp");
  });
  it("leaves the image out for nudity with no swap", () => {
    const a = parse(
      article({
        headline: "H",
        description: "D",
        path: "/x",
        image: { src: "/a.webp", nudity: true },
      }),
    );
    expect(a.image).toBeUndefined();
  });
  it("carries the content's dates when it has them", () => {
    const a = parse(
      article({
        headline: "H",
        description: "D",
        path: "/x",
        dates: { published: "2026-11-30", modified: "2026-12-18" },
      }),
    );
    expect(a.datePublished).toBe("2026-11-30");
    expect(a.dateModified).toBe("2026-12-18");
    const none = parse(
      article({ headline: "H", description: "D", path: "/x" }),
    );
    expect(none.datePublished).toBeUndefined();
  });
});

group("breadcrumbs", () => {
  it("numbers each step from 1", () => {
    const b = parse(
      breadcrumbs([
        ["Bible", "/bible"],
        ["Genesis 1", "/bible/gen/1"],
      ]),
    );
    expect(
      b.itemListElement.map((x: { position: number }) => x.position),
    ).toEqual([1, 2]);
  });
});

group("describe", () => {
  it("cuts at a word with an ellipsis", () => {
    expect(describe("one two three four", 12)).toBe("one two…");
  });
});

group("search titles", () => {
  it("say what a sheet is, and stay within a result's width", () => {
    expect(entityTitle("person", "Aaron")).toBe(
      "Aaron in the Bible: life and story",
    );
    expect(entityTitle("place", "Babylon")).toBe(
      "Babylon in the Bible: where it was",
    );
    expect(entityTitle("theme", "Covenant")).toBe(
      "Covenant in the Bible: what it means",
    );
    expect(entityTitle("power", "Egypt")).toBe("Egypt in the Bible");
    expect(entityTitle("person", "Nebuchadnezzar of Babylon the Great")).toBe(
      "Nebuchadnezzar of Babylon the Great in the Bible",
    );
    expect(referenceTitle("cubit")).toBe("Cubit in the Bible: then and now");
    expect(bookTitle("Genesis")).toBe("Genesis: summary and key ideas");
    expect(eraTitle("The Age of the Patriarchs")).toBe(
      "The Age of the Patriarchs: people, places and story",
    );
    expect(eraTitle("The Age of the Patriarchs and Judges Long")).toBe(
      "The Age of the Patriarchs and Judges Long",
    );
  });

  it("gives one page each subject, with no product words (round 2)", () => {
    expect(diveTitle("Abraham")).toBe("Abraham in the Bible: the full story");
    expect(entityTitle("person", "Abraham", undefined, { dive: true })).toBe(
      "Abraham in the Bible: quick facts",
    );
    expect(entityTitle("place", "Babylon", undefined, { onMap: true })).toBe(
      "Babylon in the Bible: where it was, on a map",
    );
    expect(
      entityTitle("place", "Kibroth-hattaavah", undefined, { onMap: true }),
    ).toBe("Kibroth-hattaavah in the Bible: map");
    expect(pathTitle("The Christmas Story", 13)).toBe(
      "The Christmas Story in the Bible, in 13 steps",
    );
    expect(pathTitle("Abraham: the friend of God", 8)).toBe(
      "Abraham: the friend of God, in 8 steps",
    );
    expect(pathTitle("Jesus in the Old Testament", 16)).toBe(
      "Jesus in the Old Testament, in 16 steps",
    );
    expect(pathTitle("How We Got the Bible", 11)).toBe(
      "How We Got the Bible, in 11 steps",
    );
    expect(ideaTitle("Balaam's donkey", "Numbers 22")).toBe(
      "Balaam's donkey (Numbers 22): what it means",
    );
    expect(
      ideaTitle("A good world, and people made in God's image", "Genesis 1–2"),
    ).toBe("A good world, and people made in God's image (Genesis 1–2)");
    expect(ideaTitle("Untethered")).toBe("Untethered");
  });

  it("tells two sheets of one name apart by their ids", () => {
    expect(idQualifier("zechariah-father-of-john", "Zechariah")).toBe(
      "father of John",
    );
    expect(idQualifier("amaziah-amos-7-10", "Amaziah")).toBe("Amos 7:10");
    expect(idQualifier("ahaziah-of-israel", "Ahaziah")).toBe("of Israel");
    expect(idQualifier("amaziah", "Amaziah")).toBeUndefined();
    expect(
      entityTitle("person", "Micah", idQualifier("micah-jer-26-18", "Micah")),
    ).toBe("Micah (Jer 26:18) in the Bible: life and story");
  });

  it("opens a book's description on what the book is", () => {
    const d = bookDescription({
      name: "Ruth",
      genre: "history",
      testament: "OT",
      bigIdea:
        "In a dark time, ordinary loyalty and kindness carry a foreign widow into Israel's story, and into the family line of King David.",
    });
    expect(
      d.startsWith("Ruth is a history book of the Old Testament. In a dark"),
    ).toBe(true);
    expect(d.length).toBeLessThanOrEqual(160);
  });

  it("gives a Place its coordinates only when the pin is not uncertain", () => {
    const base = {
      name: "Babylon",
      description: "A city.",
      path: "/glossary/place-babylon",
    };
    const sure = parse(
      place({
        ...base,
        location: { lat: 32.5, lon: 44.4, confidence: "certain" },
      }),
    );
    expect(sure["@type"]).toBe("Place");
    expect(sure.geo.latitude).toBe(32.5);
    const unsure = parse(
      place({ ...base, location: { lat: 1, lon: 2, confidence: "uncertain" } }),
    );
    expect(unsure.geo).toBeUndefined();
  });
});
