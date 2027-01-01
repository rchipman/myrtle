"use client";
/**
 * The corner sound widget (global-sound-widget, mock B; Rob picked it
 * 2026-12-19): one view of the app's sound controller in the frame of every
 * page. Closed, a pill at the bottom left names what plays (the piece and
 * what it plays under) with pause and a chevron; open, a panel (a bottom
 * sheet on a phone) with one mute for every sound, the music and the scene
 * each with a level and a choice of soundscape, and the page's scene
 * switches when it has no mixer of its own.
 *
 * It plays the beds itself only to carry a page's sound on: leaving the
 * reader or the Path board while their music plays, the layers pass to it
 * (sound-bed's carrier) at the same levels, or a reader picks a soundscape
 * here. A page that draws its own sound controls (the reader's player, a
 * stop's foot bar) registers them and the widget slides away meanwhile.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  AudioLines,
  BookOpen,
  ChevronUp,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { PANEL_FLOATING } from "@/lib/ui";
import * as soundCtl from "@/lib/sound/controller";
import {
  knownClip,
  pickLayer,
  setCarrier,
  setPicker,
  useSoundBed,
  type Bed,
  type BedClip,
} from "@/components/bible/sound-bed";
import { useSoundChoices, type Choice } from "@/components/bible/sound-choices";
import { PathsSoundSwitch, SceneSwitches } from "@/components/bible/sound-mix";
import { FilterPill } from "@/components/myrtle/filter-pill";
import { CloseButton } from "@/components/myrtle/close-button";
import {
  PILL_START,
  pillAwayIn,
  pillGone,
  pillLife,
} from "@/lib/sound/pill-life";

type Carry = {
  music?: BedClip;
  sound?: BedClip;
  /** The page whose sound this carries on. */
  from?: { label: string; href?: string };
  on: boolean;
  /** Bumped to take the layers up again from whoever has them. */
  take: number;
};

const one = (clip?: BedClip): Bed[] => (clip ? [{ from: 1, to: 1, clip }] : []);

/** A page hands both layers on in the same moment: they replace what the
 * widget carried before, rather than mixing with it. */
let carriedAt = 0;

