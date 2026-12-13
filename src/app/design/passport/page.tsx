import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  DRAWINGS,
  INK,
  PAPER,
  Stamp,
  type Frame,
  type State,
} from "@/components/passport/stamp";
import { FlipPassport } from "@/components/passport/flip-passport";
import { ARCS, FRAME_OF } from "@/components/passport/arcs";

// ---- the stops in the mock

type Stop = {
  id: string;
  place: string;
  date: string;
  drawing: keyof typeof DRAWINGS;
  frame: Frame;
  side?: Stop;
};

const ARC1: Stop[] = [
  {
    id: "eden",
    place: "EDEN",
    date: "Before history",
    drawing: "eden",
    frame: "seal",
  },
  {
    id: "babel",
    place: "BABEL",
    date: "The distant past",
    drawing: "babel",
    frame: "square",
  },
  {
    id: "moriah",
    place: "MORIAH",
    date: "About 2000 BC",
    drawing: "moriah",
    frame: "dashed",
  },
  {
    id: "peniel",
    place: "PENIEL",
    date: "Jacob's day",
    drawing: "peniel",
    frame: "diamond",
  },
  {
    id: "egypt",
    place: "EGYPT",
    date: "Joseph's day",
    drawing: "egypt",
    frame: "rings",
    side: {
      id: "uz",
      place: "UZ",
      date: "Long ago",
      drawing: "uz",
      frame: "circle",
    },
  },
];

const ARC2: Stop[] = [
  {
    id: "horeb",
    place: "HOREB",
    date: "1400s or 1200s BC",
    drawing: "horeb",
    frame: "square",
  },
  {
    id: "sea",
    place: "THE SEA",
    date: "Months later",
    drawing: "sea",
    frame: "circle",
  },
  {
    id: "sinai",
    place: "SINAI",
    date: "Three months on",
    drawing: "sinai",
    frame: "diamond",
  },
  {
    id: "moab",
    place: "MOAB",
    date: "Forty years on",
    drawing: "moab",
    frame: "seal",
  },
];

/** The Exodus path's own passport: the same places share their drawings. */
const EXODUS: Stop[] = [
  {
    id: "ex-egypt",
    place: "GOSHEN",
    date: "Many years on",
    drawing: "egypt",
    frame: "circle",
  },
  {
    id: "ex-horeb",
    place: "HOREB",
    date: "Forty years on",
    drawing: "horeb",
    frame: "dashed",
  },
  {
    id: "ex-sea",
    place: "THE SEA",
    date: "The night of escape",
    drawing: "sea",
    frame: "rings",
  },
  {
    id: "ex-sinai",
    place: "SINAI",
    date: "The third month",
    drawing: "sinai",
    frame: "square",
  },
  {
    id: "ex-moab",
    place: "MOAB",
    date: "The fortieth year",
    drawing: "moab",
    frame: "diamond",
  },
];

function PassportPage({
  heading,
  stops,
  ink,
  states,
  page,
  award = "Arc award",
}: {
  heading: string;
  stops: Stop[];
  ink: string;
  states: State[];
  page: number;
  award?: string;
}) {
  return (
    <div
      className="relative w-full max-w-[34rem] overflow-hidden rounded-md px-5 pb-8 pt-6 shadow-md"
      style={{ background: PAPER, border: "1px solid #ddd0b4" }}
    >
      <div className="flex items-baseline justify-between border-b border-[#d8caa9] pb-2 font-ui text-[0.7rem] uppercase tracking-[0.18em] text-[#7a6b4f]">
        <span>{heading}</span>
        <span>{page}</span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3">
        {stops.flatMap((s, i) => [
          <div key={s.id} className="flex justify-center">
            <Stamp {...s} ink={ink} state={states[i] ?? "empty"} />
          </div>,
          ...(s.side
            ? [
                <div
                  key={s.side.id}
                  className="flex flex-col items-center justify-center gap-1"
                >
                  <Stamp
                    {...s.side}
                    ink={ink}
                    state={states[i] ?? "empty"}
                    size={96}
                  />
                  <span className="font-ui text-[0.65rem] uppercase tracking-[0.14em] text-[#8a7b5f]">
                    Side stop
                  </span>
                </div>,
              ]
            : []),
        ])}
        <div className="flex flex-col items-center justify-center gap-1 text-center font-ui text-[0.7rem] text-[#8a7b5f]">
          <div className="grid size-[5.5rem] place-items-center rounded-full border border-dashed border-[#c2b391]">
            {award}
          </div>
          <span>waits at the end</span>
        </div>
      </div>
    </div>
  );
}

function Section({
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
      <div className="flex flex-wrap items-start gap-6">{children}</div>
    </section>
  );
}

const FRAMES: { frame: Frame; name: string }[] = [
  { frame: "circle", name: "Circle, like the Explorer stamp" },
  { frame: "dashed", name: "Dashed circle, like the bronze seal" },
  { frame: "seal", name: "Circle in a dashed ring, like the gold seal" },
  { frame: "rings", name: "Many-lined circle" },
  { frame: "diamond", name: "Diamond" },
  { frame: "square", name: "Square" },
];

