/**
 * The pictures in Myrtle's sign-in emails (account-email-wording): the site
 * header's lockup and one painted scene, each for a light and a dark inbox.
 *
 *   npm run art:email
 *
 * Needs the dev server on :3000 (or BASE_URL). The lockup is the header's own
 * (Lockup in src/components/myrtle/brand.tsx), photographed there: most mail
 * apps don't load a site's font, so the name and tagline go as a picture
 * (account-email-wordmark), and one taken from the site can't drift from it.
 *
 * Email needs its own copies: some inboxes can't show WebP or SVG, and none
 * can blend a picture into its card as the site does (mix-blend-multiply),
 * so the blend is baked in here. The colours are the templates' own
 * (supabase/hosted/supabase/templates). A redrawn picture takes a new file
 * name: inboxes keep the old one.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const ROOT = join(import.meta.dirname, "../..");
const OUT = join(ROOT, "public/art/email");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SCENE = join(ROOT, "public/art/atlas/band-place-plain-3.webp");

type Rgb = [number, number, number];
/** The card each scene sits on, and the page behind the light mark. */
const CARD: Record<"light" | "dark", Rgb> = {
  light: [0xf9, 0xf4, 0xea],
  dark: [0x1e, 0x1e, 0x1e],
};
const PAGE = { r: 0xf3, g: 0xec, b: 0xdd };

/** The lockup is shown at the header's size, drawn at three times it for sharp screens. */
const SCALE = 3;
/** Clear space kept round the lockup for its cream edge, in email pixels. */
const PAD = 2;
/** The card's full width (520px) at twice the size. */
const WIDTH = 1040;
/** The strip of the scene shown: most of its empty sky is cut. */
const CROP = { left: 0, top: 222, width: 1584, height: 450 };

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** The header's lockup on nothing, as the site draws it in this theme. */
async function photograph(theme: "light" | "dark") {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: SCALE,
      // the page's own scripts would draw the header again over ours
      javaScriptEnabled: false,
    });
    await page.goto(BASE, { waitUntil: "load" });
    const ready = await page.evaluate(
      async (t) => {
        document.documentElement.dataset.theme = t;
        const lockup = document.querySelector('header a[href="/"] > span');
        if (!lockup) throw new Error("no lockup in the site's header");
        const stage = document.createElement("div");
        stage.style.cssText = "display:inline-block;padding:20px";
        stage.append(lockup.cloneNode(true));
        document.body.replaceChildren(stage);
        for (const el of [document.documentElement, document.body])
          el.style.setProperty("background", "transparent", "important");
        await document.fonts.ready;
        stage.id = "stage";
        // the site's own face, by name: a fallback looks close enough to miss
        const [face] = getComputedStyle(
          stage.querySelector(".font-reading")!,
        ).fontFamily.split(",");
        return [...document.fonts].some(
          (f) =>
            f.status === "loaded" &&
            f.family.replace(/["']/g, "") === face.replace(/["']/g, ""),
        );
      },
      theme === "light" ? "parchment" : "ink",
    );
    if (!ready) throw new Error("Myrtle's reading font didn't load");
    return await page.locator("#stage").screenshot({ omitBackground: true });
  } finally {
    await browser.close();
  }
}

/** The box round everything drawn, grown by PAD and to whole email pixels. */
async function inked(png: Buffer) {
  const { data, info } = await sharp(png)
    .extractChannel("alpha")
    .raw()
    .toBuffer({ resolveWithObject: true });
  let [x0, y0, x1, y1] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[y * info.width + x] > 8) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x + 1);
        y1 = Math.max(y1, y + 1);
      }
  const left = (Math.floor(x0 / SCALE) - PAD) * SCALE;
  const top = (Math.floor(y0 / SCALE) - PAD) * SCALE;
  return {
    left,
    top,
    width: (Math.ceil(x1 / SCALE) + PAD) * SCALE - left,
    height: (Math.ceil(y1 / SCALE) + PAD) * SCALE - top,
  };
}

async function lockup(theme: "light" | "dark") {
  const shot = await photograph(theme);
  const box = await inked(shot);
  const { width, height } = box;
  const art = await sharp(shot).extract(box).png().toBuffer();
  let image = sharp(art);
  if (theme === "light") {
    // An inbox that darkens the email by itself keeps this picture, so the
    // dark letters carry a thin edge of the page's cream; on the page it
    // can't be seen.
    // Two steps: sharp takes the alpha out last, and never boosts it in place.
    const shape = await sharp(art).extractChannel("alpha").png().toBuffer();
    const edge = await sharp(shape)
      .blur(3)
      .linear(12, 0)
      .toColourspace("b-w")
      .raw()
      .toBuffer();
    const halo = await sharp({
      create: { width, height, channels: 3, background: PAGE },
    })
      .joinChannel(edge, { raw: { width, height, channels: 1 } })
      .png()
      .toBuffer();
    image = sharp(halo).composite([{ input: art }]);
  }
  await image
    .png({ compressionLevel: 9 })
    .toFile(join(OUT, `lockup-${theme}-1.png`));
  return { width: width / SCALE, height: height / SCALE };
}

async function scene(theme: "light" | "dark") {
  const { data, info } = await sharp(SCENE)
    .extract(CROP)
    .resize(WIDTH)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const card = CARD[theme];
  // The paper the scene is painted on, read from its empty sky.
  const paper = [0, 1, 2].map((c) => data[(width >> 1) * 3 + c]);
  for (let y = 0; y < height; y++) {
    const fade = clamp(y / 24) * clamp((height - 1 - y) / 56);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      const lit = [0, 1, 2].map((c) => clamp(data[i + c] / paper[c]));
      // Dark: paint stays, bare paper lets the card through.
      const paint = clamp((1 - Math.min(...lit) - 0.03) * 6);
      for (let c = 0; c < 3; c++) {
        const on =
          theme === "light"
            ? card[c] * lit[c]
            : card[c] + (data[i + c] * 0.86 - card[c]) * paint;
        data[i + c] = Math.round(card[c] + (on - card[c]) * fade);
      }
    }
  }
  await sharp(data, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 84, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toFile(join(OUT, `road-${theme}-1.jpg`));
  return { width, height };
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const [light, dark] = await Promise.all([lockup("light"), lockup("dark")]);
  if (light.width !== dark.width || light.height !== dark.height)
    throw new Error("the light and dark lockups differ in size");
  const [size] = await Promise.all([scene("light"), scene("dark")]);
  console.log(
    `art:email: 2 lockups (shown at ${light.width}x${light.height}), 2 scenes (${size.width}x${size.height})`,
  );
}

void main();
