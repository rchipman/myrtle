import {
  aiArtBootScript,
  glossBootScript,
  hardNotesBootScript,
  nudityBootScript,
} from "@/lib/ai-art";
import { TipLayer } from "@/components/myrtle/tip";
import { MediaFailSoft } from "@/components/shell/media-fail-soft";
import { translationBootScript } from "@/lib/translation";
import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import { readingBootScript } from "@/lib/reading-settings";
import { themeBootScript } from "@/lib/theme";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";
import { MEDIA_BASE, mediaBootScript } from "@/lib/media";
import { CameFromRecorder } from "@/components/shell/came-from";
import { ListenTour } from "@/components/bible/listen-tour";
import { MiniReader } from "@/components/bible/mini-reader";
import { SoundWidget } from "@/components/shell/sound-widget";
import { AccountSync } from "@/components/account/account-sync";
import { ReviewStateBar } from "@/components/dev/review-state-bar";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Myrtle", template: "%s · Myrtle" },
  description: SITE_DESCRIPTION,
  // Share cards: the default image is opengraph-image.jpg beside this file.
  twitter: { card: "summary_large_image" },
  // Share cards: the default image is opengraph-image.jpg beside this file.
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3ecdd" },
    { media: "(prefers-color-scheme: dark)", color: "#161616" },
  ],
};

/*
 * data-theme, the Reading Settings attributes (data-read-*, data-contrast) and the
 * art settings (data-ai-art, data-nudity) and the media host's health
 * (data-listening, failed pictures; media-fail-soft) are set by an inline
 * script before first paint, so there is no flash of the wrong theme. The server
 * renders data-theme="parchment"; suppressHydrationWarning covers the swap.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="parchment"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              themeBootScript +
              readingBootScript +
              translationBootScript +
              aiArtBootScript +
              nudityBootScript +
              hardNotesBootScript +
              glossBootScript +
              mediaBootScript(),
          }}
        />
        {/* Narration and the plain pictures come from the media host
            (media-to-r2): open the connection early. */}
        {MEDIA_BASE && <link rel="preconnect" href={MEDIA_BASE} />}
      </head>
      <body className="min-h-dvh">
        <CameFromRecorder />
        {/* The review state in force (/tfl/state); never on the live site. */}
        {(process.env.NODE_ENV !== "production" ||
          (process.env.TFL_REVIEW_BUILD === "1" && !process.env.VERCEL)) && (
          <ReviewStateBar />
        )}
        {children}
        <MiniReader />
        <SoundWidget />
        <AccountSync />
        <TipLayer />
        <MediaFailSoft />
        <ListenTour />
        {/* Cookieless page counts, free tier (Rob, 2026-12-10). */}
        <Analytics />
        {/* One page load in 20 reports its speed, so launch traffic stays inside
            the free tier's 10,000 events per 30 days: past that, Vercel stops
            collecting for at least 14 days (speed-insights-plus). */}
        <SpeedInsights sampleRate={0.05} />
      </body>
    </html>
  );
}
