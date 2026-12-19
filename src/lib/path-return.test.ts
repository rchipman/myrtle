import { beforeEach, describe, expect, it, vi } from "vitest";

// the tab's storage and window, as small as the module needs
const store = new Map<string, string>();
vi.stubGlobal("sessionStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
});
vi.stubGlobal("window", new EventTarget());
import {
  RETURN_KEY,
  RETURN_TTL,
  clearReturn,
  getReturn,
  markReturnEnded,
  parseReturn,
  returnCardDue,
  setReturn,
} from "./path-return";

const step = { session: "ruth-1", n: 2, title: "Step 2", step: "read" };

describe("the way back from a Path step", () => {
  beforeEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it("ends the reading on the Return card once, then lets later chapters go on", () => {
    setReturn(step);
    expect(returnCardDue(getReturn(), "/read/ruth/1")).toBe(true);
    markReturnEnded("/read/ruth/1");
    // the same chapter again still gets its card; the next one doesn't
    expect(returnCardDue(getReturn(), "/read/ruth/1")).toBe(true);
    expect(returnCardDue(getReturn(), "/read/ruth/2")).toBe(false);
    // the way back itself is still offered (the bar, the pill)
    expect(getReturn()?.session).toBe("ruth-1");
  });

  it("is gone once dismissed", () => {
    setReturn(step);
    clearReturn();
    expect(getReturn()).toBeNull();
    expect(returnCardDue(getReturn(), "/read/ruth/1")).toBe(false);
  });

  it("runs out an hour after the reader left the step", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    setReturn(step);
    expect(getReturn()).not.toBeNull();
    vi.setSystemTime(1_000_000 + RETURN_TTL + 1);
    expect(getReturn()).toBeNull();
  });

  it("a fresh send from a step starts over", () => {
    setReturn(step);
    markReturnEnded("/read/ruth/1");
    setReturn(step);
    expect(getReturn()?.ended).toBeUndefined();
    expect(returnCardDue(getReturn(), "/read/ruth/2")).toBe(true);
  });

  it("reads the stored shape, ended included, and refuses a bad one", () => {
    const raw = JSON.stringify({ ...step, at: 5, ended: "/read/ruth/1" });
    expect(parseReturn(raw)?.ended).toBe("/read/ruth/1");
    expect(
      parseReturn(JSON.stringify({ ...step, at: 5, ended: 3 })),
    ).toBeNull();
    sessionStorage.setItem(RETURN_KEY, "{");
    expect(getReturn()).toBeNull();
  });
});
