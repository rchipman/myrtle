"use client";
/**
 * A path's passport on its card on /paths (Rob, 2026-12-13: "add the
 * passports to these on the paths page so it reinforces the passports
 * idea"): the same small cover as My Journey's shelf, in colour once the
 * path is started and dim before, opening to flip through. It sits above
 * the card's stretched link, so a tap on it opens the passport, not the path.
 */
import { MiniPassport } from "@/components/passport/passport-modal";
import { openingSpread, passportArcs } from "@/components/passport/path-arcs";
import { passportWon } from "@/components/progress/won";
import { cn } from "@/lib/cn";
import { useProgress } from "@/lib/progress/hooks";
import { pathProgress, type PathInfo } from "@/lib/progress/path";
import { pathTestStanding } from "@/lib/progress/path-test";

export function PathCardPassport({
  path,
  width = 76,
  tilt = 3,
}: {
  path: PathInfo;
  width?: number;
  tilt?: number;
}) {
  const state = useProgress();
  const p = state ? pathProgress(state, path) : null;
  const tier = state ? pathTestStanding(state, path).tier : null;
  const arcs = passportArcs(
    path.id,
    p?.sessions ?? [],
    (path.sideStops ?? []).map((x) => ({
      id: x.id,
      after: x.after,
      complete: !!p?.sideStops.find((y) => y.id === x.id)?.complete,
      gilt: !!p?.sideStops.find((y) => y.id === x.id)?.gilt,
    })),
  );
  return (
    <span
      className={cn(
        "relative z-10 block shrink-0",
        !p?.started && "grayscale-[.6] contrast-[.55] brightness-[1.2]",
      )}
    >
      <MiniPassport
        name={path.title}
        look={path.id}
        got={p?.completed ?? 0}
        of={p?.total ?? path.sessions.length}
        arcs={arcs ?? undefined}
        openAt={arcs ? openingSpread(arcs) : 1}
        tilt={tilt}
        width={width}
        won={passportWon(!!p?.finished, tier)}
        seal={tier ?? undefined}
      />
    </span>
  );
}
