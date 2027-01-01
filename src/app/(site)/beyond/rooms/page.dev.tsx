import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Image from "@/components/myrtle/media-image";
import {
  OutsidePicture,
  PictureCredit,
} from "@/components/myrtle/outside-picture";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import { ButtonLink } from "@/components/myrtle/button";
import { Disclosure } from "@/components/myrtle/disclosure";
import { cn } from "@/lib/cn";
import { ROOMS, THE_THING, type Room } from "@/lib/beyond/museum";

export const metadata: Metadata = {
  title: "Beyond",
  robots: { index: false },
};

/**
 * The way in to Beyond as a museum (beyond-room-sample, mock B): a floor plan
 * of seven rooms in the order of time, each with a doorway to the next, and
 * one of them lit. Hidden from readers (page.dev.tsx) until Rob has answered
 * on it; /beyond stays as it is till then.
 */
export default function Page() {
  return (
    <div className="space-y-(--space-7) py-10">
      <header className="grid items-start gap-(--space-5) md:grid-cols-[3fr_2fr] md:gap-(--space-7)">
        <div>
          <h1 className="font-reading text-2xl font-medium">Beyond</h1>
          <p className="mt-(--space-4) max-w-xl font-reading text-xl text-ink-muted">
            The last page of the Bible isn&rsquo;t the end of the story. People
            copied it, argued over it, died for it and hurt each other with it.
          </p>
          <p className="mt-(--space-5) max-w-md font-reading text-4xl leading-read-tight font-medium text-balance">
            This is what humans did with that thing.
          </p>
        </div>
        <OutsidePicture
          img={THE_THING}
          sizes="(min-width: 768px) 40vw, 100vw"
          aspect="aspect-[8/5]"
          preload
        />
      </header>
      <section aria-labelledby="rooms">
        <h2 id="rooms" className="font-reading text-3xl font-medium">
          Seven rooms, one door open
        </h2>
        <p className="mt-1 font-ui text-sm text-ink-muted">
          Each room is an era. The doorways lead from one to the next.
        </p>
        {/* The walls are the gaps: the plan's own colour shows between rooms. */}
        <ol className="mt-(--space-4) grid grid-cols-3 gap-1 rounded-md bg-ink p-1 md:grid-flow-col md:grid-cols-[1fr_2.5fr_1fr] md:grid-rows-3 ink:bg-rule-strong">
          {ROOMS.map((r, i) => (
            <li
              key={r.id}
              className={cn(
                "relative",
                r.href
                  ? "col-span-3 bg-surface-raised md:col-span-1 md:row-span-3"
                  : "bg-surface-sunken",
              )}
            >
              {r.href ? <OpenRoom room={r} /> : <ClosedRoom room={r} />}
              {DOORWAYS[i] && (
                <span
                  aria-hidden
                  className={cn("absolute bg-surface-sunken", DOORWAYS[i])}
                />
              )}
            </li>
          ))}
        </ol>
      </section>
      <Disclosure title="The other rooms’ pictures" flat>
        <ul className="max-w-3xl space-y-1 type-ui-caption text-ink-muted">
          {ROOMS.filter((r) => !r.href).map((r) => (
            <li key={r.id}>
              <PictureCredit img={r.picture} />
            </li>
          ))}
        </ul>
      </Disclosure>
    </div>
  );
}

/** A gap in the wall to the next room: sideways on a phone, down on a wide
 *  screen, where each side of the plan is a column. */
const ALONG =
  "top-6 -right-1 h-10 w-1 md:top-auto md:right-auto md:-bottom-1 md:left-1/2 md:h-1 md:w-12 md:-translate-x-1/2";
const DOORWAYS = [
  ALONG,
  ALONG,
  "-bottom-1 left-1/2 h-1 w-10 -translate-x-1/2 md:top-1/3 md:-right-1 md:bottom-auto md:left-auto md:h-12 md:w-1 md:translate-x-0",
  "-bottom-1 left-[16%] h-1 w-10 -translate-x-1/2 md:top-16 md:-right-1 md:bottom-auto md:left-auto md:h-12 md:w-1 md:translate-x-0",
  ALONG,
  ALONG,
];

function RoomPicture({ room, sizes }: { room: Room; sizes: string }) {
  const { picture: p } = room;
  const [x, y] = p.focus ?? [0.5, 0.5];
  return (
    <Image
      src={p.src}
      alt={p.alt}
      fill
      sizes={sizes}
      style={{ objectPosition: `${x * 100}% ${y * 100}%` }}
      className={cn("object-cover", !room.href && "opacity-70 grayscale")}
    />
  );
}

function OpenRoom({ room }: { room: Room }) {
  return (
    <div className="flex h-full flex-col p-(--space-4) md:p-(--space-5)">
      <div className="relative min-h-52 flex-1 overflow-hidden rounded-md md:min-h-80 bg-surface-sunken">
        <RoomPicture room={room} sizes="(min-width: 768px) 90vw, 130vw" />
        <PictureLightbox img={room.picture} />
      </div>
      <p className="mt-(--space-2) type-ui-caption text-ink-muted">
        <PictureCredit img={room.picture} />
      </p>
      <p className="mt-(--space-4) font-ui text-sm text-ink-muted tabular-nums">
        {room.years}
      </p>
      <h3 className="mt-1 font-reading text-3xl leading-snug font-medium text-balance">
        {room.name}
      </h3>
      <div className="mt-(--space-2) flex flex-wrap items-end justify-between gap-(--space-4)">
        <p className="max-w-md font-reading text-lg">
          The book of Acts stops with Paul a prisoner in Rome. Here are twelve
          questions people asked in the 250 years that followed.
        </p>
        <div className="flex w-full flex-col gap-(--space-3) sm:w-auto sm:flex-row">
          <ButtonLink href="/beyond/rooms/rented-house" variant="secondary">
            Look around Paul&rsquo;s house
          </ButtonLink>
          <ButtonLink
            href={room.href!}
            aria-label={`Go in: ${room.name}`}
            className="w-full sm:w-auto"
          >
            Go in <ArrowRight aria-hidden className="size-4" />
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function ClosedRoom({ room }: { room: Room }) {
  return (
    <div className="p-(--space-2) md:p-(--space-4)">
      <div className="relative h-20 overflow-hidden rounded-md md:h-28 bg-rule">
        <RoomPicture room={room} sizes="(min-width: 768px) 20vw, 33vw" />
        <PictureLightbox img={room.picture} />
      </div>
      <h3 className="mt-(--space-3) font-reading text-base leading-snug font-medium md:text-lg">
        {room.name}
      </h3>
      <p className="mt-1 font-ui text-sm text-ink-muted tabular-nums">
        {room.years}
      </p>
      <p className="font-ui text-sm text-ink-muted">Not open yet</p>
    </div>
  );
}
