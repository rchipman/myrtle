"use client";

import { useState } from "react";
import { ToastPreview } from "@/components/progress/celebration";
import type { Moment } from "@/components/progress/moments";
import { WelcomeCard, type FirstVisitArt } from "@/components/path/first-visit";
import { eraSketchSrc } from "@/components/myrtle/era-sketch";
import { ERAS, type EraId } from "@/lib/story";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";

type Shown =
  { kind: "welcome"; n: number } | { kind: "toast"; moment: Moment; n: number };

/**
 * Fires the welcome and each kind of award toast in the page's corner, as a
 * reader would see them: rise, timer bar (hover pauses it), fade out. Nothing
 * is stored; each button can be pressed again and again.
 */
export function ToastDemo({
  moments,
  art,
}: {
  moments: Array<{ label: string; moment: Moment }>;
  art: FirstVisitArt;
}) {
  const [era, setEra] = useState<EraId>("creation");
  const [shown, setShown] = useState<Shown | null>(null);
  const [n, setN] = useState(0);
  // a fresh key each press, so the same card replays from the start
  const fire = (s: { kind: "welcome" } | { kind: "toast"; moment: Moment }) => {
    setN(n + 1);
    setShown({ ...s, n: n + 1 });
  };
  // a card finishing late (its fade) clears only itself, not one fired since
  const gone = (k: number) => () => setShown((s) => (s?.n === k ? null : s));

  const btn =
    "inline-flex min-h-9 cursor-pointer items-center rounded-full border border-ink px-4 font-ui text-sm font-medium hover:bg-ink hover:text-on-ink focus-visible:outline-2 focus-visible:outline-focus";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btn}
          onClick={() => fire({ kind: "welcome" })}
        >
          Welcome
        </button>
        {moments.map((m) => (
          <button
            key={m.label}
            type="button"
            className={btn}
            onClick={() => fire({ kind: "toast", moment: m.moment })}
          >
            {m.label}
          </button>
        ))}
      </div>

      <fieldset>
        <legend className="font-ui text-sm text-ink-muted">
          Earned in (the sketch behind an award; the welcome always shows the
          hill town)
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ERAS.map((e) => (
            <label key={e.id} className="cursor-pointer">
              <input
                type="radio"
                name="toast-era"
                value={e.id}
                checked={era === e.id}
                onChange={() => setEra(e.id)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "block w-28 overflow-hidden rounded-lg border border-rule font-ui text-xs peer-checked:border-ink peer-checked:ring-1 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-focus",
                )}
              >
                <span
                  aria-hidden
                  className="block h-12 bg-cover bg-center"
                  style={{
                    backgroundImage: `url(${mediaUrl(eraSketchSrc(e.id))})`,
                  }}
                />
                <span className="block px-2 py-1">{e.label}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <p className="font-ui text-xs text-ink-muted">
        The cards rise in the bottom corner of this page. Hover one to pause its
        timer; the X, Escape or the timer running out sends it away. Nothing you
        pick or type here is saved.
      </p>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 sm:justify-end sm:p-6"
      >
        {shown?.kind === "toast" && (
          <ToastPreview
            key={shown.n}
            moment={shown.moment}
            era={era}
            onGone={gone(shown.n)}
          />
        )}
      </div>
      {shown?.kind === "welcome" && (
        <WelcomeCard
          key={shown.n}
          art={art}
          onClose={gone(shown.n)}
          onChoose={gone(shown.n)}
        />
      )}
    </div>
  );
}
