"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Flame, Footprints } from "lucide-react";
import { Flower } from "@/components/myrtle/brand";
import { BookAward, WaxSeal } from "@/components/myrtle/book-stamp";
import { CardBack } from "@/components/myrtle/card-back";
import { FixedFace } from "@/components/progress/card-face";
import type { CardFaceDisplay } from "@/lib/card-faces";
import type { CardBackView } from "@/lib/content/card-back";
import { cn } from "@/lib/cn";

export type MockBook = {
  id: string;
  name: string;
  total: number;
  read: number;
  src: string;
  focus: [number, number];
  back: CardBackView;
};

const W = 112;

/** The site's gilt rule broken by the myrtle flower, at card scale. */
function FlowerRule({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center justify-center gap-1", className)}>
      <span className="h-px w-4 bg-gilt" />
      <svg viewBox="-26 -26 52 52" className="size-2.5" aria-hidden>
        <Flower />
      </svg>
      <span className="h-px w-4 bg-gilt" />
    </span>
  );
}

/** A card's frame: the key-idea card's edge, with a gilt hairline inside. */
function Frame({
  children,
  muted,
  className,
}: {
  children: ReactNode;
  muted?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative block aspect-[5/7] overflow-hidden rounded-lg border border-rule bg-surface-raised",
        muted && "opacity-55 grayscale",
        className,
      )}
      style={{ width: W }}
    >
      {children}
      <span className="pointer-events-none absolute inset-1 rounded-md border border-gilt/45" />
    </span>
  );
}

/** Proposed: a book as a card, its scene above, its name and count below. */
function ChapterCard({ b }: { b: MockBook }) {
  const done = b.read === b.total;
  return (
    <Frame muted={b.read === 0}>
      <span className="absolute inset-x-1 top-1 bottom-[38%] overflow-hidden rounded-t-md">
        <Image
          src={b.src}
          alt=""
          fill
          sizes="112px"
          className="object-cover"
          style={{
            objectPosition: `${b.focus[0] * 100}% ${b.focus[1] * 100}%`,
          }}
        />
      </span>
      <span className="absolute inset-x-1 bottom-1 flex h-[38%] flex-col items-center justify-center gap-1 rounded-b-md border-t border-gilt/45 text-center">
        <FlowerRule />
        <span className="font-reading text-[0.8rem] leading-none tracking-[0.08em] text-ink uppercase">
          {b.name}
        </span>
        <span className="font-ui text-[0.625rem] leading-none text-ink-muted tabular-nums">
          {done ? "Read" : `${b.read} of ${b.total}`}
        </span>
      </span>
    </Frame>
  );
}

type MockAward = {
  id: string;
  title: string;
  kind: "book" | "seal" | "habit" | "path";
  book?: string;
  got: boolean;
};

/** Proposed: an award as a card, its stamp or seal on cream, its name below. */
function AwardCard({ a }: { a: MockAward }) {
  const Icon = a.kind === "habit" ? Flame : Footprints;
  return (
    <Frame muted={!a.got}>
      <span className="absolute inset-x-2 top-3 bottom-[34%] grid place-items-center">
        {a.kind === "book" || a.kind === "seal" ? (
          <BookAward
            book={a.book ?? "genesis"}
            earned={a.got}
            tier={a.kind === "seal" ? "gold" : null}
            tested={a.kind === "seal"}
            size={70}
          />
        ) : (
          // the habit and path awards in the stamp's family: two rings, gilt
          <span className="grid size-[70px] place-items-center rounded-full border-2 border-gilt p-1">
            <span className="grid size-full place-items-center rounded-full border border-dashed border-gilt/70 text-gilt">
              <Icon className="size-6" strokeWidth={1.5} aria-hidden />
            </span>
          </span>
        )}
      </span>
      <span className="absolute inset-x-2 bottom-2 flex h-[34%] flex-col items-center justify-start gap-1 text-center">
        <FlowerRule />
        <span className="line-clamp-2 font-reading text-[0.8rem] leading-tight text-balance text-ink">
          {a.title}
        </span>
      </span>
    </Frame>
  );
}

