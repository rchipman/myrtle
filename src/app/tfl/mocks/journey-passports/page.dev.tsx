import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { MiniPassport } from "@/components/passport/passport-modal";
import { PlainCover } from "@/components/passport/flip-passport";
import { PATH_ARCS } from "@/components/passport/path-arcs";
import type { SealTier } from "@/components/passport/awards";

/**
 * Mock (Rob, 2026-12-12): the reader's path passports on My Journey. Each path
 * has its own passport, as each book has its own card back: its own leather,
 * foil emblem and border. Started ones lie on the card where they were set
 * down and open to flip through; the rest wait, blank, until the first step.
 * Dev only.
 */

type Shelf = {
  id: string;
  name: string;
  got: number;
  of: number;
  tilt: number;
  /** The Scholar seal on the cover, once the path test is passed. */
  seal?: SealTier;
  /** A caption in place of the stamp count (the seal examples). */
  note?: string;
};

/** A reader partway through two paths, done with one, not started on two. */
const SHELF: Shelf[] = [
  { id: "whole-story", name: "The Whole Story", got: 8, of: 40, tilt: -2 },
  {
    id: "christmas",
    name: "The Christmas Story",
    got: 13,
    of: 13,
    tilt: 3,
    seal: "gold",
  },
  { id: "the-exodus", name: "The Exodus", got: 5, of: 19, tilt: -4 },
  {
    id: "jesus-in-the-old-testament",
    name: "Jesus in the Old Testament",
    got: 0,
    of: 16,
    tilt: 2,
  },
  {
    id: "how-we-got-the-bible",
    name: "How We Got the Bible",
    got: 0,
    of: 11,
    tilt: -1,
  },
];

function Caption({ p }: { p: Shelf }) {
  return (
    <span className="mt-3 block max-w-[7.5rem] text-center font-ui text-xs leading-snug">
      <span className="block font-medium text-ink">{p.name}</span>
      <span className="block text-ink-muted">
        {p.note ??
          (p.got === 0
            ? "Not started"
            : p.got === p.of
              ? "Complete"
              : `${p.got} of ${p.of} stamps`)}
      </span>
    </span>
  );
}

/** One that is not started yet: the same cover, laid down dim and unopened. */
function Blank({ p, width }: { p: Shelf; width: number }) {
  return (
    <span
      className="block overflow-hidden rounded-[1px_3px_3px_1px] opacity-55 grayscale-[.5] shadow-[0_2px_5px_rgba(40,30,10,.2)]"
      style={{
        width,
        height: (width * 370) / 260,
        rotate: `${p.tilt}deg`,
      }}
      aria-label={`${p.name}, not started`}
    >
      <span
        aria-hidden
        className="block origin-top-left"
        style={{ transform: `scale(${width / 260})` }}
      >
        <PlainCover title={p.name} look={p.id} fraction={0} />
      </span>
    </span>
  );
}

/** The same finished passport as an Explorer (no test) and with each Scholar seal: the path test decides it, as a book's does (80% bronze, 90% silver, every answer gold). */
const SEALS: Shelf[] = (
  [
    [undefined, "Explorer: no test, no seal"],
    ["bronze", "Scholar: bronze, 80% on the test"],
    ["silver", "Scholar: silver, 90%"],
    ["gold", "Scholar: gold, every answer"],
  ] as const
).map(([seal, note], i) => ({
  id: "christmas",
  name: "The Christmas Story",
  got: 13,
  of: 13,
  tilt: [-2, 2, -3, 1][i],
  seal,
  note,
}));

function Passports({
  width,
  shelf = SHELF,
}: {
  width: number;
  shelf?: Shelf[];
}) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-6 gap-y-8 sm:justify-start">
      {shelf.map((p, i) => (
        <li key={`${p.id}-${i}`} className="flex flex-col items-center">
          {p.got > 0 ? (
            <MiniPassport
              name={p.name}
              got={p.got}
              of={p.of}
              openAt={p.id === "whole-story" ? 2 : p.got === p.of ? 3 : 1}
              arcs={PATH_ARCS[p.id]}
              seal={p.seal}
              look={p.id}
              tilt={p.tilt}
              width={width}
            />
          ) : (
            <Blank p={p} width={width} />
          )}
          <Caption p={p} />
        </li>
      ))}
    </ul>
  );
}

export default function JourneyPassportsMock() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="type-kicker text-ink-muted">Design mock · draft</p>
      <h1 className="type-headline-l mt-1">Passports on My Journey</h1>
      <p className="mt-2 max-w-prose font-ui text-sm text-ink-muted">
        Each path has its own passport, as each book has its own card back: its
        own leather, emblem and border. Started ones lie on the card and open to
        flip through. The rest wait, dim, until the first step. Each has its own
        count of steps, in three parts with a visa each; the stamps borrow the
        Whole Story&apos;s drawings for now.
      </p>

      <h2 className="mt-10 type-kicker text-ink">
        A · A shelf on the hub, in place of the Paths row
      </h2>
      <section
        aria-labelledby="pp"
        className={cn(CARD, "mt-3 px-5 pt-5 pb-6 sm:px-7")}
      >
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="pp" className="font-ui text-lg font-medium">
            Passports
          </h3>
          <Link
            href="/paths"
            className="font-ui text-sm text-ink-muted underline"
          >
            All paths
          </Link>
        </div>
        <p className="mt-1 font-ui text-sm text-ink-muted">
          1 complete · 2 under way · 21 stamps in all
        </p>
        <div className="mt-6">
          <Passports width={84} />
        </div>
      </section>

      <h2 className="mt-12 type-kicker text-ink">
        B · Larger, on their own page (My Journey, Passports)
      </h2>
      <section className={cn(CARD, "mt-3 px-5 pt-6 pb-8 sm:px-7")}>
        <Passports width={108} />
      </section>

      <h2 className="mt-12 type-kicker text-ink">
        C · Scholar seals: the wax seal on its ribbon, on the cover
      </h2>
      <section className={cn(CARD, "mt-3 px-5 pt-8 pb-8 sm:px-7")}>
        <Passports width={108} shelf={SEALS} />
      </section>
    </main>
  );
}
