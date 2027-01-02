import { expect, test, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";

const PATH = process.env.PLAYTHROUGH_PATH ?? "whole-story";
const json = <T>(file: string): T =>
  JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const manifest = json<Record<string, { src: string; text?: string }>>(
  `data/audio/narration/${PATH}.json`,
);
type Stop = {
  id: string;
  sketch?: { src?: string };
  picture?: { src?: string; swap?: { src?: string } };
};
const path = json<{ sessions: Stop[]; sideStops?: Stop[] }>(
  `content/paths/${PATH}.json`,
);

/**
 * The Whole Story played through, every stop start to end
 * (whole-story-close-out). Long: about half an hour, so it runs only when
 * asked (PLAYTHROUGH_PATH=<path> plays another path, narration-polish-rollout): PLAYTHROUGH=1 npx playwright test whole-story-playthrough
 * --global-timeout 0. PLAYTHROUGH_STOPS=a,b runs only those stops.
 *
 * Each stop opens fresh (an Explorer, nothing read), Play is pressed, and
 * the voice runs at 16 times speed with the breaths cut short. Where the
 * player waits for the reader (the reflect stop, a Go further invitation)
 * the test presses Play again. A stop passes when its handoff clip has
 * ended, no clip failed to load, every clip lit its own words (on the
 * slide in view, or in the caption) and every reading a verse in view,
 * every clip of the stop an Explorer should hear was heard, the reflect
 * stop waited, and the voice never went quiet for 20 s while playing.
 */
test.skip(!process.env.PLAYTHROUGH, "set PLAYTHROUGH=1 to play the path");
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

type Heard = {
  src: string;
  at: number;
  hash: string;
  /** Something lit in view: a block of words, a verse or the caption. */
  lit: boolean | null;
  /** A verse lit in view (a reading). */
  verse: boolean | null;
  /** The lit block's and the caption's words, to match the clip's. */
  text: string;
};
type Probe = {
  heard: Heard[];
  ended: string[];
  failed: string[];
  /** The readings seen with a verse lit in view while they played. */
  verseLit: Record<string, true>;
  /** How far the voice has played, in s, so a long reading (Genesis 27,
   * 23 s at 16 times) is not taken for a silence. */
  played: number;
};

const road = path.sessions.map((s) => s.id);
const side = (path.sideStops ?? []).map((s) => s.id);
const only = process.env.PLAYTHROUGH_STOPS?.split(",").filter(Boolean);
const keys = Object.keys(manifest);
const narration = json<{
  stops: Record<string, { leadIns?: Record<string, string> }>;
}>(`content/paths/narration/${PATH}.json`);
/** As narrate.mjs names a lead-in. */
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
/** A numbered book as the voice says it ("Second Timothy") and the page prints it ("2 Timothy"). */
const SPOKEN_BOOK_NUMBER =
  /\b(first|second|third) (samuel|kings|chronicles|corinthians|thessalonians|timothy|peter|john)\b/g;
const BOOK_NUMBER: Record<string, string> = {
  first: "1",
  second: "2",
  third: "3",
};
const norm = (s: string) =>
  s
    // a reference in parentheses the voice leaves out, as spoken() does
    // ("family line (1:1-17) is set out")
    .replace(/\s*\([^)]*\d+:\d+[^)]*\)/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(
      SPOKEN_BOOK_NUMBER,
      (_, n: string, book: string) => `${BOOK_NUMBER[n]} ${book}`,
    )
    // a reference as the voice says it ("chapter 11, verse 9", "1 to 19")
    // and the page prints it ("11:9", "1-19")
    .replace(/\b(chapters?|verses?) (?=\d)/g, "")
    .replace(/\b(\d+) to (?=\d)/g, "$1 ")
    // what the voice spells out: "St Paul", "Jeroboam II", "King Jr"
    .replace(/\bst\b/g, "saint")
    .replace(/\bjr\b/g, "junior")
    .replace(/\biii\b/g, "the third")
    .replace(/\bii\b/g, "the second")
    .trim();
