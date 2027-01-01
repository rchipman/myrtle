"use client";
/**
 * The Path board's sound (path-board-sound, mock A): each stop plays the
 * music and the sound of the scene its first verse plays under in Read
 * (stopSound), through the reader's own beds (useSoundBed), so a stop's
 * pieces fade into the next stop's over 2.5 seconds and the same piece
 * carries on unbroken. The levels are the app's one sound controller's
 * (lib/sound/controller.ts), the reader's own;
 * browsers only start sound after a tap, so it begins on the reader's first
 * move along the road (start) or first touch of a level.
 *
 * Under a stop's idea deck (path-sound-under-deck; Rob, 2026-12-18: "so it
 * all flows together") the same beds carry on: the board hands them to the
 * stop's page and the page back to the board, so the piece never breaks.
 * Under the deck they sit at half, so reading wins, and lower still while a
 * voice speaks (the stop's narrator, a quote's Listen, any player on the
 * controller); back on the board they rise to full.
 *
 * With "Let Paths choose the sound" off (sound-widget-page-switch) none of
 * this plays: the controller says so (pathSound), and the reader's own pick,
 * which the corner widget plays, goes on at its level, or nothing does.
 */
import { useEffect, useRef, useState } from "react";
import {
  handOffBeds,
  playPick,
  useSoundBed,
  type Bed,
  type BedClip,
} from "@/components/bible/sound-bed";
import type { Mix } from "@/components/bible/sound-mix";
import * as soundCtl from "@/lib/sound/controller";
import type { StopSound } from "@/lib/content/path-stops";
import type { Piece } from "@/components/bible/music-note";

/** How long a new piece of music names itself (as in Read). */
const TUNE_MS = 7000;

/** Under the deck: half, so the reading wins. */
export const UNDER_DECK = 0.5;
/** Under the deck while a voice speaks. */
export const UNDER_VOICE = 0.3;

const one = (clip?: BedClip): Bed[] => (clip ? [{ from: 1, to: 1, clip }] : []);

/** A page that takes the beds up: a board (/path, /paths/<id>) or a stop
 * (/path/<stop>), never a path's test. */
const takesBeds = (p: string) =>
  /^\/path(\/(?!test$)[^/]+)?$/.test(p) || /^\/paths\/[^/]+$/.test(p);

/** When the board or a stop last handed its beds on to the next of them. */
let handedAt = 0;
/** How long the next page has to take them (as sound-bed's hand-off). */
const HANDED_MS = 9000;

/**
 * `deck`: the stop's page, where the beds sit under the reading. `label`:
 * on the board, what the corner widget says the beds play under ("Stop 1");
 * the board has no sound button of its own, so the widget's play and pause
 * reach its beds (global-sound-widget, mock B).
 */
