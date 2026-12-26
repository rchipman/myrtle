import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PictureLightbox } from "./picture-lightbox";

// lightbox-credit-focus-ring (Rob, 2026-12-26: "The “Wikipedia commons” is
// circled for some reason in the light box on mobile"): opening focuses the
// viewer itself, so Safari never lands on, and rings, the credit's link.
// Checked in Playwright's WebKit: before, the link took focus with
// :focus-visible on a tap; after, the dialog does and no link is ringed.
describe("picture lightbox focus", () => {
  const html = renderToStaticMarkup(
    <PictureLightbox
      img={
        {
          src: "/art/x.webp",
          alt: "x",
          title: "Thomas Cole, The Garden of Eden, 1828",
          credit: "Public domain",
          sourceUrl: "https://commons.wikimedia.org/wiki/File:x.jpg",
        } as never
      }
    />,
  );
  const dialog = html.slice(html.indexOf("<dialog"));

  it("the dialog can take focus and draws no ring of its own", () => {
    expect(dialog).toMatch(/^<dialog[^>]*tabindex="-1"/);
    expect(dialog).toMatch(/^<dialog[^>]*outline-none/);
  });

  it("nothing inside asks for autofocus (React never writes it)", () => {
    expect(dialog).not.toMatch(/autofocus/i);
  });
});