/** Today's chapter card, for comparison (journey-view bookFan). */
function ChapterNow({ b }: { b: MockBook }) {
  return (
    <span className="relative block aspect-[4/5] w-28 overflow-hidden rounded-lg border border-rule bg-surface-raised">
      <Image
        src={b.src}
        alt=""
        fill
        sizes="112px"
        className={cn("object-cover", b.read === 0 && "opacity-45 grayscale")}
      />
      <span className="absolute inset-x-2 bottom-2.5 rounded-sm border border-rule-strong bg-surface-raised/92 px-1 pt-1.5 pb-1.5 text-center shadow-[0_0.25rem_0.75rem_rgb(0_0_0/0.25)] outline outline-offset-2 outline-surface-raised/80">
        <FlowerRule />
        <span className="mt-0.5 block truncate font-reading text-sm leading-tight text-ink">
          {b.name}
        </span>
      </span>
    </span>
  );
}

/** Today's award tile, for comparison (journey-view awardFan). */
function AwardNow({ a }: { a: MockAward }) {
  const Icon = a.kind === "habit" ? Flame : Footprints;
  return (
    <span className="relative block aspect-[4/5] w-28 overflow-hidden rounded-lg border border-rule bg-surface-raised">
      <span
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center gap-2 px-2 text-center",
          !a.got && "opacity-55",
        )}
      >
        <span className="grid size-11 place-items-center rounded-full border-2 border-gilt text-gilt">
          <Icon className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <span className="line-clamp-3 font-reading text-sm leading-tight">
          {a.title}
        </span>
      </span>
    </span>
  );
}

/** Three cards fanned as on My Journey, the first in the middle on top. */
function Fan({
  items,
  value,
  label,
}: {
  items: ReactNode[];
  value: number;
  label: string;
}) {
  const order = [1, 0, 2].filter((i) => i < items.length);
  const mid = (order.length - 1) / 2;
  return (
    <div className="flex flex-col items-center text-center">
      <span className="relative block h-44 w-full overflow-hidden">
        <span className="absolute inset-x-0 top-2 flex justify-center">
          {order.map((i, k) => {
            const d = k - mid;
            return (
              <span
                key={i}
                className="absolute top-0 rounded-lg shadow-raised"
                style={{
                  transform: `translateX(${d * 34}px) translateY(${Math.abs(d) * 8}px) rotate(${d * 9}deg)`,
                  zIndex: 10 - i,
                }}
              >
                {items[i]}
              </span>
            );
          })}
        </span>
        <span className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-surface-raised to-transparent" />
      </span>
      <span className="relative -mt-5 block font-reading text-5xl leading-none tabular-nums">
        {value}
      </span>
      <span className="mt-1.5 block font-ui text-sm text-ink-muted">
        {label}
      </span>
    </div>
  );
}

const STACK = 150;
type Finish = "now" | "gilt" | "seal";

/** A finished deck lying closed, three ways. */
function FinishedStack({ b, finish }: { b: MockBook; finish: Finish }) {
  const total = 17;
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span className="relative block" style={{ width: STACK }}>
        {[2, 1].map((n) => (
          <span
            key={n}
            aria-hidden
            className={cn(
              "absolute inset-0 rounded-md border bg-surface-raised shadow-raised",
              finish === "gilt" ? "border-gilt" : "border-rule",
            )}
            style={{
              transform: `translate(${n * 5}px, ${n * -4}px) rotate(${n * 3}deg)`,
            }}
          />
        ))}
        <span
          className={cn(
            "relative block rounded-md bg-surface-raised",
            finish === "gilt" &&
              "ring-2 ring-gilt ring-offset-2 ring-offset-surface-raised",
          )}
        >
          <CardBack back={b.back} width={STACK} />
          {finish === "now" ? (
            <span className="absolute top-2 right-2 rounded-full bg-ink/85 px-2 py-0.5 font-ui text-xs font-semibold text-on-ink tabular-nums shadow-raised">
              {total}/{total}
            </span>
          ) : finish === "gilt" ? (
            <span className="absolute -top-3 -right-3 grid size-9 place-items-center rounded-full border-2 border-surface-raised bg-gilt shadow-raised">
              <svg viewBox="-26 -26 52 52" className="size-5" aria-hidden>
                <Flower />
              </svg>
            </span>
          ) : (
            <span className="absolute -right-5 -bottom-5 drop-shadow-md">
              <WaxSeal book={b.id} label="Complete" size={64} />
            </span>
          )}
        </span>
      </span>
      {finish === "now" ? (
        <span
          className="block h-1.5 overflow-hidden rounded-full bg-rule"
          style={{ width: STACK }}
        >
          <span className="block h-full w-full rounded-full bg-gilt" />
        </span>
      ) : (
        <span className="mt-1 font-ui text-[0.6875rem] font-semibold tracking-[0.12em] text-gilt uppercase">
          Complete · {total} cards
        </span>
      )}
      <span className="font-reading text-lg leading-tight">{b.name}</span>
    </div>
  );
}

