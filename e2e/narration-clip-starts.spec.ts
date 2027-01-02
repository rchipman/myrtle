import { chooseMode } from "./choose-mode";
import { silent } from "./silent";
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
 * In the Beginning from Go further 1 to Go further 2, with the page's own timing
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
  ev: "playing" | "pause";
  t: number;
  src: string;
  /** currentTime when it fired. */
  at: number;
};

const RATE = 4;

/** Idea 1 on its own, from its first part to Check 1: its lead-ins include
 * Genesis 1:26-27's, which Rob heard start at "the wording changes" on
 * iPhone Safari (narration-leadin-start-clipped-safari). */
const IDEA_1_READINGS: Array<[file: string, verse: number]> = [
  ["BSB_01_Gen_001.mp3", 1],
  ["BSB_01_Gen_001.mp3", 26],
  ["BSB_01_Gen_001.mp3", 31],
];

const SCENARIOS = [
  {
    label: "Go further 1 to Go further 2",
    readings: READINGS,
    leadIns: ["lead-in-gen-3-8-9"],
  },
  {
    label: "Idea 1",
    readings: IDEA_1_READINGS,
    leadIns: ["lead-in-gen-1-1-3", "lead-in-gen-1-26-27", "lead-in-gen-1-31"],
  },
];

for (const scenario of SCENARIOS)
  for (const name of ["chromium", "webkit"] as const) {
    test(`every part starts at its top, back to back, ${scenario.label}, ${name}`, async ({
      playwright,
      baseURL,
    }) => {
      test.setTimeout(10 * 60_000);
      const browser: Browser = await playwright[name].launch(
        name === "chromium"
          ? { args: ["--autoplay-policy=no-user-gesture-required"] }
          : {},
      );
      try {
        const page = await browser.newPage({ baseURL });
        await page.setViewportSize({ width: 1280, height: 900 });
        await chooseMode(page, "explorer");
        await silent(page);
        // the dev server optimises each picture on first sight, which can
        // outlast a run; a picture that fails to load lets its description
        // go on (slide-art-fullscreen), so the clips' starts are what's timed
        await page.route("**/_next/image**", (route) => route.abort());
        await page.addInitScript((rate) => {
          const log: Event[] = [];
          (window as unknown as { __log: Event[] }).__log = log;
          // the beds stay out of the log and at their own speed
          const bed = (el: HTMLMediaElement) => el.src.includes("/audio/beds/");
          const short = (s: string) =>
            s.startsWith("data:")
              ? "silence"
              : s.split("/").pop()!.split("?")[0];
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
            if (!seen.has(this) && !bed(this)) {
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
              this.addEventListener("pause", () => {
                log.push({
                  ev: "pause",
                  t: performance.now(),
                  src: short(this.src),
                  at: this.currentTime,
                });
              });
            }
            return play.call(this);
          };
        }, RATE);
        const idea1 = scenario.label === "Idea 1";
        await page.goto(
          idea1
            ? "/path/in-the-beginning#read-1"
            : "/path/in-the-beginning#further-1",
        );
        await page.waitForTimeout(1500);
        await page.locator('[data-listen] button[aria-label="Play"]').click();
        if (!idea1) {
          // Go further gives its invitation and waits for Play: once it is
          // quiet, press it to go on
          await expect(
            page.locator('[data-listen] button[aria-label="Pause"]'),
          ).toBeVisible();
          await page.locator('[data-listen] button[aria-label="Play"]').click();
        }
        // on through the idea and its check to the Go further that waits
        await expect
          .poll(() => page.evaluate(() => location.hash), {
            timeout: 480_000,
            intervals: [2000],
          })
          .toBe(idea1 ? "#further-1" : "#further-2");
        const log = await page.evaluate(
          () => (window as unknown as { __log: Event[] }).__log,
        );

        // each part's first "playing": a narrator's clip from its top; Idea
        // 2's readings, in order, each at its first verse by the chapter's own
        // timings (not where the player sent it, which a late tick moves too)
        const readings = [...scenario.readings];
        const starts: Array<{ src: string; at: number; want: number }> = [];
        let last = "";
        // an idea's clip stops at a slide's end for that slide's picture and
        // goes on from there (picture-told-after-its-own-slide)
        const left = new Map<string, number>();
        // Go further's own passage is read before Idea 2 (go-further-narrated);
        // the verses timed are the idea's
        let inIdea = idea1;
        for (const e of log) {
          if (e.ev === "pause") {
            if (e.src === last) left.set(e.src, e.at);
            continue;
          }
          if (e.src === last) continue;
          last = e.src;
          if (e.src === "_idea--garden-and-the-choice.mp3") inIdea = true;
          const from = left.get(e.src);
          if (e.src.startsWith("_idea--") && from !== undefined) {
            expect(Math.abs(e.at - from)).toBeLessThan(0.3);
            continue;
          }
          if (!e.src.startsWith("BSB_")) {
            starts.push({ src: e.src, at: e.at, want: 0 });
            continue;
          }
          if (!inIdea) continue;
          const [file, verse] = readings.shift() ?? ["(none)", 0];
          // Myrtle's own copies of the readings are .m4a (readings-mirror-r2)
          expect(e.src.replace(/\.m4a$/, ".mp3")).toBe(file);
          starts.push({ src: e.src, at: e.at, want: verseStart(file, verse) });
        }
        expect(readings).toEqual([]);
        const names = starts.map((s) => s.src);
        for (const l of scenario.leadIns)
          expect(names).toContain(`in-the-beginning--${l}.mp3`);
        if (!idea1) {
          expect(names).toContain("handoff.mp3");
          expect(names).toContain("_idea--garden-and-the-choice.mp3");
          expect(names).toContain("in-the-beginning--explorerrecap.mp3");
        }
        const late = starts.filter((s) => Math.abs(s.at - s.want) > 0.05);
        expect(late).toEqual([]);
      } finally {
        await browser.close();
      }
    });
  }