/**
 * A clip's first words, as the page prints them. The voiced script respells
 * a hard name ("nay-OH-mee") that the page prints as it is spelled, so the
 * words are taken from the first run of three words between respelled ones.
 */
const opening = (key: string) => {
  const runs = (manifest[key]?.text ?? "")
    .split(/\s+/)
    .reduce<string[][]>(
      (all, w) =>
        /-/.test(w) && /[A-Z]{2}/.test(w)
          ? [...all, []]
          : [...all.slice(0, -1), [...all.at(-1)!, w]],
      [[]],
    )
    .map((r) => norm(r.join(" ")).split(" ").filter(Boolean));
  const best =
    runs.find((r) => r.length >= 3) ?? runs.find((r) => r.length) ?? [];
  return (best.length ? best : [""]).slice(0, 5).join(" ");
};

/**
 * A narration clip by its path under the path's folder (a Go further's
 * reading sits in a folder of its own: _further--<idea>/deeper-1.mp3,
 * go-further-narrated), anything else by its file.
 */
const clipName = (s: string) => {
  const f = s.split("?")[0];
  const under = f.match(/\/audio\/paths\/[^/]+\/(.+)$/)?.[1];
  return decodeURIComponent(under ?? f.split("/").pop()!);
};

async function playStop(page: Page, stop: string, preset?: string) {
  await page.addInitScript(() => {
    const probe: Probe = {
      heard: [],
      ended: [],
      failed: [],
      verseLit: {},
      played: 0,
    };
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
    const inView = (el: Element) => {
      const r = el.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.bottom > 0 &&
        r.top < innerHeight &&
        r.right > 0 &&
        r.left < innerWidth
      );
    };
    // a reading's verse lit in view (a passage's verse, or a one-verse
    // card's whole block), watched every 100 ms while it plays
    let voice: HTMLMediaElement | null = null;
    setInterval(() => {
      if (!voice || voice.paused) return;
      probe.played = voice.currentTime;
      const lit = [
        ...document.querySelectorAll(
          "[data-said][data-now], [data-said] [data-now]",
        ),
      ];
      if (lit.some((e) => inView(e))) probe.verseLit[voice.src] = true;
    }, 100);
    const watch = (el: HTMLMediaElement) => {
      seen.add(el);
      el.addEventListener("playing", () => {
        el.playbackRate = 16;
        if (!el.src.includes("/audio/beds/")) voice = el;
        const h: Heard = {
          src: el.src,
          at: performance.now(),
          hash: location.hash,
          lit: null,
          verse: null,
          text: "",
        };
        probe.heard.push(h);
        // once the part has begun, its words are lit on the slide in
        // view, or (a line of the narrator's own) shown in the caption;
        // looked at twice, as a reading's first verse lights on a tick
        const look = () => {
          const marked = [
            ...document.querySelectorAll<HTMLElement>(
              "[data-said][data-now], .narr-band[data-shown] .atlas-cinema-line",
            ),
          ];
          const lit = marked.filter(inView);
          const verses = [
            // a verse of a passage, or a one-verse card's whole verse
            ...document.querySelectorAll(
              "[data-said][data-now], [data-said] [data-now]",
            ),
          ].filter(inView);
          h.verse ||= verses.length > 0;
          h.lit ||= lit.length > 0 || h.verse;
          // the words as the word light counts them: a Then & Now chip's
          // label for screen readers, a note mark and the like left out
          // (stop-narrator's NOT_TEXT)
          const shown = (e: HTMLElement) => {
            const c = e.cloneNode(true) as HTMLElement;
            for (const x of c.querySelectorAll(
              'sup, svg, [popover], [aria-hidden="true"], [role="tooltip"], .sr-only',
            ))
              x.remove();
            return c.textContent;
          };
          // the words lit anywhere: a short line far down a Go further
          // (an Evidence line after its passage) is over at 16 times speed
          // before the scroll to it lands; being in view is the `lit` check
          h.text += ` ${marked.map(shown).join(" ")}`;
        };
        later(look, 150);
        later(look, 600);
        later(look, 1200);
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
  // the Explorer's clips wait for a reader who has chosen a mode: another
  // path's stop, opened fresh, still has none, so the Explorer is chosen first
  if (PATH !== "whole-story") {
    await page.evaluate(() => {
      const v = JSON.parse(localStorage.getItem("myrtle-progress-2") ?? "{}");
      v.mode = { mode: "explorer", at: Date.now(), seq: 99 };
      localStorage.setItem("myrtle-progress-2", JSON.stringify(v));
    });
    await page.reload();
    await page.waitForTimeout(1500);
  }
  const playButton = page.locator('[data-listen] button[aria-label="Play"]');

  const probe = () =>
    page.evaluate(() => (window as unknown as { __probe: Probe }).__probe);
  // a stop ends on its hand-off; the road's last on the path's award
  const handoff =
    stop === road.at(-1)
      ? `/${PATH}/_path--award.mp3`
      : `/${PATH}/${stop}--handoff.mp3`;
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
  let played = 0;
  for (;;) {
    await page.waitForTimeout(500);
    const p = await probe();
    if (p.ended.some((s) => s.split("?")[0].endsWith(handoff))) break;
    // quiet: no new part begun, and the voice not moving on in this one
    if (voiced(p).length !== count || p.played !== played) {
      count = voiced(p).length;
      played = p.played;
      quiet = Date.now();
    }
    // a reader still to choose is offered the Scholar's path or to explore,
    // and the narrator waits for the choice: this reader explores
    const explore = page.getByRole("button", { name: "Just explore" });
    if (await explore.isVisible()) {
      await explore.click();
      quiet = Date.now();
      continue;
    }
    // the player waits for the reader: press Play, as a reader would
    if (await playButton.isVisible()) {
      const last = clipName(voiced(p).at(-1)!.src);
      resumes.push(last);
      if (resumes.length > 8)
        throw new Error(
          `${stop}: stuck at ${last} after ${resumes.join(" | ")}`,
        );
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
  const name = clipName;
  // a clip's play and the seek after it each fire "playing": one part,
  // lit if either saw it lit
  const parts = (heard: Heard[]) =>
    heard.reduce<Heard[]>((all, h) => {
      const last = all.at(-1);
      if (last?.src !== h.src) return [...all, { ...h }];
      last.lit ||= h.lit;
      last.verse ||= h.verse;
      last.text += ` ${h.text}`;
      return all;
    }, []);
  const narr = parts(p.heard.filter((h) => h.src.includes("/audio/paths/")));
  const readings = parts(
    p.heard.filter(
      (h) =>
        !h.src.includes("/audio/paths/") && !h.src.includes("/audio/beds/"),
    ),
  );
  const unlit = [
    ...new Set([
      ...narr.filter((h) => h.lit === false).map((h) => name(h.src)),
      // a reading lights its verses
      ...readings.filter((h) => !p.verseLit[h.src]).map((h) => name(h.src)),
    ]),
  ];
  // what is lit is this clip's words, not the part before's
  const key = (h: Heard) =>
    name(h.src)
      .replace(/\.mp3$/, "")
      .replace("--", "/");
  const wrongWords = narr
    .filter((h) => h.lit && !norm(h.text).includes(opening(key(h))))
    .map(
      (h) =>
        key(h) +
        (process.env.PLAYTHROUGH_DEBUG
          ? ` ~${norm(h.text).slice(0, 160)} ~${opening(key(h))}`
          : ""),
    );
  const heardKeys = new Set(narr.map(key));
  const unheard = keys
    .filter((k) => k.startsWith(`${stop}/`))
    .filter((k) => !heardKeys.has(k));
  // all an Explorer should hear of the stop's own: not the Scholar's quiz
  // opening, not a lead-in the script no longer has, nor the road's last
  // hand-off (the award is said there)
  const leads = new Set(
    Object.keys(narration.stops[stop]?.leadIns ?? {}).map(
      (ref) => `${stop}/lead-in-${slug(ref)}`,
    ),
  );
  const s = [...path.sessions, ...(path.sideStops ?? [])].find(
    (x) => x.id === stop,
  );
  // the opening's painting is told only with AI art off, where it shows in
  // place of the sketch; its nudity swap only with nudity hidden as well
  const artKey = (src: string) =>
    `${stop}/art-${slug(src.replace(/^\/art\//, "").replace(/\.\w+$/, ""))}`;
  const paintings =
    s?.sketch?.src && s.picture?.src
      ? [s.picture.src, s.picture.swap?.src].flatMap((x) =>
          x ? [artKey(x)] : [],
        )
      : [];
  const missing = unheard.filter(
    (k) =>
      !paintings.includes(k) &&
      !k.endsWith("/quizintro") &&
      !(PATH !== "whole-story" && k.endsWith("/modeoffer")) &&
      !(k.includes("/lead-in-") && !leads.has(k)) &&
      !(stop === road.at(-1) && k.endsWith("/handoff")),
  );
  const summary = {
    stop,
    further: narr
      // the invitations: the short one when Asides are off, the one that
      // leads into the reading (in the Go further's own folder) when on
      .filter((h) => /^_further--[^/]+(\.mp3|\/invite\.mp3)$/.test(name(h.src)))
      .map((h) => `${name(h.src)} ${h.hash}`),
    clips: narr.length,
    readings: readings.length,
    resumes,
    failed: [...p.failed, ...bad],
    unlit,
    wrongWords,
    missing,
    unheard,
  };
  console.log(`PLAYTHROUGH ${JSON.stringify(summary)}`);
  if (process.env.PLAYTHROUGH_DEBUG)
    console.log(
      JSON.stringify(p.verseLit),
      readings.map((h) => h.src),
    );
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
  [
    390,
    // the stops asked for play at 390 too; else three along the road
    only
      ? only
      : PATH === "whole-story"
        ? ["in-the-beginning", "ruth-in-bethlehem", "he-is-risen"]
        : [road[0], road[Math.floor(road.length / 2)], road.at(-1)!],
  ],
] as const) {
  for (const stop of stops) {
    if (only && !only.includes(stop)) continue;
    test(`${stop} plays through, ${width}`, async ({ page }) => {
      test.setTimeout(10 * 60_000);
      await page.setViewportSize({ width, height: 900 });
      const s = await playStop(page, stop);
      expect(s.failed).toEqual([]);
      expect(s.unlit).toEqual([]);
      expect(s.wrongWords).toEqual([]);
      expect(s.missing).toEqual([]);
      // a path that voices no reflect stop has nothing to wait on there
      if (manifest[`${stop}/reflect-stop`] || manifest["_path/reflect-stop"])
        expect(s.resumes).toContain(reflectStop(stop));
    });
  }
}

/** The clip the reflect stop waits on: the stop's own, else the path's. */
function reflectStop(stop: string) {
  return manifest[`${stop}/reflect-stop`]
    ? `${stop}--reflect-stop.mp3`
    : "_path--reflect-stop.mp3";
}

// Go further is open to every reader, so its invitation is said whether or
// not the card is earned.
test("a Go further invitation waits for Play, 1280", async ({ page }) => {
  test.skip(
    PATH !== "whole-story" || (!!only && !only.includes("abrahams-call")),
  );
  test.setTimeout(10 * 60_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  const s = await playStop(page, "abrahams-call", "passport-half");
  expect(s.failed).toEqual([]);
  expect(s.unlit).toEqual([]);
  expect(s.wrongWords).toEqual([]);
  // both ideas' cards are in: each invitation is said, and waits for Play
  const both = [
    "_further--leave-your-country/invite.mp3",
    "_further--binding-of-isaac/invite.mp3",
  ];
  expect(s.further.map((f) => f.split(" ")[0])).toEqual(both);
  expect(s.resumes).toEqual([...both, reflectStop("abrahams-call")]);
});

// Every clip the path's manifest names is a file that is there, the Go
// further invitations and the Scholar's lines too, which a fresh Explorer
// never hears.
test("every clip of the path is on disk", () => {
  const missing = Object.values(
    manifest as Record<string, { src: string }>,
  ).filter(
    ({ src }) => !existsSync(new URL(`../public${src}`, import.meta.url)),
  );
  expect(missing).toEqual([]);
});
