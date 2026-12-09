/**
 * What the mini reader shows beside a chapter read aloud (Rob, 2026-12-08:
 * "locations in this chapter or people in this chapter and then you could
 * jump to the glossary entries for those things or the era or the dives"):
 * the chapter's era, the places and people it names with the verses that
 * name them, and the deep dives and Atlas journeys it touches. Key ideas
 * stay out: taking one is not something to do while listening.
 */
import "server-only";
import { cacheLife } from "next/cache";
import { portraitSrc } from "@/lib/art";
import { glossaryKey } from "@/lib/glossary";
import { ERAS } from "@/lib/story";
import type { MiniContext, MiniName, MiniPop } from "@/lib/mini-reader";
import {
  chapterLinks,
  type CastMember,
  type ChapterLinks,
} from "./chapter-links";
import { inside } from "./chapter-scenes";
import { chapterEra } from "./name-reach";
import { SCENE_BANDS, bandOf } from "@/lib/scene-kind";

function named(c: CastMember): MiniName {
  const dive = c.links.find((l) => l.href.startsWith("/deep-dives/"));
  const atlas = c.links.find((l) => l.href.startsWith("/atlas"));
  return {
    id: c.id,
    name: c.name,
    verses: c.verses,
    ...(c.about && { about: c.about }),
    ...(c.ours && {
      href: dive?.href ?? `/glossary/${glossaryKey(c.ours.kind, c.ours.id)}`,
    }),
    ...(atlas && c.ours && { atlas: atlas.href, place: c.ours.id }),
    // a painted face, not the stand-in every unpainted name shares
    ...(c.ours &&
      c.portrait &&
      !c.portrait.startsWith("placeholder-") && {
        img: portraitSrc(c.portrait, "face"),
      }),
  };
}

/** Ours first (they go somewhere), then in the order the chapter names them. */
const ordered = (cs: CastMember[]) =>
  cs.map(named).sort((a, b) => Number(!a.href) - Number(!b.href));

/** The notes that come up on the Atlas, by the verse they come up at. */
function popsOf(links: ChapterLinks): MiniPop[] {
  const pops: MiniPop[] = [
    ...links.scenes.flatMap((s) => [
      ...(s.title
        ? [{ at: s.from, kind: "scene" as const, title: s.title }]
        : []),
      ...(s.notes ?? []).map((n) => ({
        at: n.from,
        kind: "note" as const,
        text: n.text,
      })),
    ]),
    ...links.pictures.map((p) => ({
      at: p.from,
      kind: "picture" as const,
      image: p.image,
    })),
    ...links.things.flatMap((t) =>
      t.verses.length
        ? [
            {
              at: t.verses[0],
              kind: "thing" as const,
              title: t.title,
              text: t.text,
            },
          ]
        : [],
    ),
    ...links.words.flatMap((w) =>
      w.verses.length
        ? [
            {
              at: w.verses[0],
              kind: "word" as const,
              title: w.term,
              text: w.summary,
            },
          ]
        : [],
    ),
  ];
  const order = ["scene", "picture", "note", "thing", "word"];
  return pops.sort(
    (a, b) => a.at - b.at || order.indexOf(a.kind) - order.indexOf(b.kind),
  );
}

/** Kept once worked out: the content only changes with a deploy, and
 * working it out reads the whole site (about 3s). */
export async function miniContext(
  osis: string,
  chapter: number,
): Promise<MiniContext> {
  "use cache";
  cacheLife("max");
  const links = chapterLinks(osis, chapter);
  const era = chapterEra(osis, chapter);
  const label = era && ERAS.find((e) => e.id === era)?.label;
  const dives = [
    ...new Map(
      [...links.people, ...links.places].flatMap((c) =>
        c.links
          .filter((l) => l.href.startsWith("/deep-dives/"))
          .map((l) => [l.href, { href: l.href, title: c.name }] as const),
      ),
    ).values(),
  ];
  return {
    ...(era && { eraId: era }),
    pops: popsOf(links),
    rooms: inside(osis, chapter)
      .filter((r) => SCENE_BANDS.has(r.scene))
      .map(({ from, to, scene }) => ({
        from,
        to,
        band: bandOf(scene, `${osis} ${chapter}`),
      })),
    ...(era && label && { era: { href: `/eras/${era}`, title: label } }),
    ...(links.book && {
      book: { href: links.book.href, title: links.book.title },
    }),
    places: ordered(links.places),
    people: ordered(links.people),
    dives,
    journeys: links.journeys.map(({ href, title }) => ({ href, title })),
  };
}
