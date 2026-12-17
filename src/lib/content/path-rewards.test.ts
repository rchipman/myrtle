import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { pathRewards } from "./path-rewards";
import { visiblePaths } from "./paths";
import { cardQuizzes } from "./site-content";

describe("what a path can earn", () => {
  it("counts a card for each idea of the road that has one, grouped by deck", () => {
    for (const p of visiblePaths()) {
      const r = pathRewards(p.id);
      const want = new Set(
        p.sessions
          .flatMap((s) => s.ideas)
          .filter((id) => cardQuizzes().has(id)),
      );
      expect(r.ideas.length, p.id).toBe(want.size);
      expect(
        r.decks.reduce((n, d) => n + d.count, 0),
        p.id,
      ).toBe(want.size);
    }
  });

  it("names Women of the Bible's decks", () => {
    const r = pathRewards("women-of-the-bible");
    expect(r.ideas).toContain("deborah-and-barak");
    expect(r.decks.map((d) => d.id)).toContain("judges");
  });
});
