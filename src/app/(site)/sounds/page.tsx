import { bibleHref } from "@/lib/bible/bible-href";
import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import {
  SoundLibrary,
  type LibraryClip,
} from "@/components/myrtle/sound-library";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import { allBeds } from "@/lib/content/sound-beds";

export const metadata: Metadata = {
  title: "Sounds and music",
  ...canonical("/sounds"),
  description:
    "The music and the sounds of the scene that play under Myrtle's readings, each with its composer or recordist and license, to hear on its own.",
};

/**
 * Every piece of music and every sound we play under a reading, like the
 * sources page (Rob, 2026-12-08: "a soundscape page for any sound or music
 * that we add ... where people can listen to them in isolation"). Each with
 * its credit, license and the chapters it plays under, and the music can play
 * one piece after another.
 */
export default function Page() {
  const clips: LibraryClip[] = allBeds().map((c) => ({
    id: c.id,
    kind: c.kind,
    src: c.src,
    title: c.title,
    credit: c.credit,
    year: c.year,
    mood: c.mood,
    license: c.license,
    sourceUrl: c.sourceUrl,
    selected: c.chapters.some(({ status }) => status === "approved"),
    chapters: c.chapters.flatMap(({ key }) => {
      const at = key.lastIndexOf(" ");
      const book = BOOK_BY_OSIS.get(key.slice(0, at));
      const n = key.slice(at + 1);
      return book
        ? [
            {
              label: `${book.name} ${n}`,
              href: bibleHref(book.osis, Number(n)),
            },
          ]
        : [];
    }),
  }));
  const music = clips.filter((c) => c.kind === "music");
  const sound = clips.filter((c) => c.kind === "sound");

  return (
    <article className="max-w-3xl space-y-12 py-6 pb-16">
      <header>
        <h1 className="font-reading text-4xl font-medium">Sounds and music</h1>
        <p className="mt-4 font-reading text-xl text-ink-muted">
          When you listen to a chapter, music and the sound of the scene play
          quietly under the narrator: the sea, a storm, a crowd in the street.
          Here is each one on its own, with who made it.
        </p>
        <p className="mt-4 font-ui text-sm text-ink-muted">
          All are free to use: public domain (CC0) or a Creative Commons license
          that asks for credit, given below. You can turn either layer down or
          off with the sound button in the reading player.
        </p>
      </header>
      <SoundLibrary music={music} sound={sound} />
    </article>
  );
}
