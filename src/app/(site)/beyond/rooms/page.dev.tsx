import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Image from "@/components/myrtle/media-image";
import { PictureCredit } from "@/components/myrtle/outside-picture";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import Link from "@/components/myrtle/link";
import { ROOMS, type Room } from "@/lib/beyond/museum";

export const metadata: Metadata = {
  title: "Beyond",
  robots: { index: false },
};

/**
 * The way in to Beyond as a museum (beyond-room-sample): every era a room,
 * in the order of time, one of them open. Hidden from readers (page.dev.tsx)
 * until Rob has answered on it; /beyond stays as it is till then.
 */
export default function Page() {
  return (
    <div className="space-y-(--space-7) py-10">
      <header className="max-w-2xl">
        <h1 className="font-reading text-4xl font-medium">Beyond</h1>
        <p className="mt-(--space-4) font-reading text-xl text-ink-muted">
          The last page of the Bible isn&rsquo;t the end of the story. People
          copied it, argued over it, died for it and hurt each other with it.
        </p>
        <p className="mt-(--space-4) font-reading text-3xl leading-read-tight font-medium text-balance">
          This is what humans did with that thing.
        </p>
      </header>
      <section aria-labelledby="rooms">
        <h2 id="rooms" className="type-ui-heading text-ink">
          Each room is an era
        </h2>
        <ol className="mt-(--space-4) grid grid-cols-2 gap-x-(--space-4) gap-y-(--space-5) md:grid-cols-3">
          {ROOMS.map((r, i) => (
            <li
              key={r.id}
              className={
                r.href
                  ? "col-span-2"
                  : i === 0 || i === ROOMS.length - 1
                    ? "col-span-2 md:col-span-1"
                    : undefined
              }
            >
              <Door room={r} />
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="pictures">
        <h2 id="pictures" className="type-ui-heading text-ink">
          The pictures
        </h2>
        <ul className="mt-(--space-3) max-w-3xl space-y-1 type-ui-caption text-ink-muted">
          {ROOMS.map((r) => (
            <li key={r.id}>
              <PictureCredit img={r.picture} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Door({ room }: { room: Room }) {
  const { picture: p } = room;
  const [x, y] = p.focus ?? [0.5, 0.5];
  const inside = (
    <>
      <span className="relative block h-44 overflow-hidden rounded-md sm:h-64">
        <Image
          src={p.src}
          alt={p.alt}
          fill
          sizes={
            room.href
              ? "(min-width: 768px) 55vw, 100vw"
              : "(min-width: 768px) 28vw, 50vw"
          }
          style={{ objectPosition: `${x * 100}% ${y * 100}%` }}
          className="object-cover"
        />
        {!room.href && <PictureLightbox img={p} />}
      </span>
      <span className="mt-(--space-3) flex items-center gap-2 font-reading text-lg leading-snug font-medium">
        {room.name}
        {room.href && <ArrowRight aria-hidden className="size-4 shrink-0" />}
      </span>
      <span className="mt-1 block font-ui text-sm text-ink-muted tabular-nums">
        {room.years}
      </span>
      {!room.href && (
        <span className="block font-ui text-sm text-ink-muted">
          Not open yet
        </span>
      )}
    </>
  );
  return room.href ? (
    <Link
      href={room.href}
      className="group block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
    >
      {inside}
    </Link>
  ) : (
    <div>{inside}</div>
  );
}
