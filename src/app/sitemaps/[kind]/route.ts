import { SITEMAP_KINDS, sitemapXml, type SitemapKind } from "@/lib/sitemap";

/** One page kind's sitemap: /sitemaps/books.xml (src/lib/sitemap.ts). */
export function generateStaticParams() {
  return SITEMAP_KINDS.map((kind) => ({ kind: `${kind}.xml` }));
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  const { kind } = await params;
  const name = kind.replace(/\.xml$/, "") as SitemapKind;
  if (!kind.endsWith(".xml") || !SITEMAP_KINDS.includes(name))
    return new Response("Not found", { status: 404 });
  return sitemapXml(name);
}
