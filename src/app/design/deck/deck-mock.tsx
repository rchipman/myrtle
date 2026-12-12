"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CardBack } from "@/components/myrtle/card-back";
import type { CardBackView } from "@/lib/content/card-back";
import { FixedFace, type DeckFace } from "@/components/progress/card-face";

type Motion = "flip" | "lift" | "tip" | "snap";

/** Rob, 2026-12-11: "lift and flip" is the motion for the real build. */
const MOTIONS: Record<
  Motion,
  { label: string; ms: number; ease: string; axis: "Y" | "X"; lift: boolean }
> = {
  flip: {
    label: "Flip",
    ms: 560,
    ease: "cubic-bezier(.2,.7,.2,1)",
    axis: "Y",
    lift: false,
  },
  lift: {
    label: "Lift and flip (chosen)",
    ms: 760,
    ease: "cubic-bezier(.3,.6,.2,1)",
    axis: "Y",
    lift: true,
  },
  tip: {
    label: "Tip over (top to bottom)",
    ms: 620,
    ease: "cubic-bezier(.2,.7,.2,1)",
    axis: "X",
    lift: true,
  },
  snap: {
    label: "Quick snap",
    ms: 280,
    ease: "ease-out",
    axis: "Y",
    lift: false,
  },
};

const SIZES = [
  ["Small (home path card)", 180],
  ["Medium (deck grid)", 240],
  ["Large (one card)", 300],
] as const;

/** Cards measured at a time, and misfits shown at a time. */
const BATCH = 60;
const SHOW_BAD = 24;
const NONE = new Map<string, boolean>();

const CSS = `
@keyframes deck-lift-a { 0%,100% { transform: none } 45% { transform: translateY(-7%) scale(1.06) } }
@keyframes deck-lift-b { 0%,100% { transform: none } 45% { transform: translateY(-7%) scale(1.06) } }
@keyframes deck-deal {
  from { transform: translate(-60px, -140px) rotate(-10deg); opacity: 0 }
  to { transform: none; opacity: 1 }
}
@media (prefers-reduced-motion: reduce) {
  .deck-anim, .deck-anim * { transition-duration: 1ms !important; animation: none !important }
}
`;

