"use client";
/**
 * The hub's passports, in place of its Paths row (Rob, 2026-12-12: "lets do
 * option A and see how it looks on the real page"; the mock, deleted once
 * settled, was /tfl/mocks/journey-passports). Every path has its own passport, as every book
 * has its own card back: its own leather, foil emblem and border. A started
 * one lies in colour with its share on the cover; the rest wait, dim, until
 * the first step. A cover opens the passport to flip through, stamped for
 * the steps done; the Start, Continue or Walk again under it opens the path.
 *
 * The passports are the mock's own (src/app/tfl/design-system/passport and
 * journey-passports); the parts, places and drawings are draft.
 */
import { ArrowRight } from "lucide-react";
import Link from "@/components/myrtle/link";
import { MiniPassport } from "@/components/passport/passport-modal";
import { openingSpread, passportArcs } from "@/components/passport/path-arcs";
import { cn } from "@/lib/cn";
import { pathHref, pathTestHref } from "@/lib/path-href";
import { readerMode } from "@/lib/progress/rules";
import { useProgress } from "@/lib/progress/hooks";
import { pathProgress, type PathInfo } from "@/lib/progress/path";
import { pathTestStanding } from "@/lib/progress/path-test";
import { CARD } from "@/lib/ui";
import { passportWon } from "@/components/progress/won";
import { buttonClass } from "@/components/myrtle/button";

/** How wide a passport lies on the hub, in px (the cover is drawn at 260). */
const WIDTH = 84;
/** Each one set down a little askew, never two alike side by side. */
const TILTS = [-2, 3, -4, 2, -1, 4, -3];

export function PassportShelf({ paths }: { paths: PathInfo[] }) {
  const state = useProgress();
  const shelf = paths.map((path) => {
    const p = state ? pathProgress(state, path) : null;
    return {
      path,
      started: !!p?.started,
      finished: !!p?.finished,
      // a Scholar's seal, once the path test is passed
      tier: state ? pathTestStanding(state, path).tier : null,
      // only a gilt passport opens the test
      open: state ? pathTestStanding(state, path).open : false,
      completed: p?.completed ?? 0,
      total: p?.total ?? path.sessions.length,
      // side stops stamp only when walked; never needed for the rest
      arcs: passportArcs(
        path.id,
        p?.sessions ?? [],
        (path.sideStops ?? []).map((x) => ({
          id: x.id,
          after: x.after,
          complete: !!p?.sideStops.find((y) => y.id === x.id)?.complete,
          gilt: !!p?.sideStops.find((y) => y.id === x.id)?.gilt,
        })),
      ),
    };
  });
  const scholar = !!state && readerMode(state) === "scholar";
  const done = shelf.filter((s) => s.finished).length;
  const going = shelf.filter((s) => s.started && !s.finished).length;
  const steps = shelf.reduce((n, s) => n + s.completed, 0);
  const summary =
    done + going === 0
      ? `${paths.length} guided paths, a few minutes a step`
      : [
          done && `${done} complete`,
          going && `${going} under way`,
          `${steps} ${steps === 1 ? "step" : "steps"} in all`,
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <section
      aria-labelledby="passports"
      className={cn(CARD, "mt-6 px-5 pt-5 pb-6 sm:px-6")}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="passports" className="font-ui text-lg font-medium">
          Passports
        </h2>
        <Link
          href="/paths"
          className="font-ui text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          All paths
        </Link>
      </div>
      <p className="mt-1 font-ui text-sm text-ink-muted">{summary}</p>
      <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-8 sm:justify-start">
        {shelf.map((s, i) => {
          const status = s.finished
            ? "Complete"
            : s.started
              ? `${s.completed} of ${s.total} steps`
              : `${s.total} steps`;
          // a way in from here, started or not (Rob, 2026-12-12: "there needs
          // to be a way for the user to start the paths as well")
          // a Scholar's full passport waits on its test for the seal
          const toTest = scholar && s.open && !s.tier;
          const cta = toTest
            ? "Take the test"
            : s.finished
              ? "Walk again"
              : s.started
                ? "Continue"
                : "Start";
          return (
            <li key={s.path.id} className="flex flex-col items-center">
              {/* the cover opens the passport to flip through; the button
                  under it goes to the path (Rob, 2026-12-12) */}
              <span
                className={cn(
                  "block",
                  !s.started &&
                    "grayscale-[.6] contrast-[.55] brightness-[1.2]",
                )}
              >
                <MiniPassport
                  name={s.path.title}
                  look={s.path.id}
                  got={s.completed}
                  of={s.total}
                  arcs={s.arcs ?? undefined}
                  openAt={s.arcs ? openingSpread(s.arcs) : 1}
                  tilt={TILTS[i % TILTS.length]}
                  width={WIDTH}
                  won={passportWon(s.finished, s.tier)}
                  seal={s.tier ?? undefined}
                />
              </span>
              <span className="mt-3 mb-2 block max-w-[7.5rem] text-center font-ui text-xs leading-snug">
                <span className="block font-medium text-ink">
                  {s.path.title}
                </span>
                <span className="block text-ink-muted">{status}</span>
              </span>
              <Link
                href={toTest ? pathTestHref(s.path.id) : pathHref(s.path.id)}
                aria-label={`${cta}: ${s.path.title}`}
                className={cn(
                  "group mt-auto gap-1",
                  buttonClass(
                    (s.started && !s.finished) || toTest
                      ? "primary"
                      : "secondary",
                    "sm",
                  ),
                )}
              >
                {cta}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