export default function PassportMock() {
  if (process.env.NODE_ENV === "production") notFound();
  const all = [...ARC1, ARC1[4].side!, ...ARC2];
  const inked = (n: number) =>
    Array.from({ length: n }, () => "inked" as State);
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-6 py-10">
      <header className="max-w-prose space-y-2">
        <p className="type-kicker">Mock · Paths</p>
        <h1 className="type-headline-m">A passport for every path</h1>
        <p className="font-reading text-lg text-ink-muted">
          Each path has its own passport, and each step has its own stamp: the
          place, when it happens and a simple line drawing. The frames come from
          the book stamp and the seals. On the Whole Story, side stops get a
          smaller stamp beside their stop, and each arc gets a page with its
          award at the end.
        </p>
      </header>

      <Section
        title="Flip through it"
        note="The passport as a little book. The cover tracks every arc: a dot per stop, a small diamond per side stop, filled when stamped. Click a page or use the arrow keys to turn. This reader has finished Arc 1 with the Job side stop and reached the sea in Arc 2."
      >
        <FlipPassport />
      </Section>

      <Section
        title="Arcs 3 to 7, all stamped"
        note="The new drawings for the places the writers chose, side stops beside their stop. In the book above they wait as outlines until the reader gets there."
      >
        {ARCS.slice(2).map((arc) => (
          <div
            key={arc.n}
            className="mb-4 flex flex-wrap items-center gap-3 rounded-md p-4"
            style={{ background: PAPER }}
          >
            {arc.stops
              .flatMap((st) => [st, ...(st.side ?? [])])
              .map((st) => (
                <Stamp
                  key={st.id}
                  id={st.id}
                  place={st.place}
                  date={st.date}
                  drawing={st.drawing!}
                  frame={FRAME_OF[st.id]}
                  ink={arc.ink}
                  state="inked"
                  size={st.place.length > 8 ? 132 : 120}
                />
              ))}
          </div>
        ))}
      </Section>
      <Section
        title="The frames"
        note="Six frames from the stamp and seal family, all the same place so you can compare. Each step on a path takes one, mixed down the page."
      >
        <div
          className="grid grid-cols-2 gap-6 rounded-md p-5 sm:grid-cols-3"
          style={{ background: PAPER }}
        >
          {FRAMES.map(({ frame, name }) => (
            <figure key={frame} className="flex flex-col items-center gap-2">
              <Stamp
                id={`f-${frame}`}
                place="SINAI"
                date="Three months on"
                drawing="sinai"
                frame={frame}
              />
              <figcaption className="max-w-[10rem] text-center font-ui text-xs text-ink-muted">
                {name}
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section
        title="The Whole Story's passport"
        note="One page per arc, one ink per arc. Arc 1 is done, with the Job side stop; Arc 2 is reached as far as the sea."
      >
        <PassportPage
          heading="Arc 1 · In the Beginning"
          stops={ARC1}
          ink={INK.green}
          states={inked(5)}
          page={1}
        />
        <PassportPage
          heading="Arc 2 · Out of Egypt"
          stops={ARC2}
          ink={INK.blue}
          states={["inked", "inked", "ghost", "empty"]}
          page={2}
        />
      </Section>

      <Section
        title="Another path's passport"
        note="The Exodus has its own passport in its own ink. Horeb, the sea and Sinai reuse the Whole Story's drawings with their own frame and date. Its award sits at the end."
      >
        <PassportPage
          heading="The Exodus"
          stops={EXODUS}
          ink={INK.bronze}
          states={["inked", "inked", "inked", "ghost", "empty"]}
          page={1}
          award="Path award"
        />
      </Section>

      <Section
        title="Steps not reached yet"
        note="Left: a faint stamp, so you can see what's ahead. Right: an empty dashed outline, so each stamp is a surprise."
      >
        <div
          className="flex gap-6 rounded-md p-4"
          style={{ background: PAPER }}
        >
          <Stamp
            id="ghost-sinai"
            place="SINAI"
            date="Three months on"
            drawing="sinai"
            frame="diamond"
            state="ghost"
          />
          <Stamp
            id="empty-sinai"
            place="SINAI"
            date="Three months on"
            drawing="sinai"
            frame="diamond"
            state="empty"
          />
        </div>
      </Section>

      <Section
        title="Inks"
        note="One per arc on the Whole Story (seven arcs, seven inks) and one per path elsewhere."
      >
        <div
          className="flex flex-wrap gap-3 rounded-md p-4"
          style={{ background: PAPER }}
        >
          {Object.entries(INK).map(([name, ink]) => (
            <Stamp
              key={name}
              id={`ink-${name}`}
              place={name.toUpperCase()}
              date="Ink"
              drawing="sea"
              ink={ink}
              size={104}
            />
          ))}
        </div>
      </Section>

      <Section
        title="The drawings on their own"
        note="Arcs 1 and 2; Arcs 3 to 7 are above. Judge these: if they read as clumsy, Gemini gets the job."
      >
        <div
          className="grid grid-cols-2 gap-4 rounded-md p-4 sm:grid-cols-5"
          style={{ background: PAPER }}
        >
          {all.map((s) => (
            <figure key={s.id} className="flex flex-col items-center gap-1">
              <svg
                viewBox="0 0 64 64"
                width={120}
                height={120}
                fill="none"
                stroke={INK.bronze}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ color: INK.bronze }}
                aria-label={s.place}
              >
                {DRAWINGS[s.drawing](PAPER)}
              </svg>
              <figcaption className="font-ui text-xs text-ink-muted">
                {s.place}
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </main>
  );
}
