import { expect, test, type Page } from "@playwright/test";
import { chooseMode } from "./choose-mode";

/**
 * Each slide's picture is told after its own slide
 * (picture-told-after-its-own-slide): on slaves-and-a-fire's first idea the
 * voice reads slides 1 and 2, tells slide 2's picture, reads slide 3, tells
 * its picture, and the deck never turns back. With pictures described off
 * the idea is one piece, played straight through.
 */
test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
});

const IDEA = "_idea--a-new-king.mp3";
const PICTURES = [
  "slaves-and-a-fire--art-ideas-exodus-tissot-pharaoh-and-the-midwives-b9ffe4.mp3",
  "slaves-and-a-fire--art-ideas-exodus-eternalnile-2fd3a7.mp3",
];
/** Slide 3's first words in the idea's clip, and the cut before them, in s. */
const CUT = 39.6;

type Seen = {
  src: string;
  s: number;
  paused: boolean;
  card: number;
  word: string;
};

async function open(page: Page, width: number, rate: number, prefs = {}) {
  await page.setViewportSize({ width, height: 900 });
  await chooseMode(page, "scholar");
  await page.addInitScript(
    ({ rate, prefs }) => {
      localStorage.setItem("myrtle-prefs", JSON.stringify(prefs));
      const w = window as unknown as {
        __voice?: HTMLMediaElement;
        __runs: { src: string; from: number; to: number }[];
        __cards: number[];
      };
      w.__runs = [];
      w.__cards = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.src.includes("/audio/")) {
          this.playbackRate = rate;
          if (this.src.includes("/audio/paths/")) w.__voice = this;
        }
        return play.call(this);
      };
      // every stretch the voice plays without a break, and every card shown
      setInterval(() => {
        const v = w.__voice;
        const track = document.querySelector<HTMLElement>(
          "#read-1 .idea-deck-track",
        );
        if (track) {
          const at = [...track.children].findIndex(
            (c) =>
              Math.abs((c as HTMLElement).offsetLeft - track.scrollLeft) < 4,
          );
          if (at >= 0 && at !== w.__cards.at(-1)) w.__cards.push(at);
        }
        if (!v || v.paused || v.seeking) return;
        const src = v.src.split("/").pop()!.split("?")[0];
        const last = w.__runs.at(-1);
        const t = v.currentTime;
        if (last?.src === src && t >= last.to && t - last.to < 2) last.to = t;
        else w.__runs.push({ src, from: t, to: t });
      }, 20);
    },
    { rate, prefs },
  );
  await page.goto("/path/slaves-and-a-fire#read-1");
  await page.waitForTimeout(2500);
  await page.locator('[data-listen] button[aria-label="Play"]').click();
}

const runs = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __runs: { src: string; from: number; to: number }[];
        }
      ).__runs,
  );
const cards = (page: Page) =>
  page.evaluate(() => (window as unknown as { __cards: number[] }).__cards);

const now = (page: Page): Promise<Seen> =>
  page.evaluate(() => {
    const v = (window as unknown as { __voice: HTMLMediaElement }).__voice;
    const track = document.querySelector<HTMLElement>(
      "#read-1 .idea-deck-track",
    )!;
    const lit = (
      CSS as unknown as { highlights?: Map<string, Iterable<Range>> }
    ).highlights;
    const word = [...(lit?.entries() ?? [])]
      .filter(([k]) => /word|said|now/i.test(k))
      .flatMap(([, h]) => [...h].map(String))
      .join(" ");
    return {
      src: v.src.split("/").pop()!.split("?")[0],
      s: v.currentTime,
      paused: v.paused,
      card: [...track.children].findIndex(
        (c) => Math.abs((c as HTMLElement).offsetLeft - track.scrollLeft) < 4,
      ),
      word,
    };
  });

