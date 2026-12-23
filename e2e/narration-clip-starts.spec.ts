import { chooseMode } from "./choose-mode";
import { expect, test, type Browser } from "@playwright/test";
import { readFileSync } from "node:fs";

/**
 * Each part of a stop read aloud starts from its first word, when the
 * parts and steps play back to back (narration-step-start-clipped). Rob
 * heard clips start a few words in on his iPhone (Genesis 3:8-9's lead-in
 * from "eaten"); played alone they started clean. The cause: a breath's
 * ticker could fire once more after the breath ended, before the next part
 * began, and the next clip was sent to the breath's length (1.5 s after a
 * reading). It is a race between two timers (WebKit here lost it once
 * unaided: the recap after Genesis 3 started 1.51 s in), so the test makes
 * it certain: each timeout that fires is followed at once by a tick of
 * every interval running.
 *
 * In the Beginning from Check 1 to Check 2, with the page's own timing
 * (the breaths and the step's gap at full length; only the voice runs at
 * four times speed), on Chromium and WebKit: Check 1's line, the move to
 * Idea 2, its idea clip, each lead-in after a reading and the recap. Each
 * narrator clip must start at 0, each reading at its first verse.
 */
/** Idea 2's readings in the order read (its lead-ins in
 * content/paths/narration/whole-story.json): the file and first verse. */
const READINGS: Array<[file: string, verse: number]> = [
  ["BSB_01_Gen_002.mp3", 16],
  ["BSB_01_Gen_003.mp3", 8],
  ["BSB_01_Gen_003.mp3", 23],
];

/** Where a verse starts in its BSB chapter file, in seconds (data/audio/bsb). */
function verseStart(file: string, verse: number) {
  const m = /^BSB_\d+_(\w+)_(\d+)\.mp3$/.exec(file)!;
  const timings = JSON.parse(
    readFileSync(
      new URL(
        `../data/audio/bsb/${m[1]}/${Number(m[2])}.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  ) as { verses: Array<{ v: number; start: number }> };
  return timings.verses.find((v) => v.v === verse)!.start / 1000;
}

type Event = {
  ev: "playing";
  t: number;
  src: string;
  /** currentTime when it fired. */
  at: number;
};

const RATE = 4;

for (const name of ["chromium", "webkit"] as const) {
  test(`every part starts at its top, back to back, ${name}`, async ({
    playwright,
    baseURL,
  }) => {
    test.setTimeout(4 * 60_000);
    const browser: Browser = await playwright[name].launch(
      name === "chromium"
        ? { args: ["--autoplay-policy=no-user-gesture-required"] }
        : {},
    );
    try {
      const page = await browser.newPage({ baseURL });
      await page.setViewportSize({ width: 1280, height: 900 });
      await chooseMode(page, "explorer");
      await page.addInitScript((rate) => {
        const log: Event[] = [];
        (window as unknown as { __log: Event[] }).__log = log;
        const quiet = (el: HTMLMediaElement) => el.src.includes("/audio/beds/");
        const short = (s: string) =>
          s.startsWith("data:") ? "silence" : s.split("/").pop()!.split("?")[0];
        // the race made certain: as each timeout fires, every live interval
        // ticks once more straight after it, as a late tick can
        const ticking = new Map<number, () => void>();
        const every = window.setInterval.bind(window);
        const stop = window.clearInterval.bind(window);
        const later = window.setTimeout.bind(window);
        window.setInterval = ((fn: () => void, ms?: number) => {
          const id = every(fn, ms);
          ticking.set(id, fn);
          return id;
        }) as typeof window.setInterval;
        window.clearInterval = ((id?: number) => {
          if (id !== undefined) ticking.delete(id);
          stop(id);
        }) as typeof window.clearInterval;
        window.setTimeout = ((
          fn: (...args: unknown[]) => void,
          ms?: number,
          ...rest: unknown[]
        ) =>
          later(() => {
            fn(...rest);
            for (const tick of [...ticking.values()]) tick();
          }, ms)) as typeof window.setTimeout;
        const seen = new WeakSet<HTMLMediaElement>();
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
          if (!seen.has(this) && !quiet(this)) {
            seen.add(this);
            this.addEventListener("playing", () => {
              log.push({
                ev: "playing",
                t: performance.now(),
                src: short(this.src),
                at: this.currentTime,
              });
              this.playbackRate = rate;
            });
          }
          if (!quiet(this)) this.muted = true;
          return play.call(this);
        };
      }, RATE);
      await page.goto("/path/in-the-beginning#check-1");
      await page.waitForTimeout(1500);
      await page.locator('[data-listen] button[aria-label="Play"]').click();
      // Go further after Check 1 waits for Play: press it to go on
      await expect
        .poll(() => page.evaluate(() => location.hash), { timeout: 150_000 })
        .toBe("#further-1");
      await page.waitForTimeout(1000);
      await page.locator('[data-listen] button[aria-label="Play"]').click();
      // on through Idea 2 to Check 2
      await expect
        .poll(() => page.evaluate(() => location.hash), { timeout: 150_000 })
        .toBe("#check-2");
      const log = await page.evaluate(
        () => (window as unknown as { __log: Event[] }).__log,
      );

      // each part's first "playing": a narrator's clip from its top; Idea
      // 2's readings, in order, each at its first verse by the chapter's own
      // timings (not where the player sent it, which a late tick moves too)
      const readings = [...READINGS];
      const starts: Array<{ src: string; at: number; want: number }> = [];
      let last = "";
      for (const e of log) {
        if (e.ev !== "playing" || e.src === last) continue;
        last = e.src;
        if (!e.src.startsWith("BSB_")) {
          starts.push({ src: e.src, at: e.at, want: 0 });
          continue;
        }
        const [file, verse] = readings.shift() ?? ["(none)", 0];
        expect(e.src).toBe(file);
        starts.push({ src: e.src, at: e.at, want: verseStart(file, verse) });
      }
      expect(readings).toEqual([]);
      const names = starts.map((s) => s.src);
      expect(names).toContain("_path--check-explorer.mp3");
      expect(names).toContain("_idea--garden-and-the-choice.mp3");
      expect(names).toContain("in-the-beginning--lead-in-gen-3-8-9.mp3");
      expect(names).toContain("in-the-beginning--explorerrecap.mp3");
      const late = starts.filter((s) => Math.abs(s.at - s.want) > 0.05);
      expect(late).toEqual([]);
    } finally {
      await browser.close();
    }
  });
}
