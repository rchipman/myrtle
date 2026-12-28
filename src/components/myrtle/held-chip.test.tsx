import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { trailingMarks } from "@/lib/then-now";
import { ChartLocator } from "./chart-locator";
import { DatedText } from "./date-chip";
import { ProseText } from "./prose-text";

vi.mock("server-only", () => ({}));

/** What each held chip closes on. */
const held = (html: string) =>
  html
    .split('<span class="held-chip">')
    .slice(1)
    .map((x) => x.match(/>([,.;:!?…]+)<\/span>/)?.[1]);
const words = (html: string) => html.replace(/<[^>]*>/g, "");

// design-review-rule-breaks: a chip ends in a glyph, so a line could break
// before the comma after it and start with the comma.
describe("a chip keeps the marks after it on its line", () => {
  it("takes the marks off the front of the text after a chip", () => {
    expect(trailingMarks(", to work it")).toEqual([",", " to work it"]);
    expect(trailingMarks(".” Then")).toEqual([".”", " Then"]);
    expect(trailingMarks(" and on")).toEqual(["", " and on"]);
    expect(trailingMarks("")).toEqual(["", ""]);
  });

  it("holds a comma and a full stop to the chip in prose", () => {
    const html = renderToStaticMarkup(
      <ProseText
        segments={[
          "It fell in ",
          { text: "586 BC", entry: "~586 BC" },
          ", and they came home in ",
          { text: "538 BC", entry: "~538 BC" },
          ".",
        ]}
      />,
    );
    expect(held(html)).toEqual([",", "."]);
    // held once, never dropped or said twice
    expect(html).not.toContain(", and they came home");
    expect(html).toContain(" and they came home in ");
  });

  it("holds them in a claim's dates too, and leaves dateless text alone", () => {
    const html = renderToStaticMarkup(
      <DatedText text="The city fell in 586 BC, the story says." />,
    );
    expect(held(html)).toEqual([","]);
    expect(words(html)).toContain(" the story says.");
    expect(renderToStaticMarkup(<DatedText text="No date, here." />)).toBe(
      "No date, here.",
    );
  });
});

describe("a See it pin", () => {
  it.each(["certain", "likely", "uncertain", "unknown"] as const)(
    "carries %s to its ring, on an open dot that shows it",
    (confidence) => {
      const html = renderToStaticMarkup(
        <ChartLocator
          place={{
            id: "babel",
            name: "Babel",
            lat: 32.5,
            lon: 44.4,
            confidence,
          }}
          href="/atlas"
        />,
      );
      expect(html).toContain(`data-confidence="${confidence}"`);
      const dot = html.match(/class="(atlas-dot[^"]*)"/)?.[1].split(" ");
      expect(dot).toContain("bg-page");
      expect(dot).not.toContain("bg-ink");
    },
  );
});
