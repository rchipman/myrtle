import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// word-light-drop-cap-stuck: when the light moves on, the elements the old
// word sat in are marked for a repaint for one frame, so Safari can't leave
// the drop cap or the title's last word lit

class FakeEl {
  attrs = new Set<string>();
  nodeType = 1;
  parentElement = null;
  setAttribute(n: string) {
    this.attrs.add(n);
  }
  removeAttribute(n: string) {
    this.attrs.delete(n);
  }
}
const text = (parent: FakeEl) => ({ nodeType: 3, parentElement: parent });
const range = (start: object, end = start) =>
  ({ startContainer: start, endContainer: end }) as unknown as Range;

let frames: (() => void)[] = [];
const registry = new Map<string, { range: Range; priority: number }>();

beforeEach(() => {
  frames = [];
  registry.clear();
  vi.stubGlobal("requestAnimationFrame", (f: () => void) => frames.push(f));
  vi.stubGlobal(
    "Highlight",
    class {
      priority = 0;
      constructor(public range: Range) {}
    },
  );
  vi.stubGlobal("CSS", { highlights: registry });
  vi.resetModules();
});
afterEach(() => vi.unstubAllGlobals());

describe("setWordLight", () => {
  it("lights one word under the name, at the priority given", async () => {
    const { setWordLight } = await import("./word-light");
    const p = new FakeEl();
    const r = range(text(p));
    setWordLight("follow-word", r, 1);
    expect(registry.get("follow-word")).toMatchObject({
      range: r,
      priority: 1,
    });
  });

  it("marks where the old word sat through a painted frame as the light moves on", async () => {
    const { setWordLight } = await import("./word-light");
    const dropcap = new FakeEl();
    const para = new FakeEl();
    setWordLight("follow-word", range(text(dropcap)));
    const run = () => frames.splice(0).forEach((f) => f());
    run();
    run();
    expect(dropcap.attrs.size).toBe(0);
    setWordLight("follow-word", range(text(para)));
    expect(dropcap.attrs.has("data-word-repaint")).toBe(true);
    // it stays through the next frame, so that frame paints it
    run();
    expect(dropcap.attrs.has("data-word-repaint")).toBe(true);
    run();
    expect(dropcap.attrs.size).toBe(0);
  });

  // word-light-glossary-words: a name's chip (a button) is painted afresh
  // when the light lands on it, and the same word set again marks nothing
  it("marks where the new word sits, once", async () => {
    const { setWordLight } = await import("./word-light");
    const chip = new FakeEl();
    const r = range(text(chip));
    setWordLight("follow-word", r);
    expect(chip.attrs.has("data-word-repaint")).toBe(true);
    frames.splice(0).forEach((f) => f());
    frames.splice(0).forEach((f) => f());
    setWordLight("follow-word", r);
    expect(chip.attrs.size).toBe(0);
  });

  it("marks both ends of a word across elements, and on clearing", async () => {
    const { setWordLight } = await import("./word-light");
    const a = new FakeEl();
    const b = new FakeEl();
    setWordLight("read-word", range(text(a), text(b)));
    setWordLight("read-word");
    expect(registry.has("read-word")).toBe(false);
    expect(a.attrs.has("data-word-repaint")).toBe(true);
    expect(b.attrs.has("data-word-repaint")).toBe(true);
  });
});
