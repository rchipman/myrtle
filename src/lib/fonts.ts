/**
 * Fonts are downloaded at build time by next/font and served from our own
 * domain — visitors never make a request to Google. All faces are SIL OFL.
 */
import {
  Atkinson_Hyperlegible_Next,
  EB_Garamond,
  Geist,
  Geist_Mono,
  IM_Fell_English,
  IM_Fell_French_Canon,
} from "next/font/google";

export const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});
export const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
  preload: false, // only the /tfl/design-system page sets type in mono
});
export const garamond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-garamond",
  display: "swap",
});
export const imFell = IM_Fell_English({
  subsets: ["latin"],
  weight: "400",
  style: ["normal"],
  variable: "--font-im-fell",
  display: "swap",
});
/**
 * The italic of the same face, not preloaded: no page sets it in its first
 * screen (2026-12-14). It declares the same family, "IM Fell English", so
 * `var(--font-im-fell)` in italic still finds it; it is fetched when used.
 */
export const imFellItalic = IM_Fell_English({
  subsets: ["latin"],
  weight: "400",
  style: ["italic"],
  variable: "--font-im-fell-italic",
  display: "swap",
  preload: false,
});
export const imFellCanon = IM_Fell_French_Canon({
  subsets: ["latin"],
  weight: "400",
  style: ["normal"],
  variable: "--font-im-fell-canon",
  display: "block",
  preload: false, // drop caps only, on chapter pages: not worth a head start everywhere
});

/** High-legibility reading face (Reading Settings → Typeface → Legible). OFL. */
export const legible = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-legible",
  display: "swap",
  preload: false, // only fetched when a reader picks it
  adjustFontFallback: false, // next/font has no metrics for this face
});

export const fontVariables = [
  geist,
  geistMono,
  garamond,
  imFell,
  imFellItalic,
  imFellCanon,
  legible,
]
  .map((f) => f.variable)
  .join(" ");
