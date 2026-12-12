"use client";
/**
 * The hub's passports, in place of its Paths row (Rob, 2026-12-12: "lets do
 * option A and see how it looks on the real page"; the mock is
 * /design/journey-passports). Every path has its own passport, as every book
 * has its own card back: its own leather, foil emblem and border. A started
 * one lies in colour with its share on the cover; the rest wait, dim, until
 * the first step. Each opens its path, with a Start, Continue or Walk again
 * under it.
 *
 * The covers are the passport mock's own (src/app/design/passport). Opening
 * one to flip through its stamps waits until the paths have their real
 * stamps and parts; until then a passport opens its path.
 */
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PlainCover } from "@/app/design/passport/flip-passport";
import { cn } from "@/lib/cn";
import { pathHref } from "@/lib/path-href";
import { useProgress } from "@/lib/progress/hooks";
import { pathProgress, type PathInfo } from "@/lib/progress/path";
import { CARD } from "@/lib/ui";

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
      completed: p?.completed ?? 0,
      total: p?.total ?? path.sessions.length,
      share: p ? p.percent / 100 : 0,
    };
  });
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
          const cta = s.finished
            ? "Walk again"
            : s.started
              ? "Continue"
              : "Start";
          return (
            <li key={s.path.id}>
              <Link
                href={pathHref(s.path.id)}
                aria-label={`${cta}: ${s.path.title}, ${status}`}
                className="group flex h-full flex-col items-center focus-visible:outline-none"
              >
                <span
                  aria-hidden
                  className={cn(
                    "block overflow-hidden rounded-[1px_3px_3px_1px] transition-[transform,box-shadow] duration-200 [rotate:var(--tilt)] group-hover:-translate-y-1 group-hover:[rotate:calc(var(--tilt)-1deg)] group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ink motion-reduce:transition-none",
                    s.started
                      ? "shadow-[0_3px_8px_rgba(40,30,10,.28)] group-hover:shadow-[0_8px_16px_rgba(40,30,10,.3)]"
                      : "opacity-55 grayscale-[.5] shadow-[0_2px_5px_rgba(40,30,10,.2)]",
                  )}
                  style={{
                    width: WIDTH,
                    height: (WIDTH * 370) / 260,
                    ["--tilt" as string]: `${TILTS[i % TILTS.length]}deg`,
                  }}
                >
                  <span
                    className="block origin-top-left"
                    style={{ transform: `scale(${WIDTH / 260})` }}
                  >
                    <PlainCover
                      title={s.path.title}
                      look={s.path.id}
                      fraction={s.share}
                    />
                  </span>
                </span>
                <span className="mt-3 mb-2 block max-w-[7.5rem] text-center font-ui text-xs leading-snug">
                  <span className="block font-medium text-ink">
                    {s.path.title}
                  </span>
                  <span className="block text-ink-muted">{status}</span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "mt-auto inline-flex min-h-8 items-center gap-1 rounded-pill px-3 font-ui text-xs transition-colors motion-reduce:transition-none",
                    s.started && !s.finished
                      ? "border border-ink bg-ink text-on-ink group-hover:bg-ink/85"
                      : "border border-rule-strong text-ink group-hover:bg-ink/5",
                  )}
                >
                  {cta}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
