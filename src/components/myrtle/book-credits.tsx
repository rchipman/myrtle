import type { OpenBook } from "@/lib/content/shelf";
import { ArtSwap } from "./art-swap";
import { creditLine } from "@/lib/credit";

/** The book's cover and fact pictures, credited at the foot of its page. */
export function BookCredits({ book }: { book: OpenBook }) {
  const images = [book.hero, ...book.context.map((c) => c.art)].flatMap((a) =>
    a?.image ? [a.image] : [],
  );
  return (
    <footer className="book-credits type-ui-caption text-ink-muted">
      <h2 className="sr-only">Picture credits</h2>
      <ul className="flex flex-wrap gap-x-(--space-3) gap-y-1">
        {images.map((img) => (
          <li key={img.src}>
            <ArtSwap img={img}>
              {(pic) => (
                <>
                  {pic.title} ·{" "}
                  <a
                    href={pic.sourceUrl}
                    className="link-underline hover:text-ink"
                  >
                    {creditLine(pic.credit)}
                  </a>
                </>
              )}
            </ArtSwap>
          </li>
        ))}
      </ul>
    </footer>
  );
}