function FlipCard({
  face,
  back,
  width,
  up,
  motion,
  verse,
  onToggle,
  dealDelay,
}: {
  face: DeckFace;
  back: CardBackView;
  width: number;
  up: boolean;
  motion: Motion;
  verse: boolean;
  onToggle: () => void;
  dealDelay?: number;
}) {
  const m = MOTIONS[motion];
  const [turns, setTurns] = useState(0);
  const turn = () => {
    setTurns((t) => t + 1);
    onToggle();
  };
  return (
    <div
      className="deck-anim"
      style={
        dealDelay !== undefined
          ? {
              animation: `deck-deal 480ms ${dealDelay}ms both cubic-bezier(.2,.7,.2,1)`,
            }
          : undefined
      }
    >
      {/* Not a <button>: the face holds its own buttons (listen, BSB/KJV). */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={up}
        aria-label={`${face.title}: turn ${up ? "face down" : "face up"}`}
        onClick={turn}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          turn();
        }}
        className="block cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        style={{
          width,
          perspective: width * 5,
          animation:
            m.lift && turns
              ? `deck-lift-${turns % 2 ? "a" : "b"} ${m.ms}ms ${m.ease}`
              : undefined,
        }}
      >
        <div
          className="relative grid text-left"
          style={{
            transformStyle: "preserve-3d",
            transform: up ? `rotate${m.axis}(180deg)` : "none",
            transition: `transform ${m.ms}ms ${m.ease}`,
          }}
        >
          <div
            inert={up}
            style={{ gridArea: "1/1", backfaceVisibility: "hidden" }}
          >
            <CardBack back={back} width={width} />
          </div>
          <div
            inert={!up}
            style={{
              gridArea: "1/1",
              backfaceVisibility: "hidden",
              transform: `rotate${m.axis}(180deg)`,
            }}
          >
            <FixedFace face={face} width={width} verse={verse} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Pick<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [string, T])[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 font-ui text-xs font-semibold tracking-wide text-ink-muted uppercase">
        {label}
      </span>
      {options.map(([l, v]) => (
        <button
          key={String(v)}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded-pill border px-3 py-1 font-ui text-sm ${
            value === v
              ? "border-ink bg-ink text-on-ink"
              : "border-rule-strong hover:border-ink"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function DeckMock({
  faces,
  books,
  backs,
}: {
  faces: DeckFace[];
  books: { id: string; title: string }[];
  backs: Record<string, CardBackView>;
}) {
  const [book, setBook] = useState(books[0]?.id ?? "genesis");
  const [width, setWidth] = useState<number>(240);
  const [motion, setMotion] = useState<Motion>("lift");
  const [verse, setVerse] = useState(true);
  const [up, setUp] = useState<Set<string>>(new Set());
  const [deal, setDeal] = useState(0);
  const [drawn, setDrawn] = useState(-1);
  const [drawnUp, setDrawnUp] = useState(false);

  const deck = useMemo(
    () => faces.filter((f) => f.book === book),
    [faces, book],
  );
  const back = backs[book];
  const key = (f: DeckFace) => `${f.book}/${f.idea}`;

  const choose = (id: string) => {
    setBook(id);
    setUp(new Set());
    setDrawn(-1);
    setDeal((d) => d + 1);
  };

  const draw = () => {
    setDrawnUp(false);
    setDrawn((d) => (d + 1) % deck.length);
  };
  useEffect(() => {
    if (drawn < 0) return;
    const t = setTimeout(() => setDrawnUp(true), 520);
    return () => clearTimeout(t);
  }, [drawn]);

  // ---- fit check: every card in the Bible at this size
  const [checking, setChecking] = useState(false);
  // results belong to one size and face setting; changing either starts over
  const tag = `${width}-${verse}`;
  const [fit, setFit] = useState({ tag, map: new Map<string, boolean>() });
  const misfits = fit.tag === tag ? fit.map : NONE;
  const report = useCallback(
    (id: string, ok: boolean) =>
      setFit((f) => {
        const m = f.tag === tag ? f.map : NONE;
        return m.get(id) === ok ? f : { tag, map: new Map(m).set(id, ok) };
      }),
    [tag],
  );
  const bad = faces.filter((f) => misfits.get(key(f)) === false);
  const measured = misfits.size;
  // measure a batch at a time, so the page never holds all the cards at once
  const batchStart = Math.floor(measured / BATCH) * BATCH;
  const [shownBad, setShownBad] = useState(SHOW_BAD);

  if (!back) return null;
  const pile = Math.max(0, deck.length - (drawn + 1));

  return (
    <div className="space-y-(--space-6) py-10">
      <style>{CSS}</style>
      <header className="max-w-3xl space-y-2">
        <p className="font-ui text-xs tracking-wide text-ink-muted uppercase">
          Design mock · dev only
        </p>
        <h1 className="font-reading text-4xl font-medium">
          The deck and its cards
        </h1>
        <p className="text-ink-muted">
          Each book&apos;s key ideas as a deck of cards, one size front and
          back. Draw from the pile, or tap any card to turn it. Pick a motion
          and a size to compare; the fit check below measures every card in the
          Bible at the size picked. A red edge means the words run past the
          card.
        </p>
      </header>

      <section className="space-y-3 rounded-lg border border-rule bg-surface-raised p-4">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="deck-book"
            className="mr-1 font-ui text-xs font-semibold tracking-wide text-ink-muted uppercase"
          >
            Book
          </label>
          <select
            id="deck-book"
            value={book}
            onChange={(e) => choose(e.target.value)}
            className="rounded-md border border-rule-strong bg-surface px-2 py-1 font-ui text-sm"
          >
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
          <span className="font-ui text-sm text-ink-muted">
            {deck.length} cards
          </span>
        </div>
        <Pick
          label="Motion"
          value={motion}
          options={Object.entries(MOTIONS).map(([k, v]) => [
            v.label,
            k as Motion,
          ])}
          onChange={setMotion}
        />
        <Pick label="Size" value={width} options={SIZES} onChange={setWidth} />
        <Pick
          label="Face"
          value={verse ? "verse" : "short"}
          options={[
            ["Summary and verse", "verse"],
            ["Summary only", "short"],
          ]}
          onChange={(v) => setVerse(v === "verse")}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
          Draw from the deck
        </h2>
        <div className="flex flex-wrap items-start gap-(--space-6)">
          <div className="space-y-2">
            <button
              type="button"
              onClick={draw}
              aria-label={`Draw the next card (${pile} left)`}
              className="relative block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
              style={{ width: width + 8, height: (width * 7) / 5 + 8 }}
            >
              {[2, 1, 0].map((i) =>
                pile > i ? (
                  <span
                    key={i}
                    className="absolute"
                    style={{ left: i * 3, top: i * 3 }}
                  >
                    <CardBack back={back} width={width} />
                  </span>
                ) : null,
              )}
            </button>
            <p className="font-ui text-xs text-ink-muted">
              {pile} left · tap the pile to draw
            </p>
          </div>
          {drawn >= 0 && deck[drawn] && (
            <FlipCard
              key={drawn}
              face={deck[drawn]}
              back={back}
              width={width}
              up={drawnUp}
              motion={motion}
              verse={verse}
              onToggle={() => setDrawnUp((u) => !u)}
              dealDelay={0}
            />
          )}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-2 text-sm font-semibold tracking-wide text-ink-muted uppercase">
            The whole deck
          </h2>
          <button
            type="button"
            onClick={() => setDeal((d) => d + 1)}
            className="rounded-pill border border-rule-strong px-3 py-1 font-ui text-sm hover:border-ink"
          >
            Deal again
          </button>
          <button
            type="button"
            onClick={() => setUp(new Set(deck.map(key)))}
            className="rounded-pill border border-rule-strong px-3 py-1 font-ui text-sm hover:border-ink"
          >
            All face up
          </button>
          <button
            type="button"
            onClick={() => setUp(new Set())}
            className="rounded-pill border border-rule-strong px-3 py-1 font-ui text-sm hover:border-ink"
          >
            All face down
          </button>
        </div>
        <div key={deal} className="flex flex-wrap gap-4">
          {deck.map((f, i) => (
            <FlipCard
              key={key(f)}
              face={f}
              back={back}
              width={width}
              up={up.has(key(f))}
              motion={motion}
              verse={verse}
              dealDelay={i * 55}
              onToggle={() =>
                setUp((s) => {
                  const n = new Set(s);
                  if (n.has(key(f))) n.delete(key(f));
                  else n.add(key(f));
                  return n;
                })
              }
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
            Fit check: all {faces.length} cards
          </h2>
          <button
            type="button"
            onClick={() => {
              setFit({ tag, map: new Map() });
              setShownBad(SHOW_BAD);
              setChecking(true);
            }}
            className="rounded-pill border border-rule-strong px-3 py-1 font-ui text-sm hover:border-ink"
          >
            {checking ? "Check again" : "Run the check"}
          </button>
          {checking && (
            <span className="font-ui text-sm">
              {measured < faces.length
                ? `Measuring ${measured} of ${faces.length}…`
                : bad.length
                  ? `${bad.length} of ${faces.length} have to scroll at ${width}px${verse ? " with the verse" : ""}`
                  : `All ${faces.length} fit without scrolling at ${width}px`}
            </span>
          )}
        </div>
        {checking && bad.length > 0 && (
          <ul className="flex flex-wrap gap-4">
            {bad.slice(0, shownBad).map((f) => (
              <li key={key(f)} className="space-y-1">
                <FixedFace face={f} width={width} verse={verse} showOverflow />
                <p className="font-ui text-xs text-ink-muted">
                  {f.bookTitle}: {f.summary.length} + {f.verse.text.length}{" "}
                  letters
                </p>
              </li>
            ))}
          </ul>
        )}
        {checking && bad.length > shownBad && (
          <button
            type="button"
            onClick={() => setShownBad((n) => n + SHOW_BAD)}
            className="rounded-pill border border-rule-strong px-3 py-1 font-ui text-sm hover:border-ink"
          >
            Show more ({bad.length - shownBad} left)
          </button>
        )}
        {checking && measured < faces.length && (
          <div
            aria-hidden
            className="pointer-events-none fixed top-0 -left-[9999px] flex flex-wrap"
            key={`${width}-${verse}`}
          >
            {faces.slice(batchStart, batchStart + BATCH).map((f) => (
              <FixedFace
                key={key(f)}
                face={{ ...f, image: f.image }}
                width={width}
                verse={verse}
                showOverflow={false}
                onFit={(ok) => report(key(f), ok)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
