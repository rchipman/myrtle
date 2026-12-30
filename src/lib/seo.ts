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

/** Myrtle as the author and publisher of its own pages. */
const MYRTLE = { "@type": "Organization", name: "Myrtle", url: SITE_URL };

/**
 * The About page (seo-about-page): what the page is about is Myrtle itself,
 * and who made it. Rob is named as the page names him, and nothing more.
 */
export function aboutPage(a: {
  name: string;
  description: string;
  path: string;
  /** the "Last updated" day the page shows, as YYYY-MM-DD */
  modified: string;
}) {
  return jsonLd({
    "@type": "AboutPage",
    name: a.name,
    description: a.description,
    url: `${SITE_URL}${a.path}`,
    dateModified: a.modified,
    inLanguage: "en",
    isPartOf: WEBSITE,
    mainEntity: {
      ...MYRTLE,
      founder: { "@type": "Person", name: "Rob Chipman" },
    },
    publisher: MYRTLE,
  });
}

/** A written page (a key idea, a deep dive) as a schema.org Article. */
export function article(a: {
  headline: string;
  description: string;
  path: string;
  /** a painting with nudity gives its swap, or no image (nudity-in-art) */
  image?: { src: string; nudity?: true; swap?: { src: string } };
  /** commit days of its content files (contentDates in lib/content-dates) */
  dates?: { published?: string; modified?: string };
}) {
  const abs = (p: string) => (p.startsWith("/") ? `${SITE_URL}${p}` : p);
  const src = a.image?.nudity ? a.image.swap?.src : a.image?.src;
  return jsonLd({
    "@type": "Article",
    headline: a.headline,
    description: a.description,
    url: abs(a.path),
    ...(src && { image: abs(src) }),
    ...(a.dates?.published && { datePublished: a.dates.published }),
    ...(a.dates?.modified && { dateModified: a.dates.modified }),
    inLanguage: "en",
    isPartOf: WEBSITE,
    author: MYRTLE,
    publisher: MYRTLE,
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

/**
 * Search titles (seo-titles, 2026-12-18): what a searcher types is "who was
 * Aaron", "Babylon in the Bible", "what is a cubit", so a sheet's title says
 * what it is as well as its name. The site's " · Myrtle" is added by the
 * root template; a title is kept under 52 characters so the whole stays in
 * the 60 a result shows, and falls back to "X in the Bible" when the tail
 * would not fit.
 */
const TITLE_TAILS: Record<string, string> = {
  person: "life and story",
  place: "where it was",
  theme: "what it means",
  object: "what it was",
};
const TITLE_ROOM = 52;

/**
 * Round 2 (seo-titles-round-2): one page targets each subject. Where a deep
 * dive exists it owns "X in the Bible" (diveTitle) and the sheet steps back
 * to quick facts, linking up to it; a place we can pin says it has a map.
 */
export function entityTitle(
  kind: string,
  name: string,
  qualifier?: string,
  opts: { dive?: boolean; onMap?: boolean } = {},
): string {
  const base = `${qualifier ? `${name} (${qualifier})` : name} in the Bible`;
  const tail = opts.dive
    ? "quick facts"
    : kind === "place" && opts.onMap
      ? "where it was, on a map"
      : TITLE_TAILS[kind];
  const full = tail ? `${base}: ${tail}` : base;
  if (full.length <= TITLE_ROOM) return full;
  // a long name still keeps the map, in the shorter form
  const short = tail === "where it was, on a map" ? `${base}: map` : base;
  return short.length <= TITLE_ROOM ? short : base;
}

/** A deep dive owns its subject's search: "Abraham in the Bible: the full story". */
export function diveTitle(name: string): string {
  const full = `${name} in the Bible: the full story`;
  return full.length <= TITLE_ROOM ? full : `${name} in the Bible`;
}

/**
 * A path, as a searcher would ask for it: "The Christmas Story in the
 * Bible, in 13 steps". A title that already says what it is ("Abraham: the
 * friend of God", "How We Got the Bible", "Jesus in the Old Testament") isn't
 * given "in the Bible".
 */
export function pathTitle(title: string, steps: number): string {
  const base =
    title.includes(":") || /\b(Bible|Testament)\b/.test(title)
      ? title
      : `${title} in the Bible`;
  const full = `${base}, in ${steps} steps`;
  return full.length <= TITLE_ROOM ? full : base;
}

/**
 * A key idea names its passage, the way it is searched ("Balaam's donkey
 * Numbers 22"): "Balaam's donkey (Numbers 22): what it means". The passage
 * is the chapter or chapters of the idea's first place to read; the tail
 * goes when it would not fit, the passage never does.
 */
export function ideaTitle(title: string, passage?: string): string {
  if (!passage) return title;
  const base = `${title} (${passage})`;
  const full = `${base}: what it means`;
  return full.length <= TITLE_ROOM ? full : base;
}

/** A Then & Now entry: "Cubit in the Bible: then and now". */
export function referenceTitle(term: string): string {
  const name = term.charAt(0).toUpperCase() + term.slice(1);
  const full = `${name} in the Bible: then and now`;
  return full.length <= TITLE_ROOM ? full : `${name}: then and now`;
}

/** A book page: "Genesis: summary and key ideas". */
export function bookTitle(title: string): string {
  const full = `${title}: summary and key ideas`;
  return full.length <= TITLE_ROOM ? full : title;
}

/** An era's front door: "The Age of the Patriarchs: people, places, story". */
export function eraTitle(title: string): string {
  const full = `${title}: people, places and story`;
  return full.length <= TITLE_ROOM ? full : title;
}

const LOWER = new Set([
  "of",
  "the",
  "a",
  "an",
  "and",
  "in",
  "father",
  "mother",
  "son",
  "wife",
  "king",
  "queen",
  "prophet",
  "priest",
  "high",
  "judge",
  "daughter",
]);

/**
 * What tells apart two sheets of one name, read from the id: "zechariah" and
 * "zechariah-father-of-john" give "father of John"; "amaziah-amos-7-10" gives
 * "Amos 7:10". Undefined for the plain id.
 */
export function idQualifier(id: string, name: string): string | undefined {
  const own = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  if (!id.startsWith(`${own}-`)) return undefined;
  const rest = id.slice(own.length + 1).split("-");
  const num = rest.findIndex((w) => /^\d+$/.test(w));
  if (num > 0 && rest.slice(num).every((w) => /^\d+$/.test(w)))
    return `${cap(rest[0])}${rest.length > 1 && num > 1 ? ` ${rest.slice(1, num).join(" ")}` : ""} ${rest.slice(num).join(":")}`;
  return rest
    .map((w, i) => (LOWER.has(w) && (i > 0 || rest.length > 1) ? w : cap(w)))
    .join(" ");
}
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

const GENRE_KIND: Record<string, string> = {
  letters: "a letter",
  prophets: "a prophetic book",
  history: "a history book",
  wisdom: "a wisdom book",
  law: "a book of the Law",
  "gospels-acts": "a narrative book",
  apocalypse: "an apocalyptic book",
};

/**
 * A book page's description opens on what the book is, the question a
 * searcher asks ("what is Ruth"), then its big idea (seo-answer-first).
 */
export function bookDescription(b: {
  name: string;
  genre: string;
  testament: "OT" | "NT";
  bigIdea: string;
}): string {
  const kind = GENRE_KIND[b.genre] ?? "a book";
  const of = b.testament === "OT" ? "the Old Testament" : "the New Testament";
  return describe(`${b.name} is ${kind} of ${of}. ${b.bigIdea}`);
}

/**
 * A place on the map as a schema.org Place with its coordinates, only where
 * the position is certain or likely (an uncertain pin is not data to give a
 * search engine).
 */
export function place(p: {
  name: string;
  description: string;
  path: string;
  location?: { lat: number; lon: number; confidence: string };
}) {
  const geo =
    p.location && p.location.confidence !== "uncertain"
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: p.location.lat,
            longitude: p.location.lon,
          },
        }
      : {};
  return jsonLd({
    "@type": "Place",
    name: p.name,
    description: p.description,
    url: `${SITE_URL}${p.path}`,
    // no isPartOf: schema.org gives it to CreativeWork, not Place
    ...geo,
  });
}
