import { beforeEach, describe, expect, it, vi } from "vitest";
import { markStamped, stampedBefore } from "./stamp-seen";

describe("a step's stamp plays once", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
  });

  it("is new until marked, then seen for that step only", () => {
    expect(stampedBefore("deborah-judges")).toBe(false);
    markStamped("deborah-judges");
    markStamped("deborah-judges");
    expect(stampedBefore("deborah-judges")).toBe(true);
    expect(stampedBefore("ruth-bethlehem")).toBe(false);
  });

  it("treats unreadable storage as not seen", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => "not json",
      setItem: () => {},
    });
    expect(stampedBefore("x")).toBe(false);
  });
});
