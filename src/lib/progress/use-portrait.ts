import { usePrefs } from "@/lib/prefs";
import { LEVELS, portraitsTo } from "@/lib/progress/levels";

/** The portrait the reader shows: their choice while it is open to them, else their level's first. */
export function usePortrait(level: number) {
  const chosen = usePrefs()?.portrait;
  const open = portraitsTo(level);
  return chosen && open.includes(chosen)
    ? chosen
    : LEVELS[level - 1].portraits[0];
}
