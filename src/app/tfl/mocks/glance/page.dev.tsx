import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookArt } from "@/lib/book-art";
import { cardBack } from "@/lib/content/card-back";
import { cardFaces } from "@/lib/content/site-content";
import { displayFace } from "@/lib/card-faces";
import { GlanceMock, type MockBook } from "./glance-mock";

export const metadata: Metadata = {
  title: "At a glance · Design system",
  robots: { index: false },
};

const BOOKS: [string, string, number, number][] = [
  ["genesis", "Genesis", 50, 50],
  ["exodus", "Exodus", 40, 12],
  ["ruth", "Ruth", 4, 0],
];

/**
 * Mock (Rob, 2026-12-11: the chapter and award fans "need improvement next
 * to the cards now, they look not as polished"; "whats a deck look like when
 * completed?"). The My Journey fans redrawn in the key-idea card's look, and
 * ways to mark a finished deck. Dev only; nothing here is wired in.
 */
export default function Page() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const books: MockBook[] = BOOKS.map(([id, name, total, read]) => {
    const img = bookArt(id, "hero")?.image;
    return {
      id,
      name,
      total,
      read,
      src: img?.src ?? "",
      focus: img?.focus ?? [0.5, 0.5],
      back: cardBack(id),
    };
  });
  const faces = cardFaces()
    .map(displayFace)
    .filter((f) => f.book === "genesis")
    .slice(0, 3);
  return (
    <main className="mx-auto max-w-[96rem] px-5 pb-24 sm:px-8">
      <GlanceMock books={books} faces={faces} />
    </main>
  );
}
