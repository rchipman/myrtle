import { BookCover, type CoverBook } from "@/components/progress/journey-row";

/**
 * Up to three book covers fanned out, the first in the middle on top: the
 * leather covers from My Journey (Rob, 2026-12-12: "the books on there should
 * use the new covers"), shown plain, with no reading progress, for the Read
 * page's story in order.
 */
export function CoverFan({ books }: { books: CoverBook[] }) {
  const fan = books.slice(0, 3);
  const order = [1, 0, 2].filter((i) => i < fan.length);
  const mid = (order.length - 1) / 2;
  return (
    <span aria-hidden className="relative flex h-48 justify-center pt-4">
      {order.map((i, k) => {
        const b = fan[i];
        const d = k - mid;
        return (
          <span
            key={b.osis}
            className="absolute top-5"
            style={{
              transform: `translateX(${d * 44}px) translateY(${Math.abs(d) * 8}px) rotate(${d * 9}deg)`,
              zIndex: 10 - i,
            }}
          >
            {/* read 1 of 2: neither dimmed as not begun nor gilt as finished */}
            <BookCover s={b} read={1} of={2} width={100} ribbon={false} bare />
          </span>
        );
      })}
    </span>
  );
}
