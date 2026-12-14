"use client";
/**
 * The path's passport, small beside My Journey in the top controls of every
 * step (Rob, 2026-12-13: "tiny passports on the steps for the paths (instead
 * of the deck"): on a path the passport is the award, not a book's deck. It
 * carries the same gilt donut as the little deck, for the steps stamped, and
 * a tap lifts it open at the reader's spread.
 */
import { MiniPassport } from "@/components/passport/passport-modal";
import { openingSpread, passportArcs } from "@/components/passport/path-arcs";
import { DonutBadge } from "@/components/progress/deck-button";
import { passportWon } from "@/components/progress/won";
import { useProgress } from "@/lib/progress/hooks";
import { pathTestStanding } from "@/lib/progress/path-test";
import { usePath, usePathProgress } from "./path-context";

/** The little passport's width in the top controls, as the little deck's. */
const W = 22;

export function PathPassportButton() {
  const path = usePath();
  const p = usePathProgress();
  const state = useProgress();
  if (!path) return null;
  const tier = state ? pathTestStanding(state, path).tier : null;
  const arcs = passportArcs(
    path.id,
    p?.sessions ?? [],
    (path.sideStops ?? []).map((x) => ({
      id: x.id,
      after: x.after,
      complete: !!p?.sideStops.find((y) => y.id === x.id)?.complete,
    })),
  );
  const got = p?.completed ?? 0;
  const of = p?.total ?? path.sessions.length;
  return (
    <span
      data-passport-button
      className="relative grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-ink/5"
    >
      <MiniPassport
        name={path.title}
        look={path.id}
        got={got}
        of={of}
        arcs={arcs ?? undefined}
        openAt={arcs ? openingSpread(arcs) : 1}
        tilt={0}
        width={W}
        won={passportWon(!!p?.finished, tier)}
        seal={tier ?? undefined}
      />
      <DonutBadge got={got} of={of} />
    </span>
  );
}
