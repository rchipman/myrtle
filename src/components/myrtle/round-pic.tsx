import Image from "next/image";

/** A story's medallion: its card picture in a gilt ring, else its number. */
export function RoundPic({
  src,
  focus,
  n,
  size,
}: {
  src?: string;
  focus?: [number, number];
  n?: number;
  size: number;
}) {
  return (
    <span
      aria-hidden
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-gilt bg-surface-sunken font-read text-read-0 text-ink-muted tabular-nums"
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
          className="rounded-full object-cover p-[3px]"
        />
      ) : (
        n
      )}
    </span>
  );
}
