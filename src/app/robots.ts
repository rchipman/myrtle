import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /journey stays crawlable so crawlers see its noindex
      disallow: ["/api/", "/tfl/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
