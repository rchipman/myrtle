"use client";

import NextImage, { type ImageProps } from "next/image";

/**
 * next/image that marks itself when it loads, so its skeleton (SkPicture)
 * goes, or when it fails to load (media-fail-soft), so globals.css shows the
 * hatched "picture to come" slot in its place. Given an onLoad or an
 * onError, next/image replays an event from before hydration once the
 * picture has mounted, so the mark never races React's hydration. Used only
 * by MediaImage, which every picture goes through.
 */
export function FailSoftImage({ onLoad, onError, ...props }: ImageProps) {
  return (
    <NextImage
      {...props}
      onLoad={(e) => {
        e.currentTarget.setAttribute("data-loaded", "");
        onLoad?.(e);
      }}
      onError={(e) => {
        e.currentTarget.setAttribute("data-failed", "");
        onError?.(e);
      }}
    />
  );
}
