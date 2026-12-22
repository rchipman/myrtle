import { expect, test, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";

const json = <T>(file: string): T =>
  JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const manifest = json<Record<string, unknown>>(
  "data/audio/narration/whole-story.json",
);
const path = json<{
  sessions: Array<{ id: string }>;
  sideStops: Array<{ id: string }>;
}>("content/paths/whole-story.json");

/**
 * The Whole Story played through, every stop start to end
 * (whole-story-close-out). Long: about half an hour, so it runs only when
 * asked: PLAYTHROUGH=1 npx playwright test whole-story-playthrough
 * --global-timeout 0. PLAYTHROUGH_STOPS=a,b runs only those stops.
 *
 * Each stop opens fresh (an Explorer, nothing read), Play is pressed, and
 * the voice runs at 16 times speed with the breaths cut short. Where the
 * player waits for the reader (the reflect stop, a Go further invitation)
 * the test presses Play again. A stop passes when its handoff clip has
 * ended, no clip failed to load, every clip lit its words on the slide in
 * view, and the voice never went quiet for 20 s while playing.
 */
test.skip(!process.env.PLAYTHROUGH, "set PLAYTHROUGH=1 to play the path");
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

type Heard = { src: string; at: number; hash: string; lit: boolean | null };
type Probe = { heard: Heard[]; ended: string[]; failed: string[] };

const road = path.sessions.map((s) => s.id);
const side = path.sideStops.map((s) => s.id);
const only = process.env.PLAYTHROUGH_STOPS?.split(",").filter(Boolean);
const keys = Object.keys(manifest);

async function playStop(page: Page, stop: string, preset?: string) {
  await page.addInitScript(() => {
    const probe: Probe = { heard: [], ended: [], failed: [] };
    (window as unknown as { __probe: Probe }).__probe = probe;
    // the breaths, the slide moves and the deck's landing, cut short
    const later = window.setTimeout.bind(window);
    (window as unknown as { __later: typeof later }).__later = later;
    window.setTimeout = ((fn: TimerHandler, ms?: number, ...rest: unknown[]) =>
      later(
        fn,
        ms && ms >= 400 ? Math.max(40, ms / 8) : ms,
        ...rest,
      )) as typeof window.setTimeout;
    const seen = new WeakSet<HTMLMediaElement>();
    const watch = (el: HTMLMediaElement) => {
      seen.add(el);
      el.addEventListener("playing", () => {
        el.playbackRate = 16;
        const h: Heard = {
          src: el.src,
          at: performance.now(),
          hash: location.hash,
          lit: null,
        };
        probe.heard.push(h);
        // once the part has begun, its words are lit on the slide in
        // view, or (a line of the narrator's own) shown in the caption
        later(() => {
          const now = document.querySelector<HTMLElement>(
            "[data-said][data-now], [data-said] [data-v][data-now], .narr-band[data-shown] .atlas-cinema-line",
          );
          if (!now) return void (h.lit = false);
          const r = now.getBoundingClientRect();
          h.lit =
            r.width > 0 &&
            r.bottom > 0 &&
            r.top < innerHeight &&
            r.right > 0 &&
            r.left < innerWidth;
        }, 150);
      });
      el.addEventListener("ended", () => probe.ended.push(el.src));
      el.addEventListener("error", () => probe.failed.push(el.src));
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.playbackRate = 16;
      this.muted = true;
      if (!seen.has(this)) watch(this);
      return play.call(this);
    };
  });
  const bad: string[] = [];
  page.on("response", (r) => {
    if (r.url().includes("/audio/") && r.status() >= 400)
      bad.push(`${r.status()} ${r.url()}`);
  });
  if (preset) {
    // the reader state first (a full load on to the stop)
    await page.goto(`/tfl/state?preset=${preset}&to=/path/${stop}`);
    await page.waitForURL(`**/path/${stop}`);
  } else await page.goto(`/path/${stop}`);
  await page.waitForTimeout(1500);
  const playButton = page.locator('[data-listen] button[aria-label="Play"]');

  const probe = () =>
    page.evaluate(() => (window as unknown as { __probe: Probe }).__probe);
  // a stop ends on its hand-off; the road's last on the path's award
  const handoff =
    stop === road.at(-1)
      ? "/whole-story/_path--award.mp3"
      : `/whole-story/${stop}--handoff.mp3`;
  const voiced = (p: Probe) =>
    p.heard.filter((h) => !h.src.includes("/audio/beds/"));
  // Play, again if a tap landed before the page was ready: the voice has
  // begun before a Play still showing means a wait
  await expect(async () => {
    if (await playButton.isVisible()) await playButton.click();
    await expect
      .poll(async () => voiced(await probe()).length, { timeout: 5_000 })
      .toBeGreaterThan(0);
  }).toPass({ timeout: 60_000 });
  const resumes: string[] = [];
  let quiet = Date.now();
  let count = 0;
  for (;;) {
    await page.waitForTimeout(500);
    const p = await probe();
    if (p.ended.some((s) => s.endsWith(handoff))) break;
    if (voiced(p).length !== count) {
      count = voiced(p).length;
      quiet = Date.now();
    }
    // the player waits for the reader: press Play, as a reader would
    if (await playButton.isVisible()) {
      const last = voiced(p).at(-1)!.src.split("/").pop()!;
      resumes.push(last);
      if (resumes.length > 8) throw new Error(`${stop}: stuck at ${last}`);
      await playButton.click();
      quiet = Date.now();
      continue;
    }
    if (Date.now() - quiet > 20_000)
      throw new Error(
        `${stop}: quiet 20 s after ${p.heard.at(-1)?.src ?? "(nothing)"}`,
      );
  }
  const p = await probe();
  const name = (s: string) => decodeURIComponent(s.split("/").pop()!);
  // a clip's play and the seek after it each fire "playing": one part
  const narr = p.heard
    .filter((h) => h.src.includes("/audio/paths/"))
    .filter((h, i, all) => h.src !== all[i - 1]?.src);
  const unlit = [
    ...new Set(narr.filter((h) => h.lit === false).map((h) => name(h.src))),
  ];
  const heardKeys = new Set(narr.map((h) => name(h.src).replace(/\.mp3$/, "")));
  const unheard = keys
    .filter((k) => k.startsWith(`${stop}/`))
    .filter((k) => !heardKeys.has(k.replace("/", "--")));
  const summary = {
    stop,
    further: narr
      .filter((h) => name(h.src).startsWith("_further--"))
      .map((h) => `${name(h.src)} ${h.hash}`),
    clips: narr.length,
    readings: p.heard.filter(
      (h) =>
        !h.src.includes("/audio/paths/") && !h.src.includes("/audio/beds/"),
    ).length,
    resumes,
    failed: [...p.failed, ...bad],
    unlit,
    unheard,
  };
  console.log(`PLAYTHROUGH ${JSON.stringify(summary)}`);
  if (process.env.PLAYTHROUGH_DEBUG)
    console.log(
      narr
        .map((h) => `${Math.round(h.at)} ${name(h.src)} ${h.hash}`)
        .join("\n"),
    );
  return summary;
}

for (const [width, stops] of [
  [1280, [...road, ...side]],
  [390, ["in-the-beginning", "ruth-in-bethlehem", "he-is-risen"]],
] as const) {
  for (const stop of stops) {
    if (only && !only.includes(stop)) continue;
    test(`${stop} plays through, ${width}`, async ({ page }) => {
      test.setTimeout(10 * 60_000);
      await page.setViewportSize({ width, height: 900 });
      const s = await playStop(page, stop);
      expect(s.failed).toEqual([]);
      expect(s.unlit).toEqual([]);
    });
  }
}

// A fresh reader has no card earned, so no Go further shows and its
// invitation is left out: here the cards of the path's first stops are in.
test("a Go further invitation waits for Play, 1280", async ({ page }) => {
  test.skip(!!only && !only.includes("abrahams-call"));
  test.setTimeout(10 * 60_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  const s = await playStop(page, "abrahams-call", "passport-half");
  expect(s.failed).toEqual([]);
  expect(s.unlit).toEqual([]);
  expect(s.further.length).toBeGreaterThan(0);
  for (const f of s.further) expect(s.resumes).toContain(f.split(" ")[0]);
});

// Every clip the path's manifest names is a file that is there, the Go
// further invitations and the Scholar's lines too, which a fresh Explorer
// never hears.
test("every Whole Story clip is on disk", () => {
  const missing = Object.values(
    manifest as Record<string, { src: string }>,
  ).filter(
    ({ src }) => !existsSync(new URL(`../public${src}`, import.meta.url)),
  );
  expect(missing).toEqual([]);
});
