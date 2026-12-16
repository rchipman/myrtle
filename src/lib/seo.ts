import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Search fields shared by the pages (2026-12-14). Every indexable page names
 * its one true address, so a link with a query string or a second route to
 * the same text still counts for the right page. Resolved against
 * metadataBase in the root layout. Not set in a layout: a layout's
 * alternates would pass down to every page below it.
 */
export const canonical = (path: string): Pick<Metadata, "alternates"> => ({
  alternates: { canonical: path },
});

/**
 * Structured data (schema.org JSON-LD) for a page, as the props of a
 * <script type="application/ld+json">: `<script {...jsonLd({...})} />`.
 * `<` is escaped so no string in it can close the tag (Next's JSON-LD guide).
 * A data block, never run, so the CSP leaves it alone.
 */
export function jsonLd(data: Record<string, unknown>) {
  return {
    type: "application/ld+json",
    dangerouslySetInnerHTML: {
      __html: JSON.stringify({
        "@context": "https://schema.org",
        ...data,
      }).replace(/</g, "\\u003c"),
    },
  };
}

/** The site as schema.org names it, for isPartOf and publisher fields. */
export const WEBSITE = {
  "@type": "WebSite",
  name: "Myrtle",
  url: SITE_URL,
} as const;

/** A written page (a key idea, a deep dive) as a schema.org Article. */
export function article(a: {
  headline: string;
  description: string;
  path: string;
  /** a painting with nudity gives its swap, or no image (nudity-in-art) */
  image?: { src: string; nudity?: true; swap?: { src: string } };
}) {
  const abs = (p: string) => (p.startsWith("/") ? `${SITE_URL}${p}` : p);
  const src = a.image?.nudity ? a.image.swap?.src : a.image?.src;
  return jsonLd({
    "@type": "Article",
    headline: a.headline,
    description: a.description,
    url: abs(a.path),
    ...(src && { image: abs(src) }),
    inLanguage: "en",
    isPartOf: WEBSITE,
    publisher: { "@type": "Organization", name: "Myrtle", url: SITE_URL },
  });
}

/** A trail of pages down to this one, for search results' breadcrumbs. */
export function breadcrumbs(trail: Array<[name: string, path: string]>) {
  return jsonLd({
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: `${SITE_URL}${path}`,
    })),
  });
}

/**
 * A description short enough for a search result (at most 160 characters),
 * cut at a word with an ellipsis rather than mid-word.
 */
export function describe(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max / 2 ? cut.slice(0, at) : cut).replace(/[\s,;:.]+$/, "")}…`;
}
