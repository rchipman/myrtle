import { describe, expect, it } from "vitest";
import { passageLink } from "./verse-link";

describe("passageLink", () => {
  it("marks a verse range in its chapter", () => {
    expect(passageLink("Ruth 1:16-17")?.href).toBe(
      "/bible/ruth/1#passage-16-17",
    );
  });
  it("marks one verse", () => {
    expect(passageLink("Ruth 3:10")?.href).toBe("/bible/ruth/3#passage-10-10");
  });
  it("marks a whole chapter to its end", () => {
    expect(passageLink("Ruth 1")?.href).toBe("/bible/ruth/1#passage-1-999");
  });
  it("marks a passage that runs into the next chapter to the end of the first", () => {
    expect(passageLink("Ruth 1:20-2:3")?.href).toBe(
      "/bible/ruth/1#passage-20-999",
    );
  });
  it("gives nothing for text that is not a reference", () => {
    expect(passageLink("Dead Sea Scrolls")).toBeUndefined();
  });
});
