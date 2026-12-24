import type { DiveInsert } from "@/lib/content/schema";
import { getPortrait } from "@/lib/art";
import { getContent, once } from "@/lib/content/site-content";
import { isVisible } from "@/lib/content/load";

type Tree = Extract<DiveInsert, { kind: "tree" }>;

/** Person id → the portrait their page wears (stand-ins filled in as the
 * reader has them), for the people Myrtle has written up. */
const personFaces = () =>
  once("diveTreePersonFaces", () => {
    const out = new Map<string, string>();
    for (const e of getContent().entities)
      if (e.kind === "person" && isVisible(e) && e.portrait) {
        const p = getPortrait(e.portrait);
        if (p && p.review !== "rejected") out.set(e.id, p.id);
      }
    return out;
  });

/**
 * A dive tree's medallions (dive-tree-medallions, Rob 2026-12-24: "use the
 * medallions where we have them in the family tree"): tree person id → the
 * portrait of the Myrtle person they are (`person`, else their own id).
 * Someone Myrtle has no page or portrait for is left out: a plain pill.
 */
export function treeFaces(insert: Tree): Record<string, string> {
  const faces = personFaces();
  return Object.fromEntries(
    insert.people.flatMap((p) => {
      const face = faces.get(p.person ?? p.id);
      return face ? [[p.id, face]] : [];
    }),
  );
}
