/**
 * Exports the brand marks as static files, from the same components the site
 * draws inline (src/components/myrtle/brand.tsx), so the two never drift.
 *
 *   npm run brand
 *
 * Writes:
 *   public/brand/myrtle-mark{,-small}-{parchment,ink}.svg  transparent, outlined M
 *   src/app/icon.svg        small mark; follows the OS light/dark preference
 *   src/app/favicon.ico     small mark on a parchment tile, 16/32/48 px
 *   src/app/apple-icon.png  small mark on a parchment tile, 180 px
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { MyrtleMark, MyrtleMarkSmall } from "../../src/components/myrtle/brand";

const ROOT = join(import.meta.dirname, "../..");

/** Theme colours the marks use (design-tokens.css and tokens.css). */
const THEMES = {
  parchment: {
    ink: "#2e2219",
    page: "#f3ecdd",
    gilt: "#a8843c",
    "flower-line": "#2e2219",
    "flower-heart": "#2e2219",
  },
  ink: {
    ink: "#eceae6",
    page: "#161616",
    gilt: "#c49a4a",
    "flower-line": "#7a5a22",
    "flower-heart": "#4a3514",
  },
} as const;
type Theme = keyof typeof THEMES;

type Mark = ComponentType<{ size?: number }>;

/** The mark's inner SVG markup, with theme variables left in place. */
function inner(mark: Mark): string {
  const svg = renderToStaticMarkup(createElement(mark, { size: 400 }));
  return svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
}

/** Replace var(--x) with the theme's literal colour (for rasterisers and plain files). */
function resolve(markup: string, theme: Theme): string {
  return markup.replace(/var\(--([a-z-]+)\)/g, (_, name: string) => {
    const colour = THEMES[theme][name as keyof (typeof THEMES)[Theme]];
    if (!colour) throw new Error(`no ${theme} colour for --${name}`);
    return colour;
  });
}

const svg = (body: string, size = 400, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="${size}" height="${size}" role="img" aria-label="Myrtle"${extra}>${body}</svg>\n`;

/** The small mark on a rounded parchment tile, for raster icons. */
const tile = (size: number, radius: number, inset: number) =>
  svg(
    `<rect width="400" height="400" rx="${radius}" fill="${THEMES.parchment.page}"/>` +
      `<g transform="translate(${200 * (1 - inset)} ${200 * (1 - inset)}) scale(${inset})">${resolve(inner(MyrtleMarkSmall), "parchment")}</g>`,
    size,
  );

const png = (markup: string) => sharp(Buffer.from(markup)).png().toBuffer();

/** An ICO file holding PNG images (supported by every current browser). */
function ico(images: Array<{ size: number; data: Buffer }>): Buffer {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, at);
    header.writeUInt8(size >= 256 ? 0 : size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((i) => i.data)]);
}

function write(rel: string, data: string | Buffer) {
  writeFileSync(join(ROOT, rel), data);
  console.log(`wrote ${rel}`);
}

const marks: Record<string, Mark> = {
  "myrtle-mark": MyrtleMark,
  "myrtle-mark-small": MyrtleMarkSmall,
};
for (const [name, mark] of Object.entries(marks)) {
  for (const theme of Object.keys(THEMES) as Theme[]) {
    write(
      `public/brand/${name}-${theme}.svg`,
      svg(resolve(inner(mark), theme)),
    );
  }
}

const vars = (theme: Theme) =>
  Object.entries(THEMES[theme])
    .map(([k, v]) => `--${k}:${v}`)
    .join(";");
write(
  "src/app/icon.svg",
  svg(
    `<style>svg{${vars("parchment")}}@media (prefers-color-scheme:dark){svg{${vars("ink")}}}</style>` +
      inner(MyrtleMarkSmall),
  ),
);

write(
  "src/app/favicon.ico",
  ico(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({
        size,
        data: await png(tile(size, 72, 0.92)),
      })),
    ),
  ),
);
// iOS rounds the corners itself and wants an opaque square.
write("src/app/apple-icon.png", await png(tile(180, 0, 0.8)));
