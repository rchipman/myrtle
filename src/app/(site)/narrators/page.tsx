import type { Metadata } from "next";
import samples from "../../../../data/audio/narrator-samples.json";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import { NarratorPicker, type BookSamples } from "./picker";

export const metadata: Metadata = {
  title: "Narrator samples",
  robots: { index: false },
};

/**
 * Every public-domain reading we could offer, book by book, so Rob can pick
 * each book's default reader and which others a listener may choose (Rob,
 * 2026-12-10: "let the listener pick their favorite but identify a default";
 * "the bible is for everyone"). Built by scripts/audio/narrator_samples.py.
 * Not linked from the site.
 */
export default function NarratorsPage() {
  const books: BookSamples[] = (samples as BookSamples[]).map((b) => ({
    ...b,
    name: BOOK_BY_OSIS.get(b.osis)?.name ?? b.osis,
  }));
  const kjvVoices = new Set(books.flatMap((b) => b.kjv.map((k) => k.narrator)));
  return (
    <article className="max-w-5xl space-y-8 py-6">
      <header className="max-w-3xl">
        <h1 className="font-reading text-4xl font-medium">Narrator samples</h1>
        <p className="mt-4 font-ui text-sm leading-relaxed text-ink-muted">
          Every public-domain reading we could find, book by book: 7 BSB
          narrators from openbible.com, and {kjvVoices.size} KJV voices from
          LibriVox and openbible.com. Each sample plays 30 seconds. Pick a
          default for each book and tick the others a listener may choose. Your
          picks are kept in this browser; when you are done, press Copy picks
          and paste them to Claude. Each reading picked needs timing before it
          plays on the site.
        </p>
        <p className="mt-2 font-ui text-sm leading-relaxed text-ink-muted">
          Some LibriVox books are group readings, shared out among volunteers:
          those readers cover only the chapters listed under their name, and a
          book&rsquo;s default can be the group as a whole. Voices marked
          &ldquo;AI voice&rdquo; are computer voices, the same quality from
          start to finish; the player will say so wherever one is used.
        </p>
      </header>
      <NarratorPicker books={books} />
    </article>
  );
}
