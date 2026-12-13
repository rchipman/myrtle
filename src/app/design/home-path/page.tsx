import Image from "next/image";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { pathPlain } from "@/lib/path-art";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { PAPER, Stamp } from "@/components/passport/stamp";
import { PathStamp } from "@/components/passport/awards";
import { Cover } from "@/components/passport/flip-passport";
import { MiniPassport } from "@/components/passport/passport-modal";
import { ARCS, FRAME_OF, type Arc } from "@/components/passport/arcs";

/**
 * Mock (Rob, 2026-12-12): the home page's path card moves from "cards on this
 * step" to the path's passport, now that the passport is how a path shows how
 * far you have come. The cards stay on My Journey and the Cards page. Dev only.
 */

const STEPS = ARCS.reduce((n, a) => n + a.stops.length, 0);

/** The arcs as a reader on step n sees them: every earlier stop stamped. */
function at(n: number) {
  let i = 0;
  let here: { arc: Arc; id: string } | null = null;
  const arcs = ARCS.map((a) => ({
    ...a,
    stops: a.stops.map((x) => {
      const got = i < n - 1;
      if (i === n - 1) here = { arc: a, id: x.id };
      i++;
      return { ...x, got, side: x.side?.map((y) => ({ ...y, got })) };
    }),
  }));
  const h = here as { arc: Arc; id: string } | null;
  const arc = arcs.find((a) => a.n === h?.arc.n) ?? arcs[0];
  return { arcs, arc, next: arc.stops.find((x) => x.id === h?.id) ?? null };
}

const TITLES: Record<number, string> = {
  2: "A flood and a tower",
  8: "At the mountain",
};

function Head({ n }: { n: number }) {
  return (
    <>
      <p className="type-kicker text-ink">The path · Continue</p>
      <h2 className="mt-(--space-1) type-headline-s">Continue: Step {n}</h2>
      <p className="mt-(--space-1) type-ui-caption text-ink-muted">
        Step {n} of {STEPS} · {TITLES[n]} ·{" "}
        {Math.round(((n - 1) / STEPS) * 100)}% of the path
      </p>
    </>
  );
}

function Award({ small = false }: { small?: boolean }) {
  return (
    <div className="mt-(--space-4) flex items-center gap-(--space-3) border-t border-rule pt-(--space-3)">
      <span className="shrink-0 opacity-60">
        <PathStamp
          id={small ? "home-award-b" : "home-award-a"}
          name="The Whole Story"
          ink="#a59d8c"
          size={small ? 64 : 72}
        />
      </span>
      <p className="type-ui-caption text-ink-muted">
        Walk all {STEPS} steps to stamp the back page:{" "}
        <span className="text-ink">The Whole Story, path complete</span>
      </p>
    </div>
  );
}

function Buttons() {
  return (
    <div className="mt-auto flex flex-wrap items-center gap-x-(--space-4) gap-y-(--space-2) pt-(--space-5)">
      <span className="rounded-full border border-rule-strong px-5 py-2 font-ui">
        Continue <span aria-hidden>→</span>
      </span>
      <span className="type-ui-caption text-ink-muted underline decoration-rule-strong underline-offset-4">
        All {STEPS} steps
      </span>
    </div>
  );
}

