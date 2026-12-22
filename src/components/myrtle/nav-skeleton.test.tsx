import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({}),
}));
vi.mock("next/link", async () => {
  const { createElement } = await import("react");
  return {
    default: ({ href, children, ...rest }: Record<string, unknown>) =>
      createElement("a", { href, ...rest }, children as never),
    useLinkStatus: () => ({ pending: false }),
  };
});

const { skeletonFor } = await import("./nav-skeleton");
const html = (path: string, from?: string) =>
  renderToStaticMarkup(<>{skeletonFor(path, from)}</>);
const wayOut = (h: string) => h.match(/<a href="([^"]*)" aria-label="([^"]*)"/);

// path-stop-skeleton, Codex on a03722d3: a stop of any path is /path/<stop>,
// and an idea opens from a chapter, a deck or a book, so the skeleton's way
// out turns back to the page being left, not a board or book it guesses.
describe("the full-screen skeletons' way out", () => {
  it("a stop turns back to the page it was opened from", () => {
    const m = wayOut(html("/path/leave-your-country", "/paths/abraham"));
    expect(m?.[1]).toBe("/paths/abraham");
    expect(m?.[2]).toBe("Turn back");
  });

  it("an idea turns back to the chapter it was opened from", () => {
    const h = html("/read/genesis/open/good-world", "/bible/gen/1");
    expect(wayOut(h)?.[1]).toBe("/bible/gen/1");
    // the book's name, from the link, is drawn for real
    expect(h).toContain("Genesis ·");
  });

  it("held with nowhere to turn back to, each goes to its own home", () => {
    expect(wayOut(html("/path/in-the-beginning"))?.[1]).toBe("/path");
    expect(wayOut(html("/read/genesis/open/good-world"))?.[1]).toBe(
      "/read/genesis",
    );
  });
});
