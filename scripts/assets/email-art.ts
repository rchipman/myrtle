/**
 * The pictures in Myrtle's sign-in emails (account-email-wording): the Apex
 * mark and one painted scene, each drawn for a light and a dark inbox.
 *
 *   npm run art:email
 *
 * Email needs its own copies: some inboxes can't show WebP or SVG, and none
 * can blend a picture into its card as the site does (mix-blend-multiply),
 * so the blend is baked in here. The colours are the templates' own
 * (supabase/hosted/supabase/templates). A redrawn picture takes a new file
 * name: inboxes keep the old one.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = join(import.meta.dirname, "../..");
const OUT = join(ROOT, "public/art/email");
const SCENE = join(ROOT, "public/art/atlas/band-place-plain-3.webp");

type Rgb = [number, number, number];
/** The card each scene sits on, and the page behind the light mark. */
const CARD: Record<"light" | "dark", Rgb> = {
  light: [0xf9, 0xf4, 0xea],
  dark: [0x1e, 0x1e, 0x1e],
};
const PAGE = { r: 0xf3, g: 0xec, b: 0xdd };

/** 40px in the email, at three times the size for sharp screens. */
const MARK = 120;
/** The card's full width (520px) at twice the size. */
const WIDTH = 1040;
/** The strip of the scene shown: most of its empty sky is cut. */
const CROP = { left: 0, top: 222, width: 1584, height: 450 };

const clamp = (n: number) => Math.max(0, Math.min(1, n));

async function mark(theme: "light" | "dark") {
  const name = theme === "light" ? "parchment" : "ink";
  const art = await sharp(
    join(ROOT, `public/brand/myrtle-mark-small-${name}.svg`),
    { density: 144 },
  )
    .resize(MARK, MARK)
    .png()
    .toBuffer();
  let image = sharp(art);
  if (theme === "light") {
    // An inbox that darkens the email by itself keeps this picture, so the
    // dark M carries a thin edge of the page's cream; on the page it can't
    // be seen.
    const edge = await sharp(art)
      .extractChannel("alpha")
      .blur(3)
      .linear(12, 0)
      .toColourspace("b-w")
      .raw()
      .toBuffer();
    const halo = await sharp({
      create: { width: MARK, height: MARK, channels: 3, background: PAGE },
    })
      .joinChannel(edge, { raw: { width: MARK, height: MARK, channels: 1 } })
      .png()
      .toBuffer();
    image = sharp(halo).composite([{ input: art }]);
  }
  await image
    .png({ compressionLevel: 9 })
    .toFile(join(OUT, `mark-${theme}-1.png`));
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
  await Promise.all([mark("light"), mark("dark")]);
  const [size] = await Promise.all([scene("light"), scene("dark")]);
  console.log(`art:email: 2 marks, 2 scenes (${size.width}x${size.height})`);
}

void main();
