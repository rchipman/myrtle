import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  markDeckUp,
  markListen,
  startTravel,
  takeDeckUp,
  takeListen,
  takeTravel,
} from "./path-travel";

describe("the move between Path stops", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
    vi.useRealTimers();
  });

  it("hands the board the stop to leave and the stop to reach, once", () => {
    startTravel({ from: "a", to: "b" });
    expect(takeTravel()).toMatchObject({ from: "a", to: "b" });
    expect(takeTravel()).toBeNull();
  });

  it("slides up only the stop the board named, once", () => {
    markDeckUp("b");
    expect(takeDeckUp("c")).toBe(false);
    markDeckUp("b");
    expect(takeDeckUp("b")).toBe(true);
    expect(takeDeckUp("b")).toBe(false);
  });

  it("starts the narrator only on the stop Play named, once", () => {
    markListen("b");
    expect(takeListen("c")).toBe(false);
    markListen("b");
    expect(takeListen("b")).toBe(true);
    expect(takeListen("b")).toBe(false);
  });

  it("keeps Play's request in memory when storage is blocked", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {},
    });
    markListen("b");
    expect(takeListen("b")).toBe(true);
    expect(takeListen("b")).toBe(false);
  });

  it("ignores a flag left over from long ago", () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    startTravel({ from: "a", to: "b" });
    vi.setSystemTime(60_000);
    expect(takeTravel()).toBeNull();
  });
});
