import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BookCover } from "./book-cover";
import { PagePicture } from "./idea-page-parts";
import { RoundPic } from "./round-pic";

// idea-page-no-empty-slot (Rob, 2026-12-25: "if there is no picture we dont
// want the layout to leave space for a placehodler"): with no picture, these
// draw nothing, so the layout around them closes up.
describe("no empty picture slot", () => {
  it("an idea page's slot with only a brief draws nothing", () => {
    const html = renderToStaticMarkup(
      <PagePicture slot={{ brief: "Micah at the city gate" } as never} />,
    );
    expect(html).toBe("");
  });

  it("a book with no cover draws no frame", () => {
    expect(
      renderToStaticMarkup(<BookCover cover={undefined} sizes="40px" />),
    ).toBe("");
  });

  it("a story with neither picture nor number draws no ring; a number stays", () => {
    expect(renderToStaticMarkup(<RoundPic size={40} />)).toBe("");
    expect(renderToStaticMarkup(<RoundPic size={40} n={3} />)).toContain(">3<");
  });
});
