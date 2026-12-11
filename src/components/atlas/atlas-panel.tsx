"use client";
/**
 * What the Atlas's slide-outs hold. The list (left on wide screens): the
 * journeys and every place (and the ones no one can locate), narrowed to the
 * era. The detail (right): a chosen place, where it is read; a journey, its
 * stops in order to step through; or a moment of an era's own timeline, its
 * recap and places. On phones either one is a sheet over the lower map.
 */
import { HoverFacts } from "@/components/myrtle/hover-facts";
import { ArtSwap } from "@/components/myrtle/art-swap";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Route,
} from "lucide-react";
import { useEffect, useRef } from "react";
import type { AtlasMoment, AtlasPower, AtlasWorldEvent } from "./types";
import { Portrait } from "@/components/myrtle/portrait";
import { OriginalName, SayName } from "@/components/myrtle/say-name";
import type { LocationConfidence } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import {
  CONFIDENCE_LABEL,
  type AtlasJourney,
  type AtlasPlace,
  type AtlasPlaceLite,
} from "./types";
import { ERAS, type EraId } from "@/lib/story";

const RING: Record<LocationConfidence, string> = {
  certain: "border-solid",
  likely: "border-dashed",
  uncertain: "border-dotted",
  unknown: "border-dotted",
};

export function Ring({ confidence }: { confidence: LocationConfidence }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-3 shrink-0 rounded-full border-2 border-ink bg-page",
        RING[confidence],
      )}
    />
  );
}