/** A: the painting stays; under the step, the passport open at this arc's page. */
function OpenPage({ n }: { n: number }) {
  const { arc, next } = at(n);
  const painting = pathPlain("whole-story");
  return (
    <section className={cn(CARD, "flex flex-col")}>
      {painting && (
        <figure className="-mx-2 -mt-2">
          <div className="relative aspect-[3/1] w-full overflow-hidden">
            <Image
              src={painting.src}
              alt={painting.alt}
              fill
              sizes="36rem"
              className="object-cover"
            />
          </div>
          <figcaption className="mx-2 mt-(--space-1) truncate type-ui-caption text-ink-muted">
            {painting.title}
          </figcaption>
        </figure>
      )}
      <div className="mt-(--space-3)">
        <Head n={n} />
      </div>
      <div
        className="mt-(--space-4) rounded-md px-3 pb-3 pt-2.5 shadow-raised"
        style={{ background: PAPER, border: "1px solid #ddd0b4" }}
      >
        <p className="flex justify-between border-b border-[#d8caa9] pb-1.5 font-ui text-[0.6rem] uppercase tracking-[0.16em] text-[#7a6b4f]">
          <span>
            Arc {arc.n} · {arc.title}
          </span>
          <span>Your passport</span>
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-1 gap-y-2">
          {arc.stops.flatMap((x) => {
            const isNext = x.id === next?.id;
            return [
              <span key={x.id} className="relative flex flex-col items-center">
                <Stamp
                  id={`hp-a-${n}-${x.id}`}
                  place={x.place}
                  date={x.date}
                  drawing={x.drawing ?? "uz"}
                  frame={FRAME_OF[x.id]}
                  ink={arc.ink}
                  state={x.got ? "inked" : isNext ? "ghost" : "empty"}
                  size={88}
                />
                {isNext && (
                  <span className="-mt-1 font-ui text-[0.6rem] uppercase tracking-[0.14em] text-[#7a6b4f]">
                    Next stamp
                  </span>
                )}
              </span>,
              ...(x.side ?? []).map((y) => (
                <Stamp
                  key={y.id}
                  id={`hp-a-${n}-${y.id}`}
                  place={y.place}
                  date={y.date}
                  drawing={y.drawing ?? "uz"}
                  frame={FRAME_OF[y.id]}
                  ink={arc.ink}
                  state={y.got ? "inked" : "empty"}
                  size={62}
                />
              )),
            ];
          })}
        </div>
      </div>
      <Award />
      <Buttons />
    </section>
  );
}

/** B: the passport is the picture: its closed cover beside the step and the stamp waiting. */
function Closed({ n }: { n: number }) {
  const { arcs, arc, next } = at(n);
  return (
    <section className={cn(CARD, "flex flex-col")}>
      <div className="flex flex-wrap items-start gap-(--space-4)">
        {/* the passport's own cover (260 by 370) at 70% */}
        <div className="relative h-[259px] w-[182px] shrink-0">
          <div
            className="absolute left-0 top-0 h-[370px] w-[260px] origin-top-left shadow-raised"
            style={{ transform: "scale(0.7)" }}
          >
            <Cover arcs={arcs} seal={null} fresh={null} />
          </div>
        </div>
        <div className="min-w-[12rem] flex-1">
          <Head n={n} />
          {next && (
            <div
              className="mt-(--space-3) flex items-center gap-3 rounded-md p-2"
              style={{ background: PAPER, border: "1px solid #ddd0b4" }}
            >
              <Stamp
                id={`hp-b-${n}-${next.id}`}
                place={next.place}
                date={next.date}
                drawing={next.drawing ?? "uz"}
                frame={FRAME_OF[next.id]}
                ink={arc.ink}
                state="ghost"
                size={84}
              />
              <p className="font-ui text-[0.7rem] leading-snug text-[#7a6b4f]">
                <span className="uppercase tracking-[0.14em]">Next stamp</span>
                <br />
                Finish this step to stamp{" "}
                {next.place
                  .toLowerCase()
                  .replace(/\b\w/g, (c) => c.toUpperCase())}{" "}
                in Arc {arc.n}
              </p>
            </div>
          )}
        </div>
      </div>
      <Award small />
      <Buttons />
    </section>
  );
}