for (const width of [390, 1280]) {
  test(`slide, its picture, next slide, its picture, ${width}`, async ({
    page,
  }) => {
    await open(page, width, 4);
    await expect
      .poll(
        async () => (await runs(page)).some((r) => r.src.includes("lead-in")),
        {
          timeout: 90_000,
        },
      )
      .toBe(true);
    const all = await runs(page);
    const upTo = all.slice(
      0,
      all.findIndex((r) => r.src.includes("lead-in")),
    );
    expect(upTo.map((r) => r.src)).toEqual([
      IDEA,
      PICTURES[0],
      IDEA,
      PICTURES[1],
    ]);
    const [one, , two] = upTo;
    // cut in the silence, and taken up again where it was left
    expect(Math.abs(one.to - CUT)).toBeLessThan(0.25);
    expect(Math.abs(two.from - CUT)).toBeLessThan(0.25);
    const seen = await cards(page);
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(seen.slice(0, 3)).toEqual([0, 1, 2]);
  });

  test(`pictures described off, the idea is read straight through, ${width}`, async ({
    page,
  }) => {
    await open(page, width, 4, { pictureTalk: false });
    await expect
      .poll(
        async () => (await runs(page)).some((r) => r.src.includes("lead-in")),
        {
          timeout: 60_000,
        },
      )
      .toBe(true);
    const all = await runs(page);
    const idea = all.filter((r) => r.src === IDEA);
    expect(all.some((r) => PICTURES.includes(r.src))).toBe(false);
    // one stretch, from its top to its end
    expect(idea).toHaveLength(1);
    expect(idea[0].from).toBeLessThan(0.5);
    expect(idea[0].to).toBeGreaterThan(47.5);
  });

  test(`by hand and by Pause, the voice is on the slide shown, ${width}`, async ({
    page,
  }) => {
    await open(page, width, 1);
    await expect
      .poll(async () => (await now(page)).s, { timeout: 30_000 })
      .toBeGreaterThan(1);
    const next = page.getByRole("button", { name: /^Next card/ }).last();
    await next.click();
    await page.waitForTimeout(500);
    await next.click();
    // slide 3: the second piece, from its own first words
    await expect
      .poll(async () => (await now(page)).s, { timeout: 5_000 })
      .toBeGreaterThan(CUT - 0.1);
    await expect.poll(async () => (await now(page)).card).toBe(2);
    await page.waitForTimeout(2500);
    const on3 = await now(page);
    expect(on3.src).toBe(IDEA);
    expect(on3.s).toBeLessThan(CUT + 5);
    console.log(`LIT ${width} ${on3.s.toFixed(2)} "${on3.word}"`);
    // paused and played again: the same place
    await page.locator('[data-listen] button[aria-label="Pause"]').click();
    const held = await now(page);
    await page.waitForTimeout(600);
    await page.locator('[data-listen] button[aria-label="Play"]').click();
    await page.waitForTimeout(400);
    const again = await now(page);
    expect(again.src).toBe(IDEA);
    expect(Math.abs(again.s - held.s)).toBeLessThan(1);
    expect(again.card).toBe(2);
    // back to slide 2: the first piece, from that slide's words
    await page
      .getByRole("button", { name: "Back", exact: true })
      .dispatchEvent("click");
    await expect.poll(async () => (await now(page)).card).toBe(1);
    await expect.poll(async () => (await now(page)).s).toBeLessThan(CUT);
    const on2 = await now(page);
    expect(on2.src).toBe(IDEA);
    expect(on2.s).toBeGreaterThan(5);
    await page.waitForTimeout(800);
    expect((await now(page)).card).toBe(1);
  });
}

// the setting changed while the first piece is being said: the cut goes, or
// comes, with it
for (const on of [true, false])
  test(`pictures described turned ${on ? "on" : "off"} while the idea is read`, async ({
    page,
  }) => {
    await open(page, 1280, 4, { pictureTalk: !on });
    await expect
      .poll(async () => (await now(page)).s, { timeout: 30_000 })
      .toBeGreaterThan(8);
    await page.evaluate((pictureTalk) => {
      localStorage.setItem("myrtle-prefs", JSON.stringify({ pictureTalk }));
      window.dispatchEvent(
        new StorageEvent("storage", { key: "myrtle-prefs" }),
      );
    }, on);
    await expect
      .poll(
        async () => (await runs(page)).some((r) => r.src.includes("lead-in")),
        { timeout: 90_000 },
      )
      .toBe(true);
    const all = await runs(page);
    // the idea's words once each, to the end, with no stretch missed
    const idea = all.filter((r) => r.src === IDEA);
    expect(idea[0].from).toBeLessThan(0.5);
    expect(idea.at(-1)!.to).toBeGreaterThan(47.5);
    for (const [i, r] of idea.slice(1).entries())
      expect(Math.abs(r.from - idea[i].to)).toBeLessThan(1);
    const told = all.map((r) => r.src).filter((s) => PICTURES.includes(s));
    expect(told).toEqual(on ? PICTURES : []);
    if (on)
      expect(all.findIndex((r) => r.src === PICTURES[0])).toBeLessThan(
        all.findLastIndex((r) => r.src === IDEA),
      );
  });
