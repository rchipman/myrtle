import type { MetadataRoute } from "next";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOKS } from "@/lib/bible/books";
import { eraDoorIds } from "@/lib/content/era-door";
import { isVisible } from "@/lib/content/load";
import { visiblePaths } from "@/lib/content/paths";
import {
  getContent,
  visibleBooks,
  visibleDives,
  visibleIdeas,
  visibleReference,
} from "@/lib/content/site-content";
import { glossaryKey } from "@/lib/glossary";
import { pathHref } from "@/lib/path-href";
import { SITE_URL } from "@/lib/site";

/** Public pages only: no journey (personal), status, design or test pages. */
const STATIC = [
  "/",
  "/bible",
  "/read",
  "/deep-dives",
  "/glossary",
  "/reference",
  "/paths",
  "/path",
  "/atlas",
  "/scenes",
  "/sounds",
  "/sources",
  "/credits",
  "/beyond",
  "/roadmap",
  "/report",
  "/about/how-we-built-this",
  "/generated-art",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const paths: string[] = [...STATIC];
  for (const b of BOOKS)
    for (let c = 1; c <= b.chapters; c++) paths.push(bibleHref(b.osis, c));
  for (const b of visibleBooks()) {
    paths.push(`/read/${b.id}`);
    for (const i of visibleIdeas(b.id)) paths.push(`/read/${b.id}/${i.id}`);
  }
  for (const e of eraDoorIds()) paths.push(`/eras/${e}`);
  for (const d of visibleDives()) paths.push(`/deep-dives/${d.id}`);
  for (const t of visibleReference()) paths.push(`/reference/${t.id}`);
  for (const e of getContent().entities.filter(isVisible))
    paths.push(`/glossary/${glossaryKey(e.kind, e.id)}`);
  for (const p of visiblePaths()) paths.push(pathHref(p.id));
  return [...new Set(paths)].map((p) => ({ url: `${SITE_URL}${p}` }));
}
