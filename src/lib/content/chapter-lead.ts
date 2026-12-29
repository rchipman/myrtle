/**
 * What the chapter page shows below its Bible text (seo-landing-pages): the
 * people and places the chapter names that have a glossary entry of ours, in
 * order of appearance, and the book's key ideas that read the chapter.
 */
import { ideaHref } from "@/lib/idea-href";
import "server-only";
import { curl } from "@/lib/curly";
import { glossaryListHref } from "@/lib/glossary-letters";
import { chapterLinks, touchesChapter } from "./chapter-links";
import { getContent, visibleIdeas } from "./site-content";
import { isVisible } from "./load";

export type ChapterLead = {
  names: {
    name: string;
    href: string;
    portrait?: string;
    god?: boolean;
    place?: boolean;
  }[];
  ideas: { title: string; href: string; text?: string; theme?: string }[];
};

/** A genealogy names dozens; the panel lists them all. */
const NAMES = 10;
/** A long idea list belongs to the book's page. */
const IDEAS = 3;

export function chapterLead(
  bookId: string,
  osis: string,
  chapter: number,
): ChapterLead {
  const links = chapterLinks(osis, chapter);
  const lord = getContent().entities.find(
    (e) => e.kind === "person" && e.id === "lord" && isVisible(e),
  );
  // people and places together by first verse, so a big cast doesn't push
  // out the places the chapter opens on
  const found: { at: number; name: ChapterLead["names"][number] }[] = [];
  if (links.god && lord)
    found.push({
      at: links.god.verses[0],
      name: {
        name: "God",
        href: glossaryListHref(lord.name, "person-lord"),
        god: true,
      },
    });
  for (const m of [...links.people, ...links.places])
    if (m.ours && m.ours.id !== "lord")
      found.push({
        at: m.verses[0],
        name: {
          name: m.name,
          href: glossaryListHref(m.ours.name, `${m.ours.kind}-${m.ours.id}`),
          portrait: m.portrait,
          place: m.kind === "place",
        },
      });
  const names = found.sort((a, b) => a.at - b.at).map((f) => f.name);
  // two ideas on one theme don't show the same medallion twice
  const used = new Set<string>();
  const ideas = visibleIdeas(bookId)
    .filter((i) =>
      [...i.whereToRead, ...i.tags.passages].some((r) =>
        touchesChapter(r, osis, chapter),
      ),
    )
    .slice(0, IDEAS)
    .map((i) => {
      const theme = i.tags.themes.find((t) => !used.has(t));
      if (theme) used.add(theme);
      return {
        title: curl(i.title),
        href: ideaHref(bookId, i.id),
        text: i.card && curl(i.card.summary),
        theme,
      };
    });
  return { names: names.slice(0, NAMES), ideas };
}
