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
  arriveAtPage,
  claimReturnChapter,
  clearReturn,
  getReturn,
  parseReturn,
  returnCardDue,
  returnHref,
  returnSession,
  setPageReturn,
  setReturn,
  subscribeReturn,
} from "./path-return";

const step = { session: "ruth-1", n: 2, title: "Step 2", step: "read" };

describe("the way back from a Path step", () => {
  beforeEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it("ends only the passage's reading on the Return card", () => {
    setReturn(step);
    claimReturnChapter("/bible/ruth/1");
    // the next chapter opened doesn't take it over
    claimReturnChapter("/bible/ruth/2");
    expect(returnCardDue(getReturn(), "/bible/ruth/1")).toBe(true);
    // read silently or cut short, then listened on: Ruth 2 goes on as usual
    expect(returnCardDue(getReturn(), "/bible/ruth/2")).toBe(false);
    // the way back itself is still offered (the bar, the pill)
    expect(returnSession(getReturn())).toBe("ruth-1");
  });

  it("is gone once dismissed", () => {
    setReturn(step);
    clearReturn();
    expect(getReturn()).toBeNull();
    expect(returnCardDue(getReturn(), "/bible/ruth/1")).toBe(false);
  });

  it("runs out an hour after the reader left the step, and says so", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    setReturn(step);
    const changed = vi.fn();
    const stop = subscribeReturn(changed);
    expect(getReturn()).not.toBeNull();
    vi.advanceTimersByTime(RETURN_TTL + 1);
    expect(changed).toHaveBeenCalled();
    expect(getReturn()).toBeNull();
    stop();
  });

  it("a fresh send from a step starts over", () => {
    setReturn(step);
    claimReturnChapter("/bible/ruth/1");
    setReturn(step);
    expect(getReturn()?.chapter).toBeUndefined();
    claimReturnChapter("/bible/ruth/2");
    expect(returnCardDue(getReturn(), "/bible/ruth/2")).toBe(true);
  });

  it("reads the stored shape, chapter included, and refuses a bad one", () => {
    const raw = JSON.stringify({ ...step, at: 5, chapter: "/bible/ruth/1" });
    expect(parseReturn(raw)?.chapter).toBe("/bible/ruth/1");
    expect(
      parseReturn(JSON.stringify({ ...step, at: 5, chapter: 3 })),
    ).toBeNull();
    sessionStorage.setItem(RETURN_KEY, "{");
    expect(getReturn()).toBeNull();
  });
});

describe("the way back to an idea's page", () => {
  const page = "/read/ruth/boaz-notices";
  beforeEach(() => sessionStorage.clear());

  it("leads to the page, and is done with once back on it", () => {
    setPageReturn(page, "Boaz notices");
    claimReturnChapter("/bible/ruth/2");
    expect(returnHref(getReturn()!)).toBe(page);
    expect(returnCardDue(getReturn(), "/bible/ruth/2")).toBe(true);
    arriveAtPage("/read/ruth/where-you-go");
    expect(getReturn()).not.toBeNull();
    arriveAtPage(page);
    expect(getReturn()).toBeNull();
  });

  it("keeps the Path step the reader came from under it", () => {
    setReturn(step);
    // two trips to the Bible from the idea still hold one step
    setPageReturn(page, "Boaz notices");
    setPageReturn(page, "Boaz notices");
    expect(returnHref(getReturn()!)).toBe(page);
    expect(returnSession(getReturn())).toBe("ruth-1");
    arriveAtPage(page);
    expect(returnHref(getReturn()!)).toBe("/path/ruth-1#read");
  });

  it("refuses an address that isn't an idea's page", () => {
    for (const bad of ["https://x.example/a/b", "//x/y", "/read/ruth"])
      expect(
        parseReturn(JSON.stringify({ page: bad, title: "x", at: 5 })),
      ).toBeNull();
  });
});