function Panel({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-rule bg-surface-raised p-6">
      <h2 className="font-reading text-2xl">{title}</h2>
      <p className="mt-1 max-w-2xl font-ui text-sm text-ink-muted">{note}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function GlanceMock({
  books,
  faces,
}: {
  books: MockBook[];
  faces: CardFaceDisplay[];
}) {
  const awards: MockAward[] = [
    {
      id: "seven",
      title: "Seven days on the road",
      kind: "habit",
      got: true,
    },
    { id: "gen", title: "Genesis", kind: "book", book: "genesis", got: true },
    {
      id: "ex",
      title: "Exodus, every answer right",
      kind: "seal",
      book: "exodus",
      got: false,
    },
  ];
  const cards = faces.map((f) => (
    <span key={f.idea} inert className="block [&_.animate-bounce]:hidden">
      <FixedFace
        face={f}
        width={W}
        scene={false}
        className="rounded-lg border-0 shadow-none"
      />
    </span>
  ));
  return (
    <div className="space-y-10 py-10">
      <header className="max-w-3xl space-y-2">
        <p className="font-ui text-xs tracking-wide text-ink-muted uppercase">
          Mock · dev only
        </p>
        <h1 className="font-reading text-4xl">
          At a glance, and a finished deck
        </h1>
        <p className="font-ui text-sm text-ink-muted">
          The chapter and award fans on My Journey sit next to the key-idea
          cards and look rougher. Below: today, then the same fans redrawn as
          cards, with the card&apos;s size, gilt hairline and flower rule. Then
          three ways to show a deck with every card collected.
        </p>
      </header>

      <Panel
        title="Today"
        note="The key-idea cards (5:7, framed) beside the chapter tiles (4:5, a thick plate) and the award tiles (a lone icon)."
      >
        <div className="grid grid-cols-3 gap-4">
          <Fan items={cards} value={3} label="Cards collected" />
          <Fan
            items={books.map((b) => (
              <ChapterNow key={b.id} b={b} />
            ))}
            value={62}
            label="Chapters read"
          />
          <Fan
            items={awards.map((a) => (
              <AwardNow key={a.id} a={a} />
            ))}
            value={2}
            label="Awards earned"
          />
        </div>
      </Panel>

      <Panel
        title="Proposed: three decks of the same make"
        note="Every fan is a card of the same size and edge. A book is its scene over a cream foot: the flower rule, the name in small caps, how far you are. An award is its real stamp or seal on cream (the habit and path awards get a two-ring stamp in the same family), its name below. Unread books and unearned awards stay grey."
      >
        <div className="grid grid-cols-3 gap-4">
          <Fan items={cards} value={3} label="Cards collected" />
          <Fan
            items={books.map((b) => (
              <ChapterCard key={b.id} b={b} />
            ))}
            value={62}
            label="Chapters read"
          />
          <Fan
            items={awards.map((a) => (
              <AwardCard key={a.id} a={a} />
            ))}
            value={2}
            label="Awards earned"
          />
        </div>
      </Panel>

      <Panel
        title="A finished deck"
        note="Today a finished deck only reads 17/17 with a full bar. Two ways to make finishing feel like something: a gilt edge with the flower in the corner, or the book's red wax seal pressed on the corner. Both swap the bar for a small-caps line."
      >
        <ul className="flex flex-wrap items-start justify-around gap-10">
          {(
            [
              ["now", "Today"],
              ["gilt", "A: gilt edge and flower"],
              ["seal", "B: wax seal on the corner"],
            ] as const
          ).map(([f, label]) => (
            <li key={f} className="flex flex-col items-center gap-4">
              <span className="font-ui text-xs tracking-wide text-ink-muted uppercase">
                {label}
              </span>
              <FinishedStack b={books[0]} finish={f} />
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
