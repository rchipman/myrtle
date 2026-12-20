import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  isMediaPath,
  MEDIA_PROBE,
  mediaBase,
  mediaBootScript,
  markFailedPictures,
  mediaUrl,
  onMediaHost,
} from "./media";

describe("media host", () => {
  it("leaves every path alone when no host is set", () => {
    expect(mediaUrl("/art/books/ruth/hero.webp", "")).toBe(
      "/art/books/ruth/hero.webp",
    );
    expect(mediaUrl("/audio/beds/x.mp3", "")).toBe("/audio/beds/x.mp3");
  });

  it("puts art and audio on the host, nothing else", () => {
    const b = "https://media.myrtlebible.org";
    expect(mediaUrl("/art/books/ruth/hero.webp", b)).toBe(
      `${b}/art/books/ruth/hero.webp`,
    );
    expect(mediaUrl("/audio/paths/whole-story/a.mp3", b)).toBe(
      `${b}/audio/paths/whole-story/a.mp3`,
    );
    for (const p of [
      "https://openbible.com/audio/souer/BSB_08_Rut_001_H.mp3",
      "/artists",
      "/read/ruth",
      "blob:https://myrtlebible.org/1",
      "data:image/png;base64,AA",
      "art/no-slash.webp",
    ])
      expect(mediaUrl(p, b)).toBe(p);
    expect(isMediaPath("/audio/")).toBe(true);
    expect(isMediaPath("/audiobook")).toBe(false);
  });

  it("plays readings from the mirror only when it is on", () => {
    const b = "https://media.myrtlebible.org";
    const src = "https://openbible.com/audio/souer/BSB_08_Rut_001.mp3";
    expect(mediaUrl(src, b, false)).toBe(src);
    expect(mediaUrl(src, b, true)).toBe(
      `${b}/readings/openbible.com/audio/souer/BSB_08_Rut_001.mp3`,
    );
    expect(mediaUrl(src, "", true)).toBe(src);
    expect(mediaUrl("https://example.org/a.mp3", b, true)).toBe(
      "https://example.org/a.mp3",
    );
  });

  it("takes only a bare origin, so a typo stops the build", () => {
    expect(mediaBase(undefined)).toBe("");
    expect(mediaBase("  ")).toBe("");
    expect(mediaBase("https://media.myrtlebible.org/")).toBe(
      "https://media.myrtlebible.org",
    );
    expect(mediaBase("http://127.0.0.1:3109")).toBe("http://127.0.0.1:3109");
    for (const bad of [
      "media.myrtlebible.org",
      "http://media.myrtlebible.org",
      "https://media.myrtlebible.org/art",
      "https://media.myrtlebible.org?x=1",
      "https://user@media.myrtlebible.org",
    ])
      expect(() => mediaBase(bad)).toThrow(/NEXT_PUBLIC_MEDIA_BASE/);
  });

  it("knows which audio comes from the host", () => {
    const b = "https://media.myrtlebible.org";
    expect(onMediaHost("/audio/paths/x.mp3", b)).toBe(true);
    expect(onMediaHost("/audio/paths/x.mp3", "")).toBe(false);
    expect(onMediaHost("https://openbible.com/a/b.mp3", b)).toBe(false);
  });
});

/** Runs the boot script against a stand-in page and picture. */
function boot(base: string, probeFails: boolean) {
  const listeners: Record<string, (e: { target: unknown }) => void> = {};
  const html = { dataset: {} as Record<string, string> };
  const probes: string[] = [];
  class Image {
    onerror: (() => void) | null = null;
    set src(v: string) {
      probes.push(v);
      if (probeFails) this.onerror?.();
    }
  }
  const document = {
    documentElement: html,
    addEventListener: (k: string, f: (e: { target: unknown }) => void) =>
      (listeners[k] = f),
  };
  const window = {} as Window;
  new Function("document", "window", "Image", mediaBootScript(base))(
    document,
    window,
    Image,
  );
  return { listeners, html, probes, window };
}

function img(loaded = false, isConnected = true) {
  const a = new Set<string>();
  return {
    tagName: "IMG",
    setAttribute: (k: string) => a.add(k),
    removeAttribute: (k: string) => a.delete(k),
    hasAttribute: (k: string) => a.has(k),
    complete: true,
    naturalWidth: loaded ? 10 : 0,
    isConnected,
    a,
  };
}

describe("media fail soft (media-fail-soft)", () => {
  it("holds a failure until hydration, then marks it, and later ones at once", () => {
    const { listeners, window } = boot("", false);
    const early = img();
    const since = img(true);
    const gone = img(false, false);
    // next/image: its part of the page may hydrate later; FailSoftImage
    // marks it once mounted, never the boot script
    const nimg = img();
    nimg.a.add("data-nimg");
    const nimgLate = img();
    nimgLate.a.add("data-nimg");
    for (const p of [early, since, gone, nimg]) listeners.error({ target: p });
    // React hasn't hydrated: no attribute it didn't render
    expect(early.a.has("data-failed")).toBe(false);
    markFailedPictures(window);
    expect(early.a.has("data-failed")).toBe(true);
    expect(since.a.has("data-failed")).toBe(false);
    expect(gone.a.has("data-failed")).toBe(false);
    expect(nimg.a.has("data-failed")).toBe(false);
    listeners.error({ target: nimgLate });
    expect(nimgLate.a.has("data-failed")).toBe(false);
    const late = img();
    listeners.error({ target: late });
    expect(late.a.has("data-failed")).toBe(true);
    listeners.load({ target: late });
    expect(late.a.has("data-failed")).toBe(false);
    listeners.error({ target: { tagName: "SCRIPT" } });
  });

  it("rests listening only when the media host fails the probe", () => {
    const b = "https://media.myrtlebible.org";
    expect(boot("", true).probes).toEqual([]);
    expect(boot("", true).html.dataset.listening).toBeUndefined();
    const up = boot(b, false);
    expect(up.probes[0]).toMatch(
      new RegExp(`^${b}${MEDIA_PROBE}\\?probe=\\d+$`),
    );
    expect(up.html.dataset.listening).toBeUndefined();
    expect(boot(b, true).html.dataset.listening).toBe("resting");
  });

  it("probes a file that is in the bucket", () => {
    expect(existsSync(join("public", MEDIA_PROBE))).toBe(true);
  });
});
