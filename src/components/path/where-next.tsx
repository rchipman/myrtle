import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import { ArrowRight, ImageIcon } from "lucide-react";

export type WhereNextChoice = {
  id: string;
  title: string;
  /** "A side stop" or "Stop 7". */
  kind: string;
  minutes: number;
  /** The stop's own sketch; none yet shows the picture-to-come slot. */
  sketch?: { src: string; alt: string };
  /** The road on: marked as the usual way. */
  road?: boolean;
  /** The road stop's number. */
  stop?: number;
};

/**
 * Where next (side-stop-handoff-choice): the slide a road stop ends on when
 * its close offers a side stop. A card for each side stop and one for the
 * road on, each with that stop's sketch, its title and a meta line. The
 * narrator reads the offer over it and waits.
 */
export function WhereNext({ choices }: { choices: WhereNextChoice[] }) {
  return (
    <ul
      className="grid list-none gap-(--space-4) p-0 sm:grid-cols-2"
      data-where-next
    >
      {choices.map((c) => (
        <li key={c.id} className="contents">
          <Link
            href={`/path/${c.id}`}
            data-side-stop={c.road ? undefined : c.id}
            data-road-on={c.road ? "" : undefined}
            className="group flex flex-col gap-(--space-3) rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-focus"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg mask-b-from-70%">
              {c.sketch ? (
                <Image
                  src={c.sketch.src}
                  alt={c.sketch.alt}
                  fill
                  sizes="(min-width: 48rem) 26rem, 100vw"
                  className="object-cover"
                />
              ) : (
                <div
                  className="art-placeholder grid h-full w-full place-items-center"
                  data-standin="hatched"
                >
                  <ImageIcon aria-hidden className="size-6 text-ink-muted" />
                </div>
              )}
            </div>
            <div>
              <p className="type-kicker text-ink">
                {c.kind} · {c.minutes} min
              </p>
              <p className="font-reading text-2xl font-medium group-hover:underline">
                {c.title}
              </p>
              <p className="mt-(--space-1) inline-flex items-center gap-1 type-ui-body font-medium text-ink">
                {c.road ? `On to stop ${c.stop}` : "Take the side stop"}
                <ArrowRight aria-hidden className="size-4" />
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
