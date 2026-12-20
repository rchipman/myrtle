import {
  getImageProps as nextGetImageProps,
  type ImageProps,
} from "next/image";
import { mediaUrl } from "@/lib/media";
import { FailSoftImage } from "./fail-soft-image";

/**
 * next/image with art read from the media host (media-to-r2). Every picture
 * in the app goes through this, not next/image itself (eslint holds it), so
 * one setting moves them all: with NEXT_PUBLIC_MEDIA_BASE set, the resizer
 * fetches the original from R2 and the browser gets the same AVIF or WebP
 * sizes as before; unset, nothing changes.
 */
export default function MediaImage(props: ImageProps) {
  const src = typeof props.src === "string" ? mediaUrl(props.src) : props.src;
  // FailSoftImage: a picture that won't load becomes the "picture to come"
  // slot (media-fail-soft)
  return <FailSoftImage {...props} src={src} />;
}

/** next/image's getImageProps, with the same media host. */
export function getImageProps(props: ImageProps) {
  const src = typeof props.src === "string" ? mediaUrl(props.src) : props.src;
  return nextGetImageProps({ ...props, src });
}
