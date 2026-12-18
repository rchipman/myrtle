import type { MetadataRoute } from "next";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOKS } from "@/lib/bible/books";
import { eraDoorIds } from "@/lib/content/era-door";
import {
  FOUR_GOSPELS_HREF,
  visibleFourGospels,
} from "@/lib/content/four-gospels";
import { isVisible } from "@/lib/content/load";
import { sessionIds, visiblePaths } from "@/lib/content/paths";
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

/**
 * Public reading pages only: no journey (personal), status, design or test
 * pages, no redirects (/scenes, /credits) and no back-office pages (/report,
 * /generated-art). /reference has no index page, only /reference/<id>.
 */
const STATIC = [
  "/",
  "/bible",
  "/read",
  "/deep-dives",
  "/glossary",
  "/paths",
  "/path",
  "/atlas",
  "/sounds",
  "/sources",
  "/beyond",
  "/roadmap",
  "/support",
  "/how-we-built-this",
  "/about/hard-stories",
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
  if (visibleFourGospels()) paths.push(FOUR_GOSPELS_HREF);
  for (const d of visibleDives()) {
    paths.push(`/deep-dives/${d.id}`);
    for (const si of d.sittings ?? [])
      paths.push(`/deep-dives/${d.id}/${si.id}`);
  }
  for (const t of visibleReference()) paths.push(`/reference/${t.id}`);
  for (const e of getContent().entities.filter(isVisible))
    paths.push(`/glossary/${glossaryKey(e.kind, e.id)}`);
  for (const p of visiblePaths()) paths.push(pathHref(p.id));
  for (const s of sessionIds()) paths.push(`/path/${s}`);
  return [...new Set(paths)].map((p) => ({ url: `${SITE_URL}${p}` }));
}
