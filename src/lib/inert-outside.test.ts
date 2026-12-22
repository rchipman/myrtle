import { describe, expect, it } from "vitest";
import { inertOutside, type InertNode } from "./inert-outside";

type Node = InertNode & {
  name: string;
  inert: boolean;
  children: Node[];
  dataset: { stayLive?: string };
};
function el(name: string, children: Node[] = [], inert = false): Node {
  const n: Node = { name, children, inert, parentElement: null, dataset: {} };
  for (const c of children) c.parentElement = n;
  return n;
}

// path-stop-skeleton, Codex on 80ef668a: a full-screen skeleton covers the
// whole layout, so the site header, footer and pills under it are out of
// reach too, not only the page in <main>
describe("inertOutside", () => {
  function page() {
    const layer = el("layer");
    const content = el("content");
    const main = el("main", [layer, content]);
    const header = el("header");
    const footer = el("footer");
    const pill = el("pill", [], true);
    const shell = el("shell", [main, footer]);
    const toasts = el("toasts");
    toasts.dataset.stayLive = "";
    const body = el("body", [header, shell, pill, toasts]);
    const head = el("head");
    el("html", [head, body]);
    return {
      ...{ layer, content, main, header, footer, pill, shell, body, head },
      toasts,
    };
  }

  it("makes every part outside the layer inert, the layer's own line not", () => {
    const p = page();
    inertOutside(p.layer);
    expect([p.content, p.header, p.footer, p.pill].every((n) => n.inert)).toBe(
      true,
    );
    expect(
      [p.layer, p.main, p.shell, p.body, p.head].some((n) => n.inert),
    ).toBe(false);
  });

  // Codex on ba90f801: a toast showing as the wait begins sits over the
  // skeleton, so its close button and hover-to-pause keep working
  it("leaves a part marked data-stay-live as it is", () => {
    const p = page();
    inertOutside(p.layer);
    expect(p.toasts.inert).toBe(false);
  });

  it("the undo frees only what it made inert", () => {
    const p = page();
    inertOutside(p.layer)();
    expect([p.content, p.header, p.footer].some((n) => n.inert)).toBe(false);
    expect(p.pill.inert).toBe(true);
  });
});
