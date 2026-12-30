import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { QuoteBlock, QuoteStack, type QuoteView } from "./quote-block";

const short: QuoteView = {
  ref: "Ruth 1:16",
  translation: "BSB",
  text: "Your people will be my people.",
};
const long: QuoteView = {
  ref: "Psalm 23:1–3",
  translation: "BSB",
  text: "One. Two. Three.",
  numbers: [
    { at: 0, n: 1 },
    { at: 5, n: 2 },
    { at: 10, n: 3 },
  ],
};
const count = (html: string, bit: string) => html.split(bit).length - 1;
/** The name comes before the words in the page, so it is read out first. */
const namedFirst = (html: string) =>
  html.indexOf("<cite") >= 0 &&
  html.indexOf("<cite") < html.indexOf("<blockquote");

describe("where a quote names itself", () => {
  it("puts a short quote's name after its words", () => {
    const html = renderToStaticMarkup(<QuoteBlock quote={short} />);
    expect(count(html, "<cite")).toBe(1);
    expect(namedFirst(html)).toBe(false);
  });

  it("puts a long quote's name before its words, once", () => {
    const html = renderToStaticMarkup(<QuoteBlock quote={long} />);
    expect(count(html, "<cite")).toBe(1);
    expect(namedFirst(html)).toBe(true);
    // what comes after reading stays under the words
    expect(html.indexOf("Go to Psalm")).toBeGreaterThan(
      html.indexOf("</blockquote>"),
    );
  });

  it("names every passage of a stack before its words", () => {
    const html = renderToStaticMarkup(<QuoteStack quotes={[short, short]} />);
    for (const part of html.split("</blockquote>").slice(0, 2))
      expect(part).toContain("<cite");
  });

  it("takes a placement set by hand", () => {
    expect(
      namedFirst(
        renderToStaticMarkup(<QuoteBlock quote={short} caption="above" />),
      ),
    ).toBe(true);
    expect(
      namedFirst(
        renderToStaticMarkup(<QuoteBlock quote={long} caption="below" />),
      ),
    ).toBe(false);
  });

  it("doesn't repeat a name its holder has just given", () => {
    const html = renderToStaticMarkup(<QuoteBlock quote={long} named />);
    expect(html).not.toContain("<cite");
    expect(html.indexOf(">BSB<")).toBeLessThan(html.indexOf("<blockquote"));
  });

  it("leaves the bare form with no name", () => {
    expect(
      renderToStaticMarkup(<QuoteBlock quote={long} bare />),
    ).not.toContain("<cite");
  });
});