/** C: the painting, then a small plain passport that opens to flip through, beside the stamp waiting. */
function Small({ n }: { n: number }) {
  const { arcs, arc, next } = at(n);
  const all = arcs.flatMap((a) =>
    a.stops.flatMap((x) => [x, ...(x.side ?? [])]),
  );
  const painting = pathPlain("whole-story");
  return (
    <section className={cn(CARD, "flex flex-col")}>
      {painting && (
        <figure className="-mx-2 -mt-2">
          <div className="relative aspect-[3/1] w-full overflow-hidden">
            <Image
              src={painting.src}
              alt={painting.alt}
              fill
              sizes="36rem"
              className="object-cover"
            />
          </div>
          <figcaption className="mx-2 mt-(--space-1) truncate type-ui-caption text-ink-muted">
            {painting.title}
          </figcaption>
        </figure>
      )}
      <div className="mt-(--space-3)">
        <Head n={n} />
      </div>
      <div className="mt-(--space-4) flex items-center gap-(--space-4)">
        <MiniPassport
          name="The Whole Story"
          got={all.filter((x) => x.got).length}
          of={all.length}
          openAt={2}
        />
        {next && (
          <div className="flex min-w-0 items-center gap-2">
            <Stamp
              id={`hp-c-${n}-${next.id}`}
              place={next.place}
              date={next.date}
              drawing={next.drawing ?? "uz"}
              frame={FRAME_OF[next.id]}
              ink={arc.ink}
              state="ghost"
              size={76}
            />
            <p className="type-ui-caption text-ink-muted">
              <span className="text-ink">Next stamp</span>
              <br />
              Finish this step to stamp{" "}
              {next.place
                .toLowerCase()
                .replace(/\b\w/g, (c) => c.toUpperCase())}
              <br />
              <span className="tabular-nums">
                {all.filter((x) => x.got).length} of {all.length} stamps
              </span>
            </p>
          </div>
        )}
      </div>
      <Award />
      <Buttons />
    </section>
  );
}

function Row({
  title,
  note,
  children,
}: {
  title: string;
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="max-w-prose space-y-1">
        <h2 className="type-headline-s">{title}</h2>
        <p className="font-ui text-sm text-ink-muted">{note}</p>
      </div>
      <div className="flex flex-wrap items-start gap-8">{children}</div>
    </section>
  );
}

const W = ({
  w,
  label,
  children,
}: {
  w: string;
  label: string;
  children: ReactNode;
}) => (
  <div className="space-y-2" style={{ width: w }}>
    <p className="font-ui text-xs uppercase tracking-[0.14em] text-ink-muted">
      {label}
    </p>
    {children}
  </div>
);

export default function HomePathMock() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-6 py-10">
      <header className="max-w-prose space-y-2">
        <p className="type-kicker">Mock · Home</p>
        <h1 className="type-headline-m">The home path card, as a passport</h1>
        <p className="font-reading text-lg text-ink-muted">
          The home card stops showing this step&apos;s cards and shows the
          path&apos;s passport instead: the stamps you have, and the one waiting
          for this step. The cards stay on My Journey and the Cards page. The
          award line becomes the empty &ldquo;path complete&rdquo; stamp from
          the back page.
        </p>
      </header>

      <Row
        title="C · A small passport that opens"
        note="The painting stays. A small, plain cover (the flower, the path's name, one foil line for the stamps so far) sits beside the stamp this step will give you. Click the cover: the full cover grows out of it to the middle of the screen and falls open at your arc, no box around it; flip by clicking a page or with the arrow keys. Esc, the cross or a click outside closes it back into the card. The reader here is on step 8, as in the passport mock."
      >
        <W w="36rem" label="Step 8, home width">
          <Small n={8} />
        </W>
        <W w="22rem" label="Step 8, phone">
          <Small n={8} />
        </W>
      </Row>

      <Row
        title="A · The painting, then this arc's page (earlier)"
        note="Keeps the Whole Story painting. Under the step, the passport open at the arc you are in: stamps you have in ink, the next one in grey, the rest as outlines."
      >
        <W w="36rem" label="Step 2, home width">
          <OpenPage n={2} />
        </W>
        <W w="22rem" label="Step 8, phone">
          <OpenPage n={8} />
        </W>
      </Row>

      <Row
        title="B · The passport is the picture (earlier)"
        note="No painting. The closed passport, whose cover tracks every arc, sits beside the step, with the stamp this step will give you."
      >
        <W w="36rem" label="Step 2, home width">
          <Closed n={2} />
        </W>
        <W w="22rem" label="Step 8, phone">
          <Closed n={8} />
        </W>
      </Row>
    </main>
  );
}
