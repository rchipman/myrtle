import Image from "@/components/myrtle/media-image";
import { cn } from "@/lib/cn";

/**
 * A story's medallion: its card picture in a gilt ring, else its number.
 * `thin`: a 1px ring with no gap, for small ones where the picture must show
 * (Rob, 2026-12-13, the echoes page).
 */
export function RoundPic({
  src,
  focus,
  n,
  size,
  thin,
}: {
  src?: string;
  focus?: [number, number];
  n?: number;
  size: number;
  thin?: boolean;
}) {
  // neither a picture nor a number: an empty ring is only a slot, so none
  // (idea-page-no-empty-slot)
  if (!src && n === undefined) return null;
  return (
    <span
      aria-hidden
      data-standin={src ? undefined : "number"}
      data-standin-for={src ? undefined : "story card"}
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full border-gilt bg-surface-sunken font-read text-read-0 text-ink-muted tabular-nums",
        thin ? "border" : "border-2",
      )}

      style={{ width: size, height: size }}
    >
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes={`${size * 2}px`}
          style={
            focus && {
              objectPosition: `${focus[0] * 100}% ${focus[1] * 100}%`,
            }
          }
          className={cn("rounded-full object-cover", !thin && "p-[3px]")}
        />
      ) : (
        n
      )}
    </span>
  );
}
