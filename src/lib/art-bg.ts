import { getImageProps } from "@/components/myrtle/media-image";

/**
 * A CSS background-image for art under public/art, sent through the image
 * resizer (/_next/image) as next/image does, so a phone gets a small file
 * and not the full painting (speed pass, 2026-12-11).
 *
 * For backgrounds that are not a plain cover crop (a sketch drawn at 150%,
 * a slice of a painting): next/image cannot draw those, so the element keeps
 * its CSS and only the file changes. `width` is the most CSS pixels the
 * picture is drawn across; the file is the one next/image would pick for a
 * 2x screen (its src), which is as sharp as next/image goes.
 *
 * The URL keeps the path in it (encoded), so globals.css can still find AI
 * art by where it lives ("AI art off").
 */
export function artBg(src: string, width: number): string {
  const { props } = getImageProps({ src, alt: "", width, height: width });
  return `url("${props.src}")`;
}
