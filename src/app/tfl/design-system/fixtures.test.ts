import { describe, expect, it } from "vitest";
import { findQuoteMismatch } from "@/lib/bible/text-core";
import { IDEA, RUTH_BSB, RUTH_KJV } from "./fixtures";

describe("/tfl/design-system fixtures", () => {
  it("quote only verbatim scripture", () => {
    for (const q of [RUTH_BSB, RUTH_KJV])
      expect(findQuoteMismatch(q.translation, q.ref, q.text)).toBeNull();
  });
  it("cite only sources that exist", () => {
    const ids = new Set(IDEA.sources.map((s) => s.id));
    for (const c of IDEA.claims)
      for (const s of [...c.sources, ...c.positions.flatMap((p) => p.sources)])
        expect(ids).toContain(s);
  });
});
