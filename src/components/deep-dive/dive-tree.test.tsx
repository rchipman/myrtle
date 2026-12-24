import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DiveTree } from "./dive-interactive";
import { treeFaces } from "@/lib/content/dive-tree";
import { getContent, visibleDives } from "@/lib/content/site-content";
import { isVisible } from "@/lib/content/load";
import { getPortrait, portraitSrc } from "@/lib/art";

vi.mock("server-only", () => ({}));

// dive-tree-medallions: a dive's family tree shows each person's medallion
// where Myrtle has one, in their pill and larger beside their name when open.
const trees = visibleDives().flatMap((d) =>
  d.sections.flatMap((s) =>
    s.inserts.flatMap((i) =>
      i.kind === "tree" ? [{ dive: d.id, tree: i }] : [],
    ),
  ),
);
const people = new Map(
  getContent()
    .entities.filter((e) => e.kind === "person" && isVisible(e))
    .map((e) => [e.id, e]),
);

describe("a dive's family tree medallions", () => {
  it("has trees to check", () => {
    expect(trees.length).toBeGreaterThanOrEqual(2);
  });

  it("links every person to a Myrtle person that exists", () => {
    for (const { tree } of trees)
      for (const p of tree.people)
        if (p.person) expect(people.has(p.person), p.person).toBe(true);
  });

  it("gives a face to every tree person whose Myrtle person has a portrait", () => {
    for (const { tree } of trees) {
      const faces = treeFaces(tree);
      for (const p of tree.people) {
        const e = people.get(p.person ?? p.id);
        const usable =
          e?.portrait && getPortrait(e.portrait)?.review !== "rejected"
            ? getPortrait(e.portrait)?.id
            : undefined;
        expect(faces[p.id], p.id).toBe(usable);
      }
    }
  });

  it("shows Moses, Aaron and Miriam on the Moses tree, Abram and Sarai on Abraham's", () => {
    const faces = (dive: string) =>
      treeFaces(trees.find((t) => t.dive === dive)!.tree);
    expect(Object.keys(faces("moses"))).toEqual(
      expect.arrayContaining(["moses", "aaron", "miriam"]),
    );
    expect(Object.keys(faces("abraham"))).toEqual(
      expect.arrayContaining(["abram", "sarai"]),
    );
  });

  it("renders each face in its pill, and none for the rest", () => {
    for (const { tree } of trees) {
      const faces = treeFaces(tree);
      const html = renderToStaticMarkup(
        <DiveTree insert={tree} faces={faces} />,
      );
      for (const p of tree.people) {
        const pill = html.match(
          new RegExp(
            `<button[^>]*data-tree-person="${p.id}"[^>]*>(.*?)</button>`,
          ),
        )?.[1];
        expect(pill, p.id).toBeDefined();
        // 28px: the face crop (Portrait takes it at 40px and under)
        if (faces[p.id])
          expect(pill, p.id).toContain(
            encodeURIComponent(portraitSrc(faces[p.id], "face")),
          );
        else expect(pill, p.id).not.toContain("<img");
      }
    }
  });

  it("shows the open person's medallion larger beside their name", () => {
    // the tree opens on its root: a Moses-rooted cut of the Moses tree
    const moses = trees.find((t) => t.dive === "moses")!.tree;
    const cut = {
      ...moses,
      people: moses.people
        .filter((p) => ["moses", "gershom", "eliezer"].includes(p.id))
        .map((p) => (p.id === "moses" ? { ...p, parent: undefined } : p)),
    };
    const faces = treeFaces(cut);
    const html = renderToStaticMarkup(<DiveTree insert={cut} faces={faces} />);
    const panel = html.slice(html.indexOf('aria-live="polite"'));
    // 72px: the small medallion file (96px and under)
    expect(panel).toContain(
      encodeURIComponent(portraitSrc(faces.moses, "medallion-sm")),
    );
    expect(panel).toContain('width="72"');
  });
});
