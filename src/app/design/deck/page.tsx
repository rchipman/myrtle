import { notFound } from "next/navigation";
import { displayFace } from "@/lib/card-faces";
import { cardBack } from "@/lib/content/card-back";
import { quoteExtras } from "@/lib/content/quote-listen";
import { cardFaces, visibleBooks } from "@/lib/content/site-content";
import { DeckMock } from "./deck-mock";

/**
 * Mock: a book's deck of key-idea cards, the card back and the flip (Rob,
 * 2026-12-11: "like the passport preview, build a deck and key idea preview
 * so we can work through how we will display and the animation"). Every card
 * is one fixed size, front and back, and the fit check measures all of them.
 * Dev only.
 */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  // Each verse heard aloud and in the other translation, for the card's foot.
  const faces = cardFaces()
    .map(displayFace)
    .map((f) => {
      if (!f.verse.ref) return f;
      const x = quoteExtras({
        ref: f.verse.ref,
        translation: f.translation,
        text: f.verse.text,
      });
      return {
        ...f,
        ...(x.listen && { listen: x.listen }),
        ...(x.alt && { alt: x.alt }),
      };
    });
  const books = visibleBooks().map((b) => ({ id: b.id, title: b.title }));
  const backs = Object.fromEntries(books.map((b) => [b.id, cardBack(b.id)]));
  return (
    <main className="mx-auto max-w-[96rem] px-5 pb-24 sm:px-8">
      <DeckMock faces={faces} books={books} backs={backs} />
    </main>
  );
}