export function SoundWidget() {
  const s = soundCtl.useSound();
  const [carry, setCarry] = useState<Carry>({ on: false, take: 0 });
  const [open, setOpen] = useState(false);

  // the last page that spoke, for "Carried on from Genesis 1"
  const lastNow = useRef<Carry["from"]>(undefined);
  useEffect(() => {
    const by = s.now?.href ? s.now : s.beds;
    if (by?.href) lastNow.current = { label: by.label, href: by.href };
  }, [s.now, s.beds]);

  // what the reader last picked, to go back to after a Path's own sound
  const lastPick = useRef<Pick<Carry, "music" | "sound">>({});
  const carried = useRef(carry);
  useEffect(() => {
    carried.current = carry;
  });
  useEffect(() => {
    setCarrier((kind, clip) => {
      const fresh = Date.now() - carriedAt > 1000;
      carriedAt = Date.now();
      setCarry((c) => ({
        ...(fresh ? { music: undefined, sound: undefined } : c),
        [kind]: clip,
        from: lastNow.current,
        on: true,
        take: c.take + 1,
      }));
    });
    // the reader's own soundscape, picked here or asked for by a Path board
    // whose own sound is turned off: it plays from here on
    const play: Parameters<typeof setPicker>[0] = (
      clips = lastPick.current,
      from,
    ) => {
      soundCtl.audioContext();
      lastPick.current = clips;
      soundCtl.setPicked(!!(clips.music || clips.sound));
      setCarry((c) => ({ ...clips, from, on: true, take: c.take + 1 }));
    };
    setPicker(play, (kind, clip) => {
      const { layers, mix, muted, beds } = soundCtl.getSound();
      // a pick is a wish to hear it: a layer at 0 comes up, a mute lifts
      if (clip && mix[kind] === 0) soundCtl.setLevel(kind, 0.7);
      else if (clip && muted) soundCtl.setMuted(false);
      // the other layer keeps what plays now (a page's, or the widget's own)
      // (paused, no layer plays: the widget's own selection stands)
      const c = carried.current;
      const clips = {
        music: knownClip(layers.music) ?? c.music,
        sound: knownClip(layers.sound) ?? c.sound,
        [kind]: clip,
      };
      // None, with everything paused, starts nothing: the other layer waits
      // for Play, and a Pause all stands
      if (!clip && !layers.music && !layers.sound) {
        lastPick.current = clips;
        soundCtl.setPicked(!!(clips.music || clips.sound));
        setCarry((was) => ({ ...was, music: clips.music, sound: clips.sound }));
        return;
      }
      play(clips, beds?.href ? { label: beds.label, href: beds.href } : c.from);
    });
    return () => {
      setCarrier(null);
      setPicker(null);
    };
  }, []);

  // the widget's own beds: silent until it carries something on
  useSoundBed({
    kind: "music",
    beds: one(carry.music),
    verse: 1,
    playing: carry.on && !!carry.music,
    level: s.mix.music,
    carries: false,
    take: carry.take,
  });
  useSoundBed({
    kind: "sound",
    beds: one(carry.sound),
    verse: 1,
    playing: carry.on && !!carry.sound,
    level: s.mix.sound,
    carries: false,
    take: carry.take,
  });

  // what it holds, for a list that marks the pick while it is paused
  const musicId = carry.music?.id;
  const soundId = carry.sound?.id;
  useEffect(() => {
    soundCtl.setMine({ music: musicId, sound: soundId });
  }, [musicId, soundId]);

  // carrying, the widget is who plays the beds: its pill pauses them
  const has = !!(carry.music || carry.sound);
  const from = carry.from;
  useEffect(() => {
    if (!has) return;
    const p: soundCtl.BedsPlayer = {
      label: from?.label ?? "",
      href: from?.href,
      play: () => setCarry((c) => ({ ...c, on: true, take: c.take + 1 })),
      pause: () => setCarry((c) => ({ ...c, on: false })),
    };
    // a new take (a carry, a pick) claims them again
    return soundCtl.claimBeds(p, carry.on);
  }, [has, carry.take, carry.on, from]);

  const shown = !!s.beds;

  // when the pill comes and goes (sound-widget-lifetime, pill-life.ts):
  // closed, or two minutes paused, it slides away until anything plays
  const [life, setLife] = useState(PILL_START);
  const [now, setNow] = useState(0);
  useEffect(() => {
    let was = "";
    // the controller says when the beds come, go, play or stop
    const off = soundCtl.subscribe(() => {
      const g = soundCtl.getSound();
      const has = !!g.beds;
      const on = !!(g.beds?.playing || g.now?.playing);
      const key = `${has} ${on}`;
      if (key === was) return;
      // beds gone and back (a page's, or the widget's own reclaimed) keep
      // a close: only playing ends it
      const fresh = has && !was.startsWith("true");
      was = key;
      if (!has) return;
      setLife((l) =>
        pillLife(
          l,
          on
            ? { type: "playing" }
            : { type: fresh ? "shown" : "paused", at: Date.now() },
        ),
      );
    });
    return () => {
      off();
    };
  }, []);
  useEffect(() => {
    const wait = pillAwayIn(life, Date.now());
    if (wait === null) return;
    const t = setTimeout(() => setNow(Date.now()), wait + 50);
    return () => clearTimeout(t);
  }, [life]);
  const gone = pillGone(life, now);
  useEffect(() => {
    if (gone) soundCtl.dismissBeds();
  }, [gone]);
  const choices = useSoundChoices(shown || open, open);

  // Escape closes the panel
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const away = s.controls > 0 || gone;
  if (!shown && !open) return null;

  const { piece } = choices;
  const sceneOn = choices.sound?.find((c) => c.on);
  const title = piece?.title ?? sceneOn?.label ?? "Sound";
  const under = s.beds?.label;
  const sub = [under, sceneOn?.label].filter(Boolean).join(" · ");
  const playingNow = !!s.beds?.playing;

  const medallion = (
    <span className="grid size-11 shrink-0 place-items-center rounded-full border border-rule bg-surface-sunken text-ink-muted">
      <Music aria-hidden className="size-5" />
    </span>
  );

  const playButton = (big: boolean) => (
    <button
      type="button"
      onClick={() => {
        soundCtl.audioContext();
        soundCtl.toggleBeds();
      }}
      aria-label={playingNow ? "Pause the sound" : "Play the sound"}
      className={cn(
        "grid shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        big
          ? "size-12 bg-ink text-page hover:bg-ink/90"
          : "size-10 bg-surface-sunken text-ink hover:bg-ink/10",
      )}
    >
      {playingNow ? (
        <Pause aria-hidden className="size-5" />
      ) : (
        <Play aria-hidden className="size-5" />
      )}
    </button>
  );

  return (
    // every bed is on the media host: while it is down the widget rests
    // (data-listen, media-fail-soft)
    <div className="font-ui text-ink" data-listen>
      {/* closed: the pill */}
      <div
        aria-hidden={away || open}
        inert={away || open}
        // the Continue pill sits above it while it shows (globals.css)
        data-sound-pill={away || open ? undefined : ""}
        // pointing at a paused pill starts its two minutes again
        onPointerEnter={() =>
          setLife((l) => pillLife(l, { type: "touched", at: Date.now() }))
        }
        className={cn(
          PANEL_FLOATING,
          "fixed bottom-3 left-3 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-full py-1.5 pr-2 pl-1 transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none md:bottom-5 md:left-5",
          away || open
            ? "pointer-events-none translate-y-[150%] opacity-0"
            : "translate-y-0 opacity-100",
        )}
      >
        <CloseButton
          label="Stop the sound and close"
          onClick={() => {
            if (soundCtl.getSound().beds?.playing) soundCtl.toggleBeds();
            setLife((l) => pillLife(l, { type: "closed" }));
          }}
          className="size-10"
        />
        {medallion}
        <span className="min-w-0">
          <span className="block max-w-[14rem] truncate font-reading text-base leading-tight">
            {title}
          </span>
          {sub && (
            <span className="flex items-center gap-1 text-xs text-ink-muted">
              <AudioLines aria-hidden className="size-3.5 shrink-0" />
              <span className="truncate">{sub}</span>
            </span>
          )}
        </span>
        {playButton(false)}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="sound-widget-panel"
          aria-label="Sound: levels and soundscapes"
          className="grid size-10 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
        >
          <ChevronUp aria-hidden className="size-5" />
        </button>
      </div>

      {/* open: the panel, a bottom sheet on a phone */}
      {open && (
        <>
          <button
            type="button"
            aria-label="Close sound"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default bg-ink/20 md:bg-transparent"
          />
          <div
            id="sound-widget-panel"
            role="dialog"
            aria-label="Sound"
            className={cn(
              PANEL_FLOATING,
              "fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-b-none p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-5 md:left-5 md:w-[23rem] md:rounded-2xl md:pb-4",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-reading text-2xl">Sound</p>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => soundCtl.setMuted(!s.muted)}
                  aria-pressed={s.muted}
                  data-tip={
                    s.muted
                      ? "Sound is off everywhere: tap to hear it again"
                      : "Mute every sound: music, the scene and the effects"
                  }
                  aria-label={s.muted ? "Unmute" : "Mute every sound"}
                  className="grid size-9 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
                >
                  {s.muted ? (
                    <VolumeX aria-hidden className="size-5" />
                  ) : (
                    <Volume2 aria-hidden className="size-5" />
                  )}
                </button>
                <CloseButton label="Close" onClick={() => setOpen(false)} />
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              {medallion}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-reading text-lg leading-tight">
                  {title}
                </span>
                {piece && (
                  <span className="block truncate text-xs text-ink-muted">
                    {piece.credit}
                    {piece.year ? `, ${piece.year}` : ""}
                  </span>
                )}
                {sub && (
                  <span className="flex items-center gap-1 text-xs text-ink-muted">
                    <AudioLines aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">{sub}</span>
                  </span>
                )}
              </span>
              {s.beds && playButton(true)}
            </div>

            {from?.href && s.beds?.href === from.href && (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-surface-sunken px-3 py-2 text-sm text-ink-muted">
                <BookOpen aria-hidden className="size-4 shrink-0" />
                <span>
                  Carried on from{" "}
                  <Link
                    href={from.href}
                    onClick={() => setOpen(false)}
                    className="text-ink underline underline-offset-2"
                  >
                    {from.label}
                  </Link>
                </span>
              </p>
            )}

            <PathsSoundSwitch className="mt-3 border-t border-rule" />

            <Level
              layer="music"
              label="Music"
              value={s.mix.music}
              choices={choices.music}
            />
            <Level
              layer="sound"
              label="Sound of the scene"
              value={s.mix.sound}
              choices={choices.sound}
            />
            <SceneSwitches look={s.look} />
          </div>
        </>
      )}
    </div>
  );
}

/** One layer: its level and the soundscapes to choose from, in one
 * sideways row on a phone. */
function Level({
  layer,
  label,
  value,
  choices,
}: {
  layer: "music" | "sound";
  label: string;
  value: number;
  choices?: Choice[];
}) {
  // the soundscape playing is scrolled into view in its row
  const playing = !!soundCtl.useSound().layers[layer];
  const row = useRef<HTMLUListElement>(null);
  const onId = choices?.find((c) => c.on)?.id;
  useEffect(() => {
    const list = row.current;
    const pill = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !pill) return;
    list.scrollLeft =
      pill.offsetLeft -
      list.offsetLeft -
      (list.clientWidth - pill.offsetWidth) / 2;
  }, [onId]);
  return (
    <section className="mt-4 border-t border-rule pt-3">
      <div className="flex items-baseline justify-between text-sm">
        <span>{label}</span>
        <span className="text-xs text-ink-muted tabular-nums">
          {value > 0 ? `${Math.round(value * 100)}%` : "Off"}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(value * 100)}
        onChange={(e) => soundCtl.setLevel(layer, Number(e.target.value) / 100)}
        aria-label={`${label} volume`}
        aria-valuetext={value > 0 ? `${Math.round(value * 100)}%` : "off"}
        className="ink-range mt-2 w-full cursor-pointer"
        style={{ "--fill": `${Math.round(value * 100)}%` } as CSSProperties}
      />
      {choices && (
        <ul
          ref={row}
          className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:flex-wrap md:overflow-visible"
        >
          {choices.map((c) => (
            <li key={c.id}>
              <FilterPill
                on={c.on}
                // the one playing, tapped again, goes quiet
                onClick={() =>
                  c.on && playing ? pickLayer(layer, undefined) : c.pick()
                }
                className="min-h-10 whitespace-nowrap"
              >
                {c.label}
              </FilterPill>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
