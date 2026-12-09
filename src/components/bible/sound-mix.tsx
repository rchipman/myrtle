"use client";
/**
 * The reading's mixer (Rob, 2026-12-08: "three layers, music, effects,
 * narration - with volume controls or toggling off"): one button in the
 * player opens three sliders, the narrator, the music and the sound of the
 * scene. A slider at the left is off; the name beside it turns that layer
 * off and back to where it was. Kept per device.
 */
import { useRef } from "react";
import { Waves } from "lucide-react";
import { cn } from "@/lib/cn";
import { BED_KEY, MIX_KEY } from "./sound-bed";
import { setAiArt, useAiArt } from "@/lib/prefs";
import { saveLook, useSceneLook, type SceneLook } from "@/lib/scene-look";

export type Mix = { voice: number; music: number; sound: number };
const DEFAULT: Mix = { voice: 1, music: 0.7, sound: 1 };

export function readMix(): Mix {
  try {
    const kept = JSON.parse(
      localStorage.getItem(MIX_KEY) ?? "null",
    ) as Partial<Mix> | null;
    if (kept) return { ...DEFAULT, ...kept };
  } catch {}
  // the earlier on/off switch, turned off, keeps both layers off
  if (localStorage.getItem(BED_KEY) === "off")
    return { ...DEFAULT, music: 0, sound: 0 };
  return DEFAULT;
}

export function saveMix(m: Mix) {
  localStorage.setItem(MIX_KEY, JSON.stringify(m));
  localStorage.removeItem(BED_KEY);
}

const ROWS: Array<[keyof Mix, string]> = [
  ["voice", "Narration"],
  ["music", "Music"],
  ["sound", "Sound of the scene"],
];

const LOOKS: Array<[keyof SceneLook, string, string]> = [
  ["weather", "Weather", "A storm, the deep or a crowd, as you hear it."],
  ["scenes", "Scenes", "The place, painted along the foot of the screen."],
];

export function SoundMix({
  mix,
  onLevel,
  music,
  sound,
  draft,
  id = "sound-mix",
  className,
  end,
  look,
}: {
  /** The scene's switches that mean something here (the weather, the
   * painted scenes); without, the menu is sound only. */
  look?: Partial<SceneLook>;
  /** Line the levels up with the button's right edge, not its middle (the
   * mini player sits at the right of the screen). */
  end?: boolean;
  /** The popover's id, unique on the page (the mini player has its own). */
  id?: string;
  className?: string;
  /** This chapter's sounds are not yet listened to in place. */
  draft?: boolean;
  mix: Mix;
  onLevel: (layer: keyof Mix, v: number) => void;
  /** Whether this chapter has music, and sound, under it. */
  music: boolean;
  sound: boolean;
}) {
  // where each layer was before it was turned off
  const was = useRef<Mix>({ ...DEFAULT });
  const on = (music && mix.music > 0) || (sound && mix.sound > 0);
  const shown = useSceneLook();
  const switches = LOOKS.filter(([k]) => look?.[k]);
  const artOff = useAiArt() === "off";
  const rows = ROWS.filter(
    ([k]) => k === "voice" || (k === "music" ? music : sound),
  );

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        style={{ anchorName: `--${id}` } as React.CSSProperties}
        aria-haspopup="dialog"
        title="Sound: the narrator, music and the sound of the scene"
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-focus",
          on
            ? "bg-surface-sunken text-ink"
            : "text-ink-muted hover:bg-ink/5 hover:text-ink",
          className,
        )}
      >
        <Waves aria-hidden className="size-4" />
        <span className="sr-only">Sound levels</span>
      </button>
      <div
        id={id}
        style={
          {
            positionAnchor: `--${id}`,
            ...(end ? { right: "anchor(right)" } : { left: "anchor(center)" }),
          } as React.CSSProperties
        }
        popover="auto"
        role="dialog"
        aria-label="Sound and scene"
        className={cn(
          "inset-auto mb-2 w-72 rounded-xl border border-rule bg-surface-raised p-4 font-ui text-ink shadow-raised [bottom:anchor(top)]",
          !end && "translate-x-[-50%]",
        )}
      >
        <p className="text-[0.6875rem] font-semibold tracking-[0.12em] text-ink-muted uppercase">
          Under the reading
          {draft && (
            <span className="ml-2 rounded-sm border border-dashed border-ink-muted px-1 tracking-normal normal-case">
              draft
            </span>
          )}
        </p>
        <ul className="mt-3 grid gap-3">
          {rows.map(([k, label]) => {
            const v = mix[k];
            return (
              <li key={k} className="grid gap-1">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <button
                    type="button"
                    aria-pressed={v > 0}
                    onClick={() => {
                      if (v > 0) {
                        was.current[k] = v;
                        onLevel(k, 0);
                      } else onLevel(k, was.current[k] || DEFAULT[k]);
                    }}
                    className={cn(
                      "rounded-sm underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-focus",
                      v > 0 ? "text-ink" : "text-ink-muted line-through",
                    )}
                  >
                    {label}
                  </button>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {v > 0 ? `${Math.round(v * 100)}%` : "Off"}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(v * 100)}
                  onChange={(e) => onLevel(k, Number(e.target.value) / 100)}
                  aria-label={`${label} volume`}
                  aria-valuetext={v > 0 ? `${Math.round(v * 100)}%` : "off"}
                  className="h-1 w-full cursor-pointer accent-(--speech)"
                />
              </li>
            );
          })}
        </ul>
        {switches.length > 0 && (
          <>
            <p className="mt-4 text-[0.6875rem] font-semibold tracking-[0.12em] text-ink-muted uppercase">
              On the screen
            </p>
            <ul className="mt-2 grid gap-1">
              {switches.map(([k, label, about]) => (
                <li key={k}>
                  <label className="flex cursor-pointer items-start gap-2.5 py-1 text-sm">
                    <input
                      type="checkbox"
                      checked={shown[k]}
                      onChange={(e) =>
                        saveLook({ ...shown, [k]: e.target.checked })
                      }
                      className="mt-0.5 size-4 accent-(--color-ink)"
                    />
                    <span className="min-w-0">
                      <span className="block text-ink">{label}</span>
                      <span className="block text-xs text-ink-muted">
                        {about}
                      </span>
                    </span>
                  </label>
                  {k === "scenes" && artOff && shown.scenes && (
                    // the art setting hides the painted scenes: say so,
                    // with the sketches alone a tap away
                    <p className="ml-6.5 text-xs text-ink-muted">
                      Hidden by your art setting.{" "}
                      <button
                        type="button"
                        onClick={() => setAiArt("sketches")}
                        className="underline underline-offset-2 hover:text-ink"
                      >
                        Show the sketches
                      </button>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
