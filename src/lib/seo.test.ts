import { describe as group, expect, it } from "vitest";
import { article, breadcrumbs, describe, jsonLd } from "./seo";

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
