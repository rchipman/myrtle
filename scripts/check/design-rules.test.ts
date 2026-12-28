import { describe, expect, it } from "vitest";
import { scan, stripComments } from "./design-rules-lib";

const rules = (path: string, src: string) => scan(path, src).map((f) => f.rule);

describe("design rules: each fails on a planted break", () => {
  it("raw-colour: hex, rgb() and palette classes, not tokens", () => {
    expect(rules("src/a.tsx", `<p className="bg-[#f6eedd]" />`)).toEqual([
      "raw-colour",
    ]);
    expect(rules("src/a.tsx", `const c = "rgba(0, 0, 0, 0.4)";`)).toEqual([
      "raw-colour",
    ]);
    expect(rules("src/a.tsx", `<p className="text-white" />`)).toEqual([
      "raw-colour",
    ]);
    expect(rules("src/a.css", `.x { color: #333; }`)).toEqual(["raw-colour"]);
    // tokens, entities and anchors are fine
    expect(rules("src/a.tsx", `<p className="bg-ink text-on-ink" />`)).toEqual(
      [],
    );
    expect(
      rules("src/a.tsx", `const c = "rgb(var(--ink-rgb) / 0.5)";`),
    ).toEqual([]);
    expect(rules("src/a.tsx", `<p>&#8212; <a href="#top">top</a></p>`)).toEqual(
      [],
    );
  });
  it("raw-colour: token homes may define tokens; masks are alpha", () => {
    expect(
      rules(
        "src/app/globals.css",
        `:root {\n  --x: radial-gradient(\n    #000 10%,\n    transparent);\n}`,
      ),
    ).toEqual([]);
    expect(
      rules(
        "src/app/globals.css",
        `.x { mask-image: linear-gradient(#000, transparent); }`,
      ),
    ).toEqual([]);
    expect(rules("src/components/a.css", `:root { --x: #000; }`)).toEqual([
      "raw-colour",
    ]);
    expect(
      rules("src/styles/design-tokens.css", `.x { color: #333; }`),
    ).toEqual([]);
  });
  it("raw-font-size, raw-radius, raw-spacing", () => {
    expect(rules("src/a.tsx", `<p className="text-[13px]" />`)).toEqual([
      "raw-font-size",
    ]);
    expect(rules("src/a.tsx", `<p style={{ fontSize: 13 }} />`)).toEqual([
      "raw-font-size",
    ]);
    expect(rules("src/a.css", `.x { font-size: 0.8rem; }`)).toEqual([
      "raw-font-size",
    ]);
    expect(rules("src/a.tsx", `<p className="rounded-[7px]" />`)).toEqual([
      "raw-radius",
    ]);
    expect(rules("src/a.css", `.x { border-radius: 4px; }`)).toEqual([
      "raw-radius",
    ]);
    expect(rules("src/a.tsx", `<p className="p-[3px] -mt-[2px]" />`)).toEqual([
      "raw-spacing",
    ]);
    expect(rules("src/a.css", `.x { padding: 0 1.5rem; }`)).toEqual([
      "raw-spacing",
    ]);
    // the scale and the tokens are fine
    expect(
      rules(
        "src/a.tsx",
        `<p className="type-ui-label rounded-md p-4 gap-(--space-2)" />`,
      ),
    ).toEqual([]);
    expect(
      rules(
        "src/a.css",
        `.x { padding: var(--space-3); border-radius: 0; font-size: var(--x); }`,
      ),
    ).toEqual([]);
  });
  it("title-tooltip: a title on a DOM element or a pass-through", () => {
    expect(rules("src/a.tsx", `<button title="Close">x</button>`)).toEqual([
      "title-tooltip",
    ]);
    expect(rules("src/a.tsx", `<Link href="/" title={name}>x</Link>`)).toEqual([
      "title-tooltip",
    ]);
    expect(rules("src/a.tsx", `el.setAttribute("title", t)`)).toEqual([
      "title-tooltip",
    ]);
    // a component's title prop, an iframe's name and data-tip are fine
    expect(rules("src/a.tsx", `<Section title="Ideas">x</Section>`)).toEqual(
      [],
    );
    expect(rules("src/a.tsx", `<iframe title="Map" src="/m" />`)).toEqual([]);
    expect(
      rules(
        "src/a.tsx",
        `<button data-tip="Close" onClick={() => f({ title: 1 })}>x</button>`,
      ),
    ).toEqual([]);
  });
  it("lone-outlined-button: outlined with no filled sibling", () => {
    const lone = `export function A() {
  return (
    <div>
      <p>Done</p>
      <div className="flex">
        <Button variant="secondary">Back</Button>
      </div>
    </div>
  );
}`;
    expect(rules("src/a.tsx", lone)).toEqual(["lone-outlined-button"]);
    const paired = `export function A() {
  return (
    <div>
      <div className="flex">
        <Button>Go on</Button>
        {back && (
          <Button variant="secondary">Back</Button>
        )}
      </div>
    </div>
  );
}`;
    expect(rules("src/a.tsx", paired)).toEqual([]);
    // the filled one's words wrapped onto a line of their own
    const wrapped = paired.replace(
      "<Button>Go on</Button>",
      "<Button>\n          Go on\n        </Button>",
    );
    expect(rules("src/a.tsx", wrapped)).toEqual([]);
    const constant = `const CHOICE = buttonClass("secondary");
export function A() {
  return (
    <section>
      <div className="flex">
        <a href="/" className={CHOICE}>
          Back
        </a>
      </div>
    </section>
  );
}`;
    expect(rules("src/a.tsx", constant)).toEqual(["lone-outlined-button"]);
    // the root of a component can't be judged from inside it
    const root = `function Chip() {
  return (
    <button className={buttonClass("secondary", "sm")}>x</button>
  );
}`;
    expect(rules("src/a.tsx", root)).toEqual([]);
  });
  it("portrait-no-ring: a portrait without its ring", () => {
    expect(
      rules("src/a.tsx", `<Portrait id="moses" size={32} ring={false} />`),
    ).toEqual(["portrait-no-ring"]);
    expect(
      rules(
        "src/a.tsx",
        `<Portrait id="moses" size={32} ring={false} accentRing />`,
      ),
    ).toEqual([]);
    expect(rules("src/a.tsx", `<Portrait id="moses" size={32} />`)).toEqual([]);
  });
  it("card-in-slide: a panel recipe in a Path step's content", () => {
    const slide = "src/components/path/session-parts.tsx";
    expect(rules(slide, `<div className={cn(CARD, "max-w-xl")}>`)).toEqual([
      "card-in-slide",
    ]);
    expect(rules(slide, `<div className="border-t border-rule">`)).toEqual([]);
    expect(
      rules("src/components/home/path-card.tsx", `<div className={CARD}>`),
    ).toEqual([]);
  });
  it("never fires inside a comment", () => {
    expect(
      rules(
        "src/a.tsx",
        `// was #fff and title="x"\nconst u = "https://x.org/#abc";`,
      ),
    ).toEqual([]);
    expect(stripComments(`a /* #fff */ b`)).toBe(`a ${" ".repeat(10)} b`);
    expect(
      rules(
        "src/a.css",
        `/* #fff */ .x { background: url(https://x.org/a.png); }`,
      ),
    ).toEqual([]);
  });
});
