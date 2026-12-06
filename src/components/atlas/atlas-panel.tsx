"use client";
/**
 * The Atlas side panel: right of the map on wide screens, a sheet over its
 * lower part on phones. With nothing chosen it lists the journeys and every
 * place (and the ones no one can locate), narrowed to the era; with a journey
 * chosen, its stops in order; with a place chosen, that place, where it is
 * read, and a way back.
 */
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
import { Portrait } from "@/components/myrtle/portrait";
import { OriginalName, SayName } from "@/components/myrtle/say-name";
import type { LocationConfidence } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { CONFIDENCE_LABEL, type AtlasJourney, type AtlasPlace } from "./types";
import { ERAS, type EraId } from "@/lib/story";

const RING: Record<LocationConfidence, string> = {
  certain: "border-solid",
  likely: "border-dashed",
  uncertain: "border-dotted",
  unknown: "border-dotted",
};

function Ring({ confidence }: { confidence: LocationConfidence }) {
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

export function AtlasPanel({
  places,
  journeys,
  era,
  journey,
  step,
  playing,
  chosen,
  onChoose,
  onJourney,
  onStep,
  onPlay,
}: {
  places: AtlasPlace[];
  journeys: AtlasJourney[];
  era: EraId | null;
  journey: AtlasJourney | null;
  /** The journey's stop being shown, or null for all of it. */
  step: number | null;
  playing: boolean;
  chosen: AtlasPlace | null;
  onChoose: (id: string | null) => void;
  onJourney: (id: string | null) => void;
  onStep: (i: number | null) => void;
  onPlay: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (chosen || journey) heading.current?.focus({ preventScroll: true });
  }, [chosen, journey]);

  return (
    <aside
      aria-label={chosen?.name ?? journey?.title ?? "Places"}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (chosen) onChoose(null);
        else if (journey) onJourney(null);
      }}
      className="absolute inset-x-0 bottom-0 z-20 max-h-[40%] overflow-y-auto rounded-t-xl border-t border-rule bg-surface-raised/97 p-(--space-4) shadow-raised backdrop-blur-sm md:inset-x-auto md:top-3 md:right-3 md:bottom-3 md:max-h-none md:w-[23rem] md:rounded-lg md:border"
    >
      {chosen ? (
        <Chosen
          place={chosen}
          heading={heading}
          back={journey?.title ?? "All places"}
          onBack={() => onChoose(null)}
        />
      ) : journey ? (
        <Journey
          journey={journey}
          step={step}
          playing={playing}
          heading={heading}
          onBack={() => onJourney(null)}
          onChoose={onChoose}
          onStep={onStep}
          onPlay={onPlay}
        />
      ) : (
        <List
          places={places}
          journeys={journeys}
          era={era}
          onChoose={onChoose}
          onJourney={onJourney}
        />
      )}
    </aside>
  );
}

function List({
  places,
  journeys,
  era,
  onChoose,
  onJourney,
}: {
  places: AtlasPlace[];
  journeys: AtlasJourney[];
  era: EraId | null;
  onChoose: (id: string) => void;
  onJourney: (id: string) => void;
}) {
  const trips = journeys.filter((j) => !era || j.era === era);
  const here = era
    ? places.filter((p) => p.appears.some((a) => a.era === era))
    : places;
  const mapped = here.filter((p) => p.at);
  const lost = here.filter((p) => !p.at);
  const label = ERAS.find((e) => e.id === era)?.label;
  // ideas in this part of the story (all of them with no era chosen)
  const count = (p: AtlasPlace) =>
    p.appears.filter((a) => !era || a.era === era).length;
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

function Journey({
  journey: j,
  step,
  playing,
  heading,
  onBack,
  onChoose,
  onStep,
  onPlay,
}: {
  journey: AtlasJourney;
  step: number | null;
  playing: boolean;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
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
      <button
        type="button"
        onClick={onBack}
        className="-ml-1 inline-flex items-center gap-1 rounded-sm px-1 type-ui-caption text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        All places
      </button>
      <p className="mt-(--space-2) flex items-center gap-1.5 type-ui-overline text-ink-muted">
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

function Chosen({
  place: p,
  heading,
  back,
  onBack,
}: {
  place: AtlasPlace;
  heading: React.RefObject<HTMLHeadingElement | null>;
  /** Where the back button goes: the list, or the journey. */
  back: string;
  onBack: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="-ml-1 inline-flex items-center gap-1 rounded-sm px-1 type-ui-caption text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        {back}
      </button>
      <div className="mt-(--space-2) flex items-center gap-3">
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
      {p.original && <OriginalName original={p.original} className="mt-2" />}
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
        href={`/glossary#place-${p.id}`}
        className="mt-(--space-4) inline-flex items-center gap-1 type-ui-caption text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
      >
        In the glossary
        <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </>
  );
}
