import { describe, expect, it } from "vitest";
import { ERAS, ribbonEra } from "./story";

describe("the era the ribbon lights", () => {
  it.each(ERAS.map((e) => e.id))("is %s's own on /eras/%s", (id) => {
    // wherever the reader stands on the path
    for (const at of [undefined, ...ERAS.map((e) => e.id)])
      expect(ribbonEra(`/eras/${id}`, at)).toBe(id);
  });

  it("is the reader's place on the path anywhere else, or the start", () => {
    for (const page of ["/", "/eras", "/eras/nowhere", "/read/exile", null]) {
      expect(ribbonEra(page, "exodus")).toBe("exodus");
      expect(ribbonEra(page)).toBe("creation");
    }
  });
});
