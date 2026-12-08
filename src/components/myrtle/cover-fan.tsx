import Image from "next/image";
import { ArtSwap } from "./art-swap";
import { Flower } from "@/components/myrtle/brand";
import type { ShelfBook } from "@/lib/content/shelf";

/**
 * Up to three book covers fanned out, the first in the middle on top, each
 * with the book's cover plate in miniature: the fan from My Journey's Books
 * glance (Rob, 2026-12-07), for the Read page's story in order.
 */
export function CoverFan({
  books,
}: {
  books: Array<{ key: string; name: string; cover: ShelfBook["cover"] }>;
}) {
  const fan = books.slice(0, 3);
  const order = [1, 0, 2].filter((i) => i < fan.length);
  const mid = (order.length - 1) / 2;
  return (
    <span aria-hidden className="relative flex h-44 justify-center pt-4">
      {order.map((i, k) => {
        const b = fan[i];
        const d = k - mid;
        return (
          <span
            key={b.key}
            className="absolute top-4 w-24 overflow-hidden rounded-lg border border-rule bg-surface-raised shadow-raised sm:w-28"
            style={{
              transform: `translateX(${d * 40}px) translateY(${Math.abs(d) * 8}px) rotate(${d * 9}deg)`,
              zIndex: 10 - i,
            }}
          >
            <span className="relative block aspect-[4/5]">
              {b.cover && (
                <ArtSwap img={b.cover}>
                  {(pic, paired) => {
                    const [fx, fy] = pic.focus ?? [0.5, 0.4];
                    return (
                      <Image
                        src={pic.src}
                        alt=""
                        fill
                        sizes="112px"
                        loading={paired ? "lazy" : undefined}
                        className="object-cover"
                        style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                      />
                    );
                  }}
                </ArtSwap>
              )}
              <span className="absolute inset-x-2 bottom-2.5 rounded-sm border border-rule-strong bg-surface-raised/92 px-1 pt-1.5 pb-1.5 text-center shadow-[0_0.25rem_0.75rem_rgb(0_0_0/0.25)] outline outline-offset-2 outline-surface-raised/80">
                <span className="flex items-center justify-center gap-1">
                  <span className="h-px w-3 bg-gilt" />
                  <svg viewBox="-26 -26 52 52" className="size-3">
                    <Flower />
                  </svg>
                  <span className="h-px w-3 bg-gilt" />
                </span>
                <span className="mt-0.5 block truncate font-reading text-sm leading-tight text-ink">
                  {b.name}
                </span>
              </span>
            </span>
          </span>
        );
      })}
    </span>
  );
}
