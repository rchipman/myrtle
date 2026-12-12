import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { rolodexBooks, rolodexEras } from "@/lib/content/rolodex";
import { RolodexMock } from "./rolodex-mock";

export const metadata: Metadata = {
  title: "Rolodex · Design system",
  robots: { index: false },
};

/**
 * Mock (Rob, 2026-12-11): on the book and era pages, turn through every
 * book or era in the spot the neighbour line sits today, and a picker for
 * the far jumps. Approved 2026-12-12 and live as components/myrtle/rolodex.tsx;
 * this mock stays as the record.
 */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  const books = rolodexBooks();
  const eras = rolodexEras();
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="type-headline-l">
        One line for books and eras, and a picker
      </h1>
      <div className="mt-2 max-w-prose space-y-2 font-ui text-ink-muted">
        <p>
          The book and era pages share one line, in the spot and at the size the
          book line has today. Swipe, drag, scroll sideways or use the arrow
          keys to turn it. Two smaller medallions fade out past each neighbour,
          and each bit of line fades with the medallion it leads to.
        </p>
        <p>
          For the far jumps, tap the middle medallion: every book, by shelf, or
          every era, opens beneath it. Tapping a medallion at the side opens it
          straight away, as the links do today.
        </p>
        <p>
          The eras now borrow a painting from one of their books instead of the
          blurry sketches, so both lines match.
        </p>
      </div>
      <RolodexMock books={books} eras={eras} />
    </main>
  );
}
