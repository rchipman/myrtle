/**
 * Where a site path inside Myrtle leads, with a short label for a link to it:
 * "/read/ruth/line-to-david" → "Ruth: The line to David". Used for the Did
 * you know card's "where this comes from" link, and by the validator, which
 * rejects a path that leads nowhere. Pure: it reads only the content passed in.
 */
import { ideaHref } from "@/lib/idea-href";
import { BOOK_BY_OSIS } from "../bible/books";
import { bookFromSlug } from "../bible/bible-href";
import { glossaryListHref } from "../glossary-letters";
import type { Content } from "./load";

export type SiteTarget = {
  href: string;
  /** What the page is, for the link: "Ruth: The line to David". */
  label: string;
};

type Lookup = Pick<
  Content,
  | "books"
  | "ideas"
  | "paths"
  | "entities"
  | "reference"
  | "deepDives"
  | "fourGospels"
>;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function siteTarget(href: string, c: Lookup): SiteTarget | undefined {
  const [path, hash] = href.split("#");
  const parts = path.split("/").filter(Boolean);
  const at = (label: string) => ({ href, label });

  switch (parts[0]) {
    case "read": {
      const book = c.books.find((b) => b.id === parts[1]);
      if (!book || hash) return;
      if (parts.length === 2) return at(`About ${book.title}`);
      const idea = c.ideas.find((i) => i.book === book.id && i.id === parts[2]);
      // content names the idea's page; the link opens its deck
      return idea && parts.length === 3
        ? {
            href: ideaHref(book.id, idea.id),
            label: `${book.title}: ${idea.title}`,
          }
        : undefined;
    }
    case "path": {
      if (parts.length !== 2 || hash) return;
      for (const p of c.paths)
        for (const s of p.sessions)
          if (s.id === parts[1]) return at(`${p.title}: ${s.title}`);
      return;
    }
    case "glossary": {
      // an entry sits on its letter's page: "/glossary/n#person-noah"
      const e = c.entities.find(
        (x) => glossaryListHref(x.name, `${x.kind}-${x.id}`) === href,
      );
      return e && at(`Glossary: ${e.name}`);
    }
    case "reference": {
      const t = c.reference.find((x) => x.id === parts[1]);
      return t && parts.length === 2 && !hash
        ? at(`Then & Now: ${cap(t.term)}`)
        : undefined;
    }
    case "deep-dives": {
      const d = c.deepDives.find((x) => x.id === parts[1]);
      if (!d || parts.length !== 2 || hash) return;
      const [kind, id] = d.entity.split(":");
      const e = c.entities.find((x) => x.kind === kind && x.id === id);
      return at(`Deep dive: ${e?.name ?? d.id}`);
    }
    case "four-gospels": {
      // the page, or one of its differences' own: "/four-gospels/temple"
      const g = c.fourGospels;
      if (!g || parts.length > 2 || hash) return;
      if (parts.length === 1) return at(g.title);
      const d = g.differences.find((x) => x.id === parts[1]);
      return d && at(`${g.title}: ${d.title}`);
    }
    case "bible": {
      const book = parts[1] && bookFromSlug(parts[1]);
      const ch = Number(parts[2]);
      if (!book || parts.length !== 3 || !Number.isInteger(ch)) return;
      if (ch < 1 || ch > BOOK_BY_OSIS.get(book.osis)!.chapters) return;
      if (hash && !/^bsb-v\d+$/.test(hash)) return;
      return at(`${book.name} ${ch}`);
    }
  }
  return;
}
