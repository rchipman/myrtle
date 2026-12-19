import { sitemapIndexXml } from "@/lib/sitemap";

/** The sitemap index: one sitemap per page kind (src/lib/sitemap.ts). */
export function GET() {
  return sitemapIndexXml();
}
