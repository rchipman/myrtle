import { describe, expect, it } from "vitest";
import { BOOKS } from "@/lib/bible/books";
import { storyArc } from "./arc";

describe("storyArc", () => {
  it("places every book exactly once", () => {
    const placed = storyArc().flatMap((e) => e.books.map((b) => b.osis));
    expect(placed).toHaveLength(BOOKS.length);
    expect(new Set(placed).size).toBe(BOOKS.length);
  });

  it("marks traditional dates as about", () => {
    const arc = storyArc();
    expect(arc.find((e) => e.id === "creation")?.when).toBeNull();
    expect(arc.find((e) => e.id === "exodus")?.when).toBe(
      "about 1500 to 1200 BC",
    );
    expect(arc.find((e) => e.id === "kingdom")?.when).toBe("1050 to 930 BC");
    expect(arc.find((e) => e.id === "jesus")?.when).toBe("6 BC to AD 33");
  });
});
