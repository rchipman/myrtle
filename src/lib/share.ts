import type { Metadata } from "next";

/**
 * A page's own share card: the picture people see when its link is pasted
 * into a message or a post (2026-12-10). Pages without one get the default
 * card, src/app/opengraph-image.jpg. Setting openGraph or twitter on a page
 * replaces the layout's, so both are set here, card type included; the
 * title and description still come from the page's own metadata.
 */
export function shareCard(
  image: { src: string; alt?: string } | undefined,
): Pick<Metadata, "openGraph" | "twitter"> {
  if (!image) return {};
  const images = [{ url: image.src, alt: image.alt }];
  return {
    openGraph: { images },
    twitter: { card: "summary_large_image", images },
  };
}
