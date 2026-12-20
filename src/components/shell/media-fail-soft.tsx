"use client";

import { useEffect } from "react";
import { markFailedPictures } from "@/lib/media";

/**
 * Marks the pictures that failed to load before hydration, once the app has
 * mounted, so they show the "picture to come" slot (media-fail-soft; the
 * boot script in lib/media.ts marks later ones itself). Draws nothing.
 */
export function MediaFailSoft() {
  useEffect(() => markFailedPictures(), []);
  return null;
}
