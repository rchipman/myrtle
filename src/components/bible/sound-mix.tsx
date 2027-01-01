"use client";
/**
 * The reading's mixer (Rob, 2026-12-08: "three layers, music, effects,
 * narration - with volume controls or toggling off"): one button in the
 * player opens three sliders, the narrator, the music and the sound of the
 * scene. A slider at the left is off; the name beside it turns that layer
 * off and back to where it was. The levels are the app's one sound
 * controller's (lib/sound/controller.ts): this is one view of them.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, ChevronDown, Pause, Play, Waves } from "lucide-react";
import { count } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import {
  DEFAULT_MIX as DEFAULT,
  pauseAll,
  playAll,
  setPathsChoose,
  useOwnControls,
  useSound,
  type Mix,
} from "@/lib/sound/controller";
import { Button } from "@/components/myrtle/button";
import {
  setAiArt,
  setFollowAlong,
  useAiArt,
  useFollowAlong,
  useKeepScreenOn,
  setKeepScreenOn,
} from "@/lib/prefs";
import { saveLook, useSceneLook, type SceneLook } from "@/lib/scene-look";
import { PANEL_FLOATING } from "@/lib/ui";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { Switch } from "@/components/myrtle/reading-settings";
import { useEdgeAware } from "@/components/myrtle/edge-aware";
import { SkLine } from "@/components/myrtle/skeleton";
import { pickLayer } from "./sound-bed";
import { useSoundChoices, type Choice } from "./sound-choices";

export type { Mix };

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
  clear,
  bedsOn = false,
  look,
  voice = true,
  heading = "Under the reading",
  playing = true,
  carries = false,
  follow = false,
  paths = false,
}: {
  /** Offer the Follow along switch (a Path stop read aloud). */
  follow?: boolean;
  /** Offer "Let Paths choose the sound" (a Path stop). */
  paths?: boolean;
  /** Say that the music and scene play on in the corner widget once the
   * reader leaves (the chapter reader). */
  carries?: boolean;
  /** Whether sound has begun: until then the button is not shown on. */
  playing?: boolean;
  /** Whether there is a narrator to set (the Path board has none). */
  voice?: boolean;
  /** The menu's heading: what the sound plays under. */
  heading?: string;
  /** The scene's switches that mean something here (the weather, the
   * painted scenes); without, the menu is sound only. */
  look?: Partial<SceneLook>;
  /** Line the levels up with the button's right edge, not its middle (the
   * mini player sits at the right of the screen). */
  end?: boolean;
  /** What else floats above the button, kept clear (a selector: the
   * narrator's caption band on a Path stop). */
  clear?: string;
  /** This page's beds play now with no player leading them (a Path stop's,
   * under its deck): Pause all holds them too. */
  bedsOn?: boolean;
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
  // a mixer on screen is a view of the controller: the corner widget defers
  const button = useRef<HTMLButtonElement>(null);
  useOwnControls(button);
  useEdgeAware([id], {
    side: "above",
    align: end ? "end" : "center",
    clear,
  });
  // Pause all: the voice and the beds at once, levels kept (the one
  // controller's state, so the foot bar and the corner widget agree)
  const s = useSound();
  // a Path's own sound turned off: the music and the scene are the reader's
  // to pick, whatever this step has of its own
  const mine = paths && !s.paths;
  const [opens, setOpens] = useState(0);
  const choices = useSoundChoices(mine, opens);
  const hasMusic = music || mine;
  const hasSound = sound || mine;
  const on =
    playing && ((hasMusic && mix.music > 0) || (hasSound && mix.sound > 0));
  const going = !s.held && (!!s.now?.playing || !!s.beds?.playing || bedsOn);
  const rows = ROWS.filter(([k]) =>
    k === "voice" ? voice : k === "music" ? hasMusic : hasSound,
  );

  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={id}
        aria-haspopup="dialog"
        data-tip={
          voice
            ? "Sound: the narrator, music and the sound of the scene"
            : "Sound: music and the sound of the scene"
        }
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
        popover="auto"
        role="dialog"
        aria-label="Sound and scene"
        className={cn(
          PANEL_FLOATING,
          "fixed inset-auto m-0 w-72 overflow-y-auto p-4 font-ui text-ink",
        )}
      >
        {/* first in the menu, in reach at 390 with no scroll (mock A) */}
        {(going || s.held) && (
          <div className="mb-4">
            <Button
              className="w-full"
              onClick={() => (going ? pauseAll() : playAll())}
            >
              {going ? (
                <Pause aria-hidden className="size-4" />
              ) : (
                <Play aria-hidden className="size-4" />
              )}
              {going ? "Pause all" : "Play"}
            </Button>
            <p className="mt-2 text-xs text-ink-muted">
              {!going
                ? "Paused. Play picks up where it stopped, at your levels."
                : voice
                  ? "Stops the narrator, the music and the scene together. Your levels stay as they are."
                  : "Stops the music and the scene together. Your levels stay as they are."}
            </p>
          </div>
        )}
        <p className="type-ui-heading text-ink">
          {heading}
          {draft && <DraftBadge className="ml-2" />}
        </p>
        {paths && <PathsSoundSwitch className="mt-1" />}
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
                        if (k === "music" || k === "sound")
                          count("sound_off", { layer: k });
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
                {mine && k !== "voice" && (
                  <PickSound
                    id={`${id}-${k}`}
                    layer={k}
                    label={label}
                    name={choices.names[k]}
                    choices={choices[k]}
                    failed={choices.failed}
                    onOpen={() => setOpens((n) => n + 1)}
                  />
                )}
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(v * 100)}
                  onChange={(e) => onLevel(k, Number(e.target.value) / 100)}
                  aria-label={`${label} volume`}
                  aria-valuetext={v > 0 ? `${Math.round(v * 100)}%` : "off"}
                  className="ink-range w-full cursor-pointer"
                  style={
                    { "--fill": `${Math.round(v * 100)}%` } as CSSProperties
                  }
                />
              </li>
            );
          })}
        </ul>
        {carries && (music || sound) && (
          // the hand-off promised before it happens (global-sound-widget, mock B)
          <p className="mt-3 text-xs text-ink-muted">
            The music and the scene play on in the corner when you leave.
          </p>
        )}
        <SceneSwitches look={look} follow={follow} />
      </div>
    </>
  );
}