export function PlaceList({
  places,
  journeys,
  era,
  onChoose,
  onJourney,
}: {
  places: AtlasPlaceLite[];
  journeys: AtlasJourney[];
  era: EraId | null;
  onChoose: (id: string) => void;
  onJourney: (id: string) => void;
}) {
  const trips = journeys.filter((j) => !era || j.era === era);
  const here = era
    ? places.filter((p) => p.eras.includes(era))
    : places;
  const mapped = here.filter((p) => p.at);
  const lost = here.filter((p) => !p.at);
  const label = ERAS.find((e) => e.id === era)?.label;
  // ideas in this part of the story (all of them with no era chosen)
  const count = (p: AtlasPlaceLite) =>
    p.eras.filter((e) => !era || e === era).length;
  return (
    <>
      <h2 className="font-reading text-xl text-ink">
        Places{label && <span className="text-ink-muted"> · {label}</span>}
      </h2>
      <p className="mt-1 type-ui-caption text-ink-muted">
        {label
          ? `${mapped.length} ${mapped.length === 1 ? "place" : "places"} in this part of the story.`
          : `${mapped.length} places from the books so far.`}{" "}
        The ring shows how sure the location is.
      </p>
      <ul
        aria-label="Key"
        className="mt-(--space-2) flex flex-wrap gap-x-3 gap-y-1 type-ui-caption text-ink-muted"
      >
        {(["certain", "likely", "uncertain"] as const).map((c) => (
          <li key={c} className="inline-flex items-center gap-1.5">
            <Ring confidence={c} />
            {c}
          </li>
        ))}
      </ul>
      {trips.length > 0 && (
        <>
          <h3 className="mt-(--space-3) type-ui-overline text-ink-muted">
            Journeys
          </h3>
          <ul className="mt-1 divide-y divide-rule/60">
            {trips.map((j) => (
              <li key={j.id}>
                <button
                  type="button"
                  onClick={() => onJourney(j.id)}
                  className="flex w-full items-center gap-(--space-2) py-1.5 text-left hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <Route aria-hidden className="size-3.5 shrink-0 text-ink" />
                  <span className="font-reading text-[1.0625rem] text-ink">
                    {j.title}
                  </span>
                  <span className="ml-auto type-ui-caption text-ink-muted">
                    {j.stops.length} stops
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <h3 className="mt-(--space-3) type-ui-overline text-ink-muted">
            Places
          </h3>
        </>
      )}
      <ul
        className={cn(
          "divide-y divide-rule/60",
          trips.length ? "mt-1" : "mt-(--space-3)",
        )}
      >
        {mapped.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onChoose(p.id)}
              className="flex w-full items-center gap-(--space-2) py-1.5 text-left hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-focus"
            >
              <Ring confidence={p.at!.confidence} />
              <span className="font-reading text-[1.0625rem] text-ink">
                {p.name}
              </span>
              <span className="sr-only">
                , {CONFIDENCE_LABEL[p.at!.confidence].toLowerCase()}
              </span>
              {count(p) > 0 && (
                <span className="ml-auto type-ui-caption text-ink-muted">
                  {count(p)} {count(p) === 1 ? "idea" : "ideas"}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {lost.length > 0 && (
        <>
          <h3 className="mt-(--space-4) type-ui-overline text-ink-muted">
            Not on the map
          </h3>
          <ul className="mt-1">
            {lost.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onChoose(p.id)}
                  className="py-1 text-left font-reading text-[1.0625rem] text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                >
                  {p.name}
                </button>
                <span className="type-ui-caption text-ink-muted">
                  {" "}
                  · no one knows where it was
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export function JourneyDetail({
  journey: j,
  step,
  playing,
  heading,
  ruled,
  onPower,
  onChoose,
  onStep,
  onPlay,
}: {
  journey: AtlasJourney;
  step: number | null;
  playing: boolean;
  heading: React.RefObject<HTMLHeadingElement | null>;
  /** The powers whose borders hold its stops, outlined on the map. */
  ruled?: { year: number; names: string[] };
  /** Opens a power's card (only for powers that have one). */
  onPower?: PowerLink;
  onChoose: (id: string) => void;
  onStep: (i: number | null) => void;
  onPlay: () => void;
}) {
  const last = j.stops.length - 1;
  const prev = () =>
    onStep(step === null ? null : step === 0 ? null : step - 1);
  const next = () => onStep(step === null ? 0 : Math.min(last, step + 1));
  const items = useRef(new Map<number, HTMLLIElement>());
  useEffect(() => {
    if (step === null) return;
    items.current.get(step)?.scrollIntoView({
      block: "nearest",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [step]);
  const at = step === null ? null : j.stops[step];
  const control =
    "inline-flex h-8 items-center gap-1 rounded-full border border-rule-strong px-2.5 type-ui-caption text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <div
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") next();
        else if (e.key === "ArrowLeft") prev();
        else return;
        e.preventDefault();
      }}
    >
      <p className="flex items-center gap-1.5 type-ui-overline text-ink-muted">
        <Route aria-hidden className="size-3.5" />
        Journey · {j.people.join(" and ")}
      </p>
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-reading text-2xl leading-tight text-ink focus:outline-none"
      >
        {j.title}
      </h2>
      <p className="mt-(--space-2) font-reading text-[1.0625rem] leading-relaxed text-ink">
        {j.summary}
      </p>
      {!!ruled?.names.length && <PowersOfTheDay {...ruled} onPower={onPower} />}
      <div
        role="group"
        aria-label="Step through the journey"
        className="mt-(--space-3) flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={prev}
          disabled={step === null}
          className={control}
          aria-label="Previous stop"
        >
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        <button
          type="button"
          onClick={onPlay}
          className={cn(
            control,
            "border-ink bg-ink px-3 text-page hover:bg-ink/85",
          )}
        >
          {playing ? (
            <Pause aria-hidden className="size-3.5" />
          ) : (
            <Play aria-hidden className="size-3.5" />
          )}
          {playing
            ? "Pause"
            : step === null || step === last
              ? "Play"
              : "Play on"}
        </button>
        <button
          type="button"
          onClick={next}
          disabled={step === last}
          className={control}
          aria-label="Next stop"
        >
          <ChevronRight aria-hidden className="size-4" />
        </button>
        <span className="ml-auto type-ui-caption text-ink-muted tabular-nums">
          {step === null
            ? `${j.stops.length} stops`
            : `Stop ${step + 1} of ${j.stops.length}`}
        </span>
      </div>
      <p className="sr-only" aria-live="polite">
        {at && `Stop ${step! + 1} of ${j.stops.length}: ${at.name}. ${at.note}`}
      </p>
      <ol className="relative mt-(--space-3) space-y-(--space-1)">
        {/* the thread joining the stops */}
        <span
          aria-hidden
          className="absolute top-3 bottom-3 left-[1.0625rem] w-px border-l border-dashed border-ink/50"
        />
        {j.stops.map((st, i) => {
          const here = i === step;
          return (
            <li
              key={i}
              ref={(el) => {
                if (el) items.current.set(i, el);
              }}
              aria-current={here ? "step" : undefined}
              className={cn(
                "relative flex gap-(--space-2) rounded-md px-2 py-1.5",
                here && "bg-surface-sunken",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "z-10 mt-0.5 inline-flex size-[1.125rem] shrink-0 items-center justify-center rounded-full font-ui text-[0.625rem] tabular-nums",
                  step === null || i <= step
                    ? "bg-ink text-page"
                    : "border border-ink bg-surface-raised text-ink",
                )}
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onStep(i)}
                  className={cn(
                    "font-reading text-[1.0625rem] leading-snug text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink",
                    here && "font-semibold",
                  )}
                >
                  <span className="sr-only">Stop {i + 1}: </span>
                  {st.name}
                </button>
                <span className="type-ui-caption text-ink-muted">
                  {" "}
                  · {st.refLabel}
                </span>
                <p
                  className={cn(
                    "type-ui-body",
                    here ? "text-ink" : "text-ink-muted",
                  )}
                >
                  {st.note}
                </p>
                {here && (
                  <button
                    type="button"
                    onClick={() => onChoose(st.place)}
                    className="mt-1 inline-flex items-center gap-1 type-ui-caption text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                  >
                    More about {st.name}
                    <ArrowRight aria-hidden className="size-3.5" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-(--space-4) type-ui-caption text-ink-muted">
        Scripture names the stops; the roads between them are not recorded, so
        the line on the map only joins them in order.
      </p>
    </div>
  );
}

export function PlaceDetail({
  place: p,
  heading,
  back,
  onBack,
  ruled,
  onPower,
}: {
  place: AtlasPlace;
  /** Who held the place in the chosen era's year, by the map's borders. */
  ruled?: { year: number; names: string[] };
  /** Opens a power's card (only for powers that have one). */
  onPower?: PowerLink;
  heading: React.RefObject<HTMLHeadingElement | null>;
  /** Where the back button goes (the journey or moment it was chosen from). */
  back?: string;
  onBack: () => void;
}) {
  return (
    <>
      {back && <Back label={back} onBack={onBack} />}
      <div className={cn("flex items-center gap-3", back && "mt-(--space-2)")}>
        <Portrait
          id={p.portrait ?? ""}
          alt={p.portrait ? "" : p.name}
          size={64}
          variant="bust"
        />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 type-ui-overline text-ink-muted">
            {p.at ? (
              <>
                <Ring confidence={p.at.confidence} />
                {CONFIDENCE_LABEL[p.at.confidence]}
              </>
            ) : (
              CONFIDENCE_LABEL.unknown
            )}
          </p>
          <h2
            ref={heading}
            tabIndex={-1}
            className="font-reading text-2xl leading-tight text-ink focus:outline-none"
          >
            {p.name}
          </h2>
          {p.say && <SayName name={p.name} say={p.say} />}
        </div>
      </div>
      <p className="mt-(--space-3) font-reading text-[1.0625rem] leading-relaxed text-ink">
        {p.summary}
      </p>
      <HoverFacts facts={p.facts} className="mt-(--space-3) type-ui-body" />
      {p.original && <OriginalName original={p.original} className="mt-2" />}
      {ruled && <RuledBy {...ruled} onPower={onPower} />}
      {p.appears.length > 0 && (
        <>
          <h3 className="mt-(--space-4) type-ui-overline text-ink-muted">
            Read about it in
          </h3>
          <ul className="mt-1 space-y-1">
            {p.appears.map((a) => (
              <li key={a.href} className="type-ui-body">
                <Link
                  href={a.href}
                  className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                >
                  {a.title}
                </Link>
                <span className="type-ui-caption text-ink-muted">
                  {" "}
                  · {a.book}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <Link
        href={p.sheet.href}
        className="mt-(--space-4) inline-flex items-center gap-1 type-ui-caption text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
      >
        {p.sheet.full ? "Read the full sheet" : "In the glossary"}
        <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </>
  );
}

/** Who ruled the chosen place in the era's year, from the drawn borders. */
function RuledBy({
  year,
  names,
  onPower,
}: {
  year: number;
  names: string[];
  onPower?: PowerLink;
}) {
  const when = year < 0 ? `about ${-year} BC` : `about AD ${year}`;
  return (
    <>
      <h3 className="mt-(--space-4) type-ui-overline text-ink-muted">
        Who ruled here, {when}
      </h3>
      <p className="mt-1 type-ui-body text-ink">
        {names.length ? (
          <PowerNames names={names} onPower={onPower} />
        ) : (
          "No kingdom or empire on the map's borders reaches this spot."
        )}
      </p>
      <p className="mt-1 type-ui-caption text-ink-muted">
        By the map&rsquo;s borders, which are approximate: from Cliopatria
        (Seshat), drawn simpler.
      </p>
    </>
  );
}

/** Which powers have a card, and how to open one. */
export type PowerLink = {
  has: (name: string) => boolean;
  open: (name: string) => void;
};

/** Powers by name: a button to its card where a power has one, else plain. */
function PowerNames({
  names,
  onPower,
}: {
  names: string[];
  onPower?: PowerLink;
}) {
  return names.map((n, i) => (
    <span key={n}>
      {i > 0 && ", "}
      {onPower?.has(n) ? (
        <button
          type="button"
          onClick={() => onPower.open(n)}
          className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-focus"
        >
          {n}
        </button>
      ) : (
        n
      )}
    </span>
  ));
}

/** A power's card: when it lasted, its ruler, places, events, fall, a story. */
export function PowerDetail({
  power: p,
  heading,
  back,
  onBack,
}: {
  power: AtlasPower;
  heading: React.RefObject<HTMLHeadingElement | null>;
  /** Where the back button goes (the event or place it was opened from). */
  back?: string;
  onBack: () => void;
}) {
  const part = (title: string, text?: string) =>
    text && (
      <>
        <h3 className="mt-(--space-4) type-ui-overline text-ink-muted">
          {title}
        </h3>
        <p className="mt-1 type-ui-body text-ink">{text}</p>
      </>
    );
  return (
    <>
      {back && <Back label={back} onBack={onBack} />}
      <p
        className={cn(
          "type-ui-overline text-ink-muted",
          back && "mt-(--space-2)",
        )}
      >
        A power on the map
      </p>
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-reading text-2xl leading-tight text-ink focus:outline-none"
      >
        {p.name}
      </h2>
      {p.when && (
        <p className="mt-1 type-ui-caption text-ink-muted">{p.when}</p>
      )}
      <p className="mt-(--space-2) font-reading text-[1.0625rem] leading-relaxed text-ink">
        {p.lasted}
      </p>
      <HoverFacts facts={p.facts} className="mt-(--space-3) type-ui-body" />
      {p.sheet && (
        <Link
          href={p.sheet}
          className="mt-(--space-3) inline-flex items-center gap-1 type-ui-caption text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          Read the full sheet
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
      {part("Best-known ruler", p.ruler)}
      {part("Key places", p.places)}
      {p.events.length > 0 && (
        <>
          <h3 className="mt-(--space-4) type-ui-overline text-ink-muted">
            {p.events.length > 1 ? "Key events" : "Key event"}
          </h3>
          <ul className="mt-1 space-y-1.5">
            {p.events.map((t) => (
              <li key={t} className="type-ui-body text-ink">
                {t}
              </li>
            ))}
          </ul>
        </>
      )}
      {part("How it ended", p.fall)}
      {p.story && (
        <div className="mt-(--space-4) rounded-md border border-rule bg-surface-sunken/60 p-3">
          <h3 className="type-ui-overline text-ink-muted">A story</h3>
          <p className="mt-1 font-reading text-[1.0625rem] leading-relaxed text-ink">
            {p.story}
          </p>
        </div>
      )}
      {p.sources.length > 0 && (
        <>
          <h3 className="mt-(--space-4) type-ui-overline text-ink-muted">
            Sources
          </h3>
          <ul className="mt-1 space-y-1">
            {p.sources.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  rel="noopener noreferrer"
                  target="_blank"
                  className="type-ui-caption text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-(--space-3) type-ui-caption text-ink-muted">
        Its outline on the map is approximate: from Cliopatria (Seshat), drawn
        simpler.
      </p>
    </>
  );
}

/** The powers a story's places lay in, as the map outlines them. */
function PowersOfTheDay({
  year,
  names,
  onPower,
}: {
  year: number;
  names: string[];
  onPower?: PowerLink;
}) {
  const when = year < 0 ? `about ${-year} BC` : `about AD ${year}`;
  return (
    <p className="mt-(--space-3) type-ui-caption text-ink">
      <span className="text-ink-muted">Outlined on the map, {when}: </span>
      <PowerNames names={names} onPower={onPower} />{" "}
      <span className="text-ink-muted">
        (borders approximate, from Cliopatria)
      </span>
    </p>
  );
}

function Back({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="-ml-1 inline-flex items-center gap-1 rounded-sm px-1 type-ui-caption text-ink-muted hover:text-ink"
    >
      <ArrowLeft aria-hidden className="size-3.5" />
      {label}
    </button>
  );
}

/** A moment of an era's timeline: its recap, its places, and where to read it. */
export function MomentDetail({
  moment: m,
  places,
  heading,
  ruled,
  onPower,
  onChoose,
}: {
  moment: AtlasMoment;
  places: AtlasPlaceLite[];
  heading: React.RefObject<HTMLHeadingElement | null>;
  /** The powers whose borders hold its places, outlined on the map. */
  ruled?: { year: number; names: string[] };
  /** Opens a power's card (only for powers that have one). */
  onPower?: PowerLink;
  onChoose: (id: string) => void;
}) {
  const era = ERAS.find((e) => e.id === m.era)?.label;
  const here = m.places.flatMap((id) => places.find((p) => p.id === id) ?? []);
  return (
    <>
      <p className="type-ui-overline text-ink-muted">{era} · The Whole Story</p>
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-reading text-2xl leading-tight text-ink focus:outline-none"
      >
        {m.title}
      </h2>
      <p className="mt-(--space-2) font-reading text-[1.0625rem] leading-relaxed text-ink">
        {m.recap}
      </p>
      {here.length > 0 ? (
        <>
          <h3 className="mt-(--space-4) type-ui-overline text-ink-muted">
            Where it happened
          </h3>
          <ul className="mt-1 divide-y divide-rule/60">
            {here.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onChoose(p.id)}
                  className="flex w-full items-center gap-(--space-2) py-1.5 text-left hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-focus"
                >
                  {p.at && <Ring confidence={p.at.confidence} />}
                  <span className="font-reading text-[1.0625rem] text-ink">
                    {p.name}
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="ml-auto size-3.5 text-ink-muted"
                  />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-(--space-3) type-ui-caption text-ink-muted">
          No one can put this one on a map.
        </p>
      )}
      {!!ruled?.names.length && <PowersOfTheDay {...ruled} onPower={onPower} />}
      <Link
        href={m.href}
        className="mt-(--space-4) inline-flex items-center gap-1 type-ui-caption text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
      >
        Read it in The Whole Story
        <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </>
  );
}

/** A world event: what was happening elsewhere, outside the Bible's story. */
export function EventDetail({
  event: e,
  heading,
  onPower,
}: {
  event: AtlasWorldEvent;
  heading: React.RefObject<HTMLHeadingElement | null>;
  /** Opens a power's card (only for powers that have one). */
  onPower?: PowerLink;
}) {
  return (
    <>
      {e.image && (
        // the hover card's picture, larger, at the top of the card
        <figure className="mb-(--space-3)">
          <ArtSwap img={e.image}>
            {(pic, paired) => (
              // eslint-disable-next-line @next/next/no-img-element -- a small local webp, already sized
              <img
                src={pic.src}
                alt={pic.alt}
                loading={paired ? "lazy" : undefined}
                className="aspect-[3/2] w-full rounded-lg border border-rule bg-surface-sunken object-cover"
                style={
                  pic.focus && {
                    objectPosition: `${pic.focus[0] * 100}% ${pic.focus[1] * 100}%`,
                  }
                }
              />
            )}
          </ArtSwap>
          <figcaption className="mt-1 type-ui-caption text-ink-muted">
            <ArtSwap img={e.image}>
              {(pic) => (
                <>
                  {pic.title}.{" "}
                  <a
                    href={pic.sourceUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                    className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                  >
                    {pic.credit}
                  </a>
                </>
              )}
            </ArtSwap>
          </figcaption>
        </figure>
      )}
      <p className="type-ui-overline text-ink-muted">Elsewhere in the world</p>
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-reading text-2xl leading-tight text-ink focus:outline-none"
      >
        {e.title}
      </h2>
      <p className="mt-1 type-ui-caption text-ink-muted">
        {e.when} · {e.place}, {e.region}
        {e.approximate && " (the pin is approximate)"}
      </p>
      <p className="mt-(--space-2) font-reading text-[1.0625rem] leading-relaxed text-ink">
        {e.text}
      </p>
      {e.detail && (
        <p className="mt-(--space-2) font-reading text-[1.0625rem] leading-relaxed text-ink-muted">
          {e.detail}
        </p>
      )}
      {e.realms.length > 0 && (
        <>
          <h3 className="mt-(--space-4) type-ui-overline text-ink-muted">
            {e.realms.length > 1 ? "The powers" : "The power"}, outlined on the
            map
          </h3>
          <p className="mt-1 type-ui-body text-ink">
            <PowerNames names={e.realms} onPower={onPower} />
          </p>
        </>
      )}
      {e.sources.length > 0 && (
        <>
          <h3 className="mt-(--space-4) type-ui-overline text-ink-muted">
            Sources
          </h3>
          <ul className="mt-1 space-y-1">
            {e.sources.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  rel="noopener noreferrer"
                  target="_blank"
                  className="type-ui-caption text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
