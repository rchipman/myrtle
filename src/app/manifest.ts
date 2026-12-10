import type { MetadataRoute } from "next";

/** For "Add to home screen" on Android and installed-app icons. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Myrtle",
    short_name: "Myrtle",
    description:
      "Step into the world of the Bible: the text itself, read aloud and set among its people, places, maps, art and history.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3ecdd",
    theme_color: "#f3ecdd",
    icons: [
      { src: "/favicon/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/favicon/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/favicon/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
