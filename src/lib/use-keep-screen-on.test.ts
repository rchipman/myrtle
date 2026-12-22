import { beforeEach, describe, expect, it, vi } from "vitest";
import { holdScreen } from "./use-keep-screen-on";

const release = vi.fn(() => Promise.resolve());
const request = vi.fn(() => Promise.resolve({ release }));
const flush = () => new Promise((r) => setTimeout(r, 0));

/** A page that can hide, show and tell its listeners. */
function fakePage() {
  const listeners = new Set<() => void>();
  return {
    visibilityState: "visible" as DocumentVisibilityState,
    addEventListener: (_: string, f: () => void) => listeners.add(f),
    removeEventListener: (_: string, f: () => void) => listeners.delete(f),
    change(state: DocumentVisibilityState) {
      this.visibilityState = state;
      listeners.forEach((f) => f());
    },
    listeners,
  };
}

beforeEach(() => {
  release.mockClear();
  request.mockClear();
});

describe("holdScreen (keep-screen-on)", () => {
  it("takes the lock, and releases it when told to", async () => {
    const page = fakePage();
    const stop = holdScreen({ request }, page as unknown as Document);
    await flush();
    expect(request).toHaveBeenCalledWith("screen");
    stop();
    expect(release).toHaveBeenCalledTimes(1);
    expect(page.listeners.size).toBe(0);
  });
  it("takes it again when the page returns to view, not while hidden", async () => {
    const page = fakePage();
    holdScreen({ request }, page as unknown as Document);
    await flush();
    page.change("hidden");
    await flush();
    expect(request).toHaveBeenCalledTimes(1);
    page.change("visible");
    await flush();
    expect(request).toHaveBeenCalledTimes(2);
  });
  it("lets a lock that arrives after it was stopped go", async () => {
    const page = fakePage();
    const stop = holdScreen({ request }, page as unknown as Document);
    stop();
    await flush();
    expect(release).toHaveBeenCalledTimes(1);
  });
  it("never keeps two locks after the page hides and returns at once", async () => {
    const page = fakePage();
    const stop = holdScreen({ request }, page as unknown as Document);
    page.change("hidden");
    page.change("visible");
    await flush();
    // two requests went out; one lock is kept, the other let go
    expect(request).toHaveBeenCalledTimes(2);
    expect(release).toHaveBeenCalledTimes(1);
    stop();
    expect(release).toHaveBeenCalledTimes(2);
  });
  it("is silent where the API is missing or refuses", async () => {
    const page = fakePage();
    expect(() =>
      holdScreen(undefined, page as unknown as Document)(),
    ).not.toThrow();
    holdScreen(
      { request: () => Promise.reject(new Error("no")) },
      page as unknown as Document,
    );
    await flush();
  });
});