export function useBoardSound(
  sound: StopSound | undefined,
  deck = false,
  label?: string,
) {
  const sounds = soundCtl.useSound();
  const { mix, now } = sounds;
  // Pause all holds every bed here: the deck's, which no player leads, wait
  // on it; the board's are its own player, which Pause all pauses itself
  const held = !!sounds.held;
  // whose sound plays here is the controller's to say, not this page's
  const ours = soundCtl.pathSound(sounds) === "path";
  const [started, setStarted] = useState(false);
  const playing = useRef(false);
  /** The reader paused the beds in the widget: a move along the road
   * doesn't start them again. */
  const paused = useRef(false);
  // held by Pause all, or with the Path's sound turned off, they are not
  // playing: leaving hands nothing on
  const on = started && !held && ours;
  // the switch turned on over a pick the reader paused: their pause stands,
  // and the next move or Continue starts this page's own. Said while
  // rendering, before the beds hear `on`
  const [was, setWas] = useState(ours);
  // a step with no sound of its own still has the menu once the reader has
  // turned the Path's sound off here: turning it on again keeps the switch
  const [turnedOff, setTurnedOff] = useState(!ours);
  if (!ours && !turnedOff) setTurnedOff(true);
  if (was !== ours) {
    setWas(ours);
    if (ours && !held && sounds.picked && sounds.beds && !sounds.beds.playing)
      setStarted(false);
  }
  useEffect(() => {
    playing.current = on;
  }, [on]);
  // a board under a hold (shown again, or new) is paused as the widget
  // pauses it: a move along the road doesn't start it, and a later hold's
  // end doesn't bring its old layers back over a soundscape picked since
  const heldHere = useRef(false);
  useEffect(() => {
    if (deck) return;
    if (held) {
      heldHere.current = true;
      paused.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- follows the controller's hold
      setStarted(false);
    } else if (heldHere.current) {
      // the hold ended elsewhere (a stop's Play): the road may start it again
      heldHere.current = false;
      paused.current = false;
    }
  }, [deck, held]);

  // Leaving for the board or the next stop with the beds on, they wait for
  // that page to take them up rather than fade (declared before the beds,
  // so it runs before they let go). The address has already changed by
  // then. Next keeps a page it leaves mounted but hidden, and these effects
  // run again whenever it shows, so the board takes the beds back too.
  useEffect(() => {
    if (handedAt && Date.now() - handedAt < HANDED_MS) {
      handedAt = 0;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- taken up only as the page shows
      setStarted(true);
    }
    return () => {
      if (!playing.current || !takesBeds(location.pathname)) return;
      handOffBeds();
      handedAt = Date.now();
    };
  }, []);

  const duck = !deck ? 1 : now?.playing ? UNDER_VOICE : UNDER_DECK;
  const music = useSoundBed({
    kind: "music",
    beds: one(sound?.music),
    verse: 1,
    playing: on,
    level: mix.music,
    duck,
  });
  const scene = useSoundBed({
    kind: "sound",
    beds: one(sound?.scene),
    verse: 1,
    playing: on,
    level: mix.sound,
    duck,
  });

  /** Call from a tap: an iPhone opens audio only inside one. `auto`: a move
   * along the road, which leaves beds the reader paused alone. */
  function start(auto = false) {
    if (started || (auto && paused.current)) return;
    paused.current = false;
    music.prime();
    scene.prime();
    setStarted(true);
  }

  function setLevel(layer: keyof Mix, v: number) {
    soundCtl.setLevel(layer, v);
    start();
  }

  // with the Path's sound off, Play is the reader playing something: their
  // pick, or this step's own from here on, which moving along leaves alone
  function playMine() {
    if (sounds.picked) playPick();
    else if (sound?.music || sound?.scene)
      playPick(
        { music: sound.music, sound: sound.scene },
        { label: label ?? "", href: location.pathname },
      );
  }
  // on the board, the widget's play and pause reach these beds once begun
  const playRef = useRef(start);
  useEffect(() => {
    playRef.current = ours ? start : playMine;
  });
  const player = useRef<soundCtl.BedsPlayer>(null);

  // the switch turned while the page shows. Off: the reader's pick comes
  // back if this page's sound had taken its place (`yields`, held or not).
  // On: this page's sound takes over from a pick that plays.
  const yields = useRef(false);
  const wasOurs = useRef(ours);
  useEffect(() => {
    const turnedOn = ours && !wasOurs.current;
    wasOurs.current = ours;
    const { beds, picked } = soundCtl.getSound();
    if (ours) {
      yields.current = started;
      if (turnedOn && beds?.playing) {
        paused.current = false;
        setStarted(true);
      }
      return;
    }
    if (!yields.current || held) return;
    yields.current = false;
    // over the board's sound, a pick already plays or was paused: leave it
    const led = !!player.current && soundCtl.ownsBeds(player.current);
    if (!deck && !led) return;
    if (picked) playPick();
    // a sound carried here that this step's took over from stays silent,
    // and says so
    else if (deck && beds?.playing) soundCtl.toggleBeds();
  }, [ours, started, held, deck]);
  // a page left is kept, hidden: shown again, it starts from the switch as
  // it then is
  useEffect(
    () => () => {
      yields.current = false;
      wasOurs.current = true;
    },
    [],
  );

  // held, a board not yet begun is still the widget's to play
  const claimed = !deck && !!label && (started || held);
  const hasBeds = !!(sound?.music || sound?.scene);
  // the reader turned off the last of their pick: nobody has the pill
  const orphan = !ours && !sounds.beds;
  // under a hold it claims paused (`on`): a board shown again still
  // `started` (its hold effect's setStarted(false) not yet in) never ends
  // the hold
  useEffect(() => {
    if (!claimed && !player.current) return;
    // the reader's own pick keeps the pill; a board with nothing playing
    // still offers it, paused, so the switch and a Play stay in reach
    if (!ours && !player.current && soundCtl.getSound().beds) return;
    if (!player.current) {
      const p: soundCtl.BedsPlayer = {
        label: label ?? "",
        href: location.pathname,
        play: () => playRef.current(),
        pause: () => {
          paused.current = true;
          setStarted(false);
        },
        // the pill went away: with no control left on the board, a move
        // along the road starts the beds again (sound-widget-lifetime)
        dismiss: () => {
          paused.current = false;
        },
      };
      player.current = p;
      soundCtl.claimBeds(p, on);
    }
    player.current.label = label ?? "";
    // a pick in the widget took the pill; a new stop's beds are the board's
    // again, so the pill pauses what is audible
    if (on && hasBeds && !soundCtl.ownsBeds(player.current))
      soundCtl.claimBeds(player.current, true);
    // or the pick is gone: the pill stays, paused, with Play and the switch
    else if (!ours && !soundCtl.getSound().beds)
      soundCtl.claimBeds(player.current, false);
    soundCtl.bedsPlaying(player.current, on && hasBeds);
  }, [
    claimed,
    label,
    on,
    ours,
    orphan,
    hasBeds,
    sound?.music?.id,
    sound?.scene?.id,
  ]);
  // Next keeps a board it leaves mounted but hidden, running this cleanup
  // as it hides and the claim above again as it shows: the player is
  // forgotten here, so a board shown again claims the widget afresh
  // (pause-all-board-resume: held, it shows as a paused player with Play)
  useEffect(
    () => () => {
      if (player.current) soundCtl.releaseBeds(player.current);
      player.current = null;
    },
    [],
  );

  // a new piece names itself for a moment; the last stays while it fades
  // (the piece is kept per clip, so a stop that carries it on says nothing)
  const [tune, setTune] = useState<string>();
  const [named, setNamed] = useState<Piece>();
  const [last, setLast] = useState<string>();
  if (music.clip !== last) {
    setLast(music.clip);
    const piece = music.clip && sound?.pieces?.[music.clip];
    if (piece) {
      setNamed(piece);
      setTune(music.clip);
    }
  }
  useEffect(() => {
    if (!tune) return;
    const t = window.setTimeout(() => setTune(undefined), TUNE_MS);
    return () => window.clearTimeout(t);
  }, [tune]);

  return {
    mix,
    /** Keep the beds going for the next stop's page. */
    handOff: () => {
      if (!ours) return;
      music.handOff();
      scene.handOff();
    },
    setLevel,
    start,
    /** Whether sound plays here: the page's own, or with that turned off,
     * the reader's. */
    started: ours ? started : !!sounds.beds?.playing,
    /** A quote's Listen brings no beds of its own: this page's play, or the
     * reader keeps their own sound. */
    hosted: !ours || (started && hasBeds),
    /** The note's piece and whether it shows now. */
    note: named && { piece: named, shown: !!tune && mix.music > 0 },
    // a level for each layer to be heard here, the reader's pick included
    music: !!sound?.music || (hasBeds && !!sounds.layers.music),
    scene: !!sound?.scene || (hasBeds && !!sounds.layers.sound),
    /** Whether a step draws the sound menu. */
    menu: hasBeds || turnedOff,
    draft: !!sound?.draft,
  };
}

export type BoardSound = ReturnType<typeof useBoardSound>;
