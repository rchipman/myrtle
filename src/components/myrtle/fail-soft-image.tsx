"use client";

import NextImage, { type ImageProps } from "next/image";

/**
 * next/image that marks itself when it fails to load (media-fail-soft), so
 * globals.css shows the hatched "picture to come" slot in its place. Given an
 * onError, next/image replays an error from before hydration once the
 * picture has mounted, so the mark never races React's hydration. Used only
 * by MediaImage, which every picture goes through.
 */
export function FailSoftImage({ onError, ...props }: ImageProps) {
  return (
    <NextImage
      {...props}
      onError={(e) => {
        e.currentTarget.setAttribute("data-failed", "");
        onError?.(e);
      }}
    />
  );
}
