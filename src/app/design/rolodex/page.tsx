import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookArt } from "@/lib/book-art";
import { visibleBooks } from "@/lib/content/site-content";
import { ERAS } from "@/lib/story";
import { RolodexMock, type RoloBook } from "./rolodex-mock";

export const metadata: Metadata = {
  title: "Rolodex · Design system",
  robots: { index: false },
};

/**
 * Mock (Rob, 2026-12-11): on the book and era pages, "make the previous and
 * next actually allow the user to scroll through all the books or eras but
 * only show three, other fade to left or right, like a Rolodex". Dev only;
 * nothing here is wired in.
 */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  const books: RoloBook[] = visibleBooks().map((b) => ({
    id: b.id,
    title: b.title,
    src: bookArt(b.id, "hero")?.image?.src,
  }));
  const eras = ERAS.map((e) => ({ id: e.id, label: e.label }));
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="type-headline-l">
        Rolodex: every book and era, three a side
      </h1>
      <p className="mt-2 max-w-prose font-ui text-ink-muted">
        Today the book and era pages show only the one before and the one after.
        Here the same line, in the same spot and at the same size, turns
        through them all: swipe, drag, scroll sideways or use the arrow keys.
        Two smaller medallions fade out past each neighbour, and each bit of
        line fades with the medallion it leads to, so it never shows through.
        &ldquo;Back to&rdquo; returns the line to the page you are on.
      </p>
      <RolodexMock books={books} eras={eras} />
    </main>
  );
}