/**
 * A layer's own pick, in a step's sound menu with the Path's sound off: what
 * is chosen, and a chevron that opens the corner widget's list over the menu.
 * A tap plays it at once and the list stays open to try another. It is a
 * popover inside the menu's, so Escape closes it alone; so does a tap outside,
 * which the clear button behind it catches before the menu hears it.
 */
function PickSound({
  id,
  layer,
  label,
  name,
  choices,
  failed,
  onOpen,
}: {
  id: string;
  layer: "music" | "sound";
  label: string;
  /** What is chosen, nothing when nothing is. */
  name?: string;
  choices?: Choice[];
  failed: boolean;
  onOpen: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useEdgeAware([id], { side: "below", align: "end" });
  const ready = !!choices;
  // open, it starts at the one chosen: in view, and where the keys are (and
  // again when the names come in late)
  useEffect(() => {
    if (!open) return;
    const pop = list.current;
    const now =
      pop?.querySelector<HTMLInputElement>("input:checked") ??
      pop?.querySelector("input");
    if (!pop || !now) return;
    now.focus({ preventScroll: true });
    const row = now.parentElement!;
    pop.scrollTop = row.offsetTop - (pop.clientHeight - row.offsetHeight) / 2;
  }, [open, ready]);
  const rows = [
    {
      id: "none",
      label: "None",
      on: !name,
      pick: () => pickLayer(layer, undefined),
    },
    ...(choices ?? []),
  ];
  return (
    <>
      <button
        ref={opener}
        type="button"
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${name ?? "None"}. Choose another`}
        className={cn(
          "-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 text-left text-sm text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus",
          open && "bg-surface-sunken",
        )}
      >
        <span className="min-w-0 truncate">{name ?? "None"}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-ink-muted" />
      </button>
      <div
        ref={list}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={`Choose the ${label.toLowerCase()}`}
        onToggle={(e) => {
          setOpen(e.newState === "open");
          if (e.newState === "open") onOpen();
          // the browser gives focus back for the first popover, not for one
          // inside it (with the menu closed too, the row can't take it)
          const at = document.activeElement;
          if (
            e.newState === "closed" &&
            (!at || at === document.body || list.current?.contains(at))
          )
            opener.current?.focus({ preventScroll: true });
        }}
        className={cn(
          PANEL_FLOATING,
          "peer fixed inset-auto m-0 h-72 w-67.5 border-rule-strong overflow-y-auto overscroll-contain p-2 font-ui text-ink",
        )}
      >
        <fieldset>
          <legend className="px-2 pt-2 pb-1 type-ui-heading">{label}</legend>
          {rows.map((c) => (
            <label
              key={c.id}
              className={cn(
                "relative flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl px-2 text-sm hover:bg-ink/5 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-focus",
                c.on && "font-medium",
              )}
            >
              <input
                type="radio"
                name={id}
                checked={c.on}
                // the one chosen, tapped again, plays if it was paused; an
                // arrow key clicks the one it moves to
                onChange={() => {}}
                onClick={c.pick}
                className="sr-only"
              />
              {c.label}
              {c.on && <Check aria-hidden className="size-4 shrink-0" />}
            </label>
          ))}
        </fieldset>
        {!choices &&
          (failed ? (
            <p className="px-2 py-2 text-xs text-ink-muted">
              The rest didn&apos;t load. Close this list and open it again.
            </p>
          ) : (
            ["w-2/3", "w-1/2", "w-3/5", "w-2/5"].map((w) => (
              <div key={w} aria-hidden className="flex h-11 items-center px-2">
                <SkLine className={w} />
              </div>
            ))
          ))}
      </div>
      {/* there from the moment the list is, with no render to wait for */}
      <button
        type="button"
        aria-hidden
        tabIndex={-1}
        onClick={() => list.current?.hidePopover()}
        className="fixed inset-0 -z-1 hidden cursor-default peer-[:popover-open]:block"
      />
    </>
  );
}

/** "Let Paths choose the sound" (sound-widget-page-switch): the settings row,
 * in a stop's sound menu and in the corner widget's panel, one state. */
export function PathsSoundSwitch({ className }: { className?: string }) {
  const on = useSound().paths;
  return (
    <div className={cn("text-sm", className)}>
      <Switch
        label="Let Paths choose the sound"
        hint="Each step plays its own music and scene. Off, what you picked keeps playing."
        checked={on}
        onChange={setPathsChoose}
      />
    </div>
  );
}

/** The switches for what the scene shows (weather, painted scenes) that mean
 * something here: in a mixer, and in the corner widget for a page with none. */
export function SceneSwitches({
  look,
  follow = false,
}: {
  look?: Partial<SceneLook>;
  /** Offer Follow along (a Path stop read aloud, mock A): its own row,
   * the same checkbox as the scene's. */
  follow?: boolean;
}) {
  const shown = useSceneLook();
  const artOff = useAiArt() === "off";
  const following = useFollowAlong();
  const keepOn = useKeepScreenOn();
  const switches = LOOKS.filter(([k]) => look?.[k]);
  if (!switches.length && !follow) return null;
  return (
    <>
      <p className="mt-4 type-ui-heading text-ink">On the screen</p>
      <ul className="mt-2 grid gap-1">
        {switches.map(([k, label, about]) => (
          <li key={k}>
            <label className="flex cursor-pointer items-start gap-2.5 py-1 text-sm">
              <input
                type="checkbox"
                checked={shown[k]}
                onChange={(e) => saveLook({ ...shown, [k]: e.target.checked })}
                className="mt-0.5 size-4 accent-(--color-ink)"
              />
              <span className="min-w-0">
                <span className="block text-ink">{label}</span>
                <span className="block text-xs text-ink-muted">{about}</span>
              </span>
            </label>
            {k === "scenes" && artOff && shown.scenes && (
              // the art setting hides the painted scenes: say so,
              // with the sketches alone a tap away
              <p className="ml-6.5 text-xs text-ink-muted">
                Hidden by your art setting.{" "}
                <button
                  type="button"
                  onClick={() => setAiArt("on")}
                  className="underline underline-offset-2 hover:text-ink"
                >
                  Show the sketches
                </button>
              </p>
            )}
          </li>
        ))}
        {follow && (
          <li>
            <label className="flex cursor-pointer items-start gap-2.5 py-1 text-sm">
              <input
                type="checkbox"
                checked={keepOn}
                onChange={(e) => setKeepScreenOn(e.target.checked)}
                className="mt-0.5 size-4 accent-(--color-ink)"
              />
              <span className="min-w-0">
                <span className="block text-ink">Keep the screen on</span>
                <span className="block text-xs text-ink-muted">
                  The screen does not dim or lock while it is read aloud.
                </span>
              </span>
            </label>
          </li>
        )}
        {follow && (
          <li>
            <label className="flex cursor-pointer items-start gap-2.5 py-1 text-sm">
              <input
                type="checkbox"
                checked={following}
                onChange={(e) => setFollowAlong(e.target.checked)}
                className="mt-0.5 size-4 accent-(--color-ink)"
              />
              <span className="min-w-0">
                <span className="block text-ink">Follow along</span>
                <span className="block text-xs text-ink-muted">
                  Marks the part being read and keeps it in view.
                </span>
              </span>
            </label>
          </li>
        )}
      </ul>
    </>
  );
}
