/**
 * The mini reader (Rob, 2026-12-08: "a mini reader that could read the bible
 * while you explore the site if you dont want to be stuck in the text"):
 * leaving a chapter while it is read aloud hands the reading to a small
 * player docked at the bottom of every page (components/bible/mini-reader.tsx),
 * and coming back to the chapter takes it back, from the same word.
 */
import type { ChapterAudio } from "@/lib/content/chapter-audio";
import type { Bed } from "@/components/bible/sound-bed";
import type { BookArtImage } from "@/lib/content/schema";
import type { EraId } from "@/lib/story";
import type { Speaker } from "@/lib/content/bible-chapter";
import type { VerseSpeech } from "@/lib/speech-tags";

/** A chapter the mini reader can play. */
export type MiniChapter = {
  version: "BSB" | "KJV";
  /** The book's reader slug ("jonah") and the chapter. */
  book: string;
  chapter: number;
  label: string;
  href: string;
  audio: ChapterAudio;
  next?: { href: string; label: string };
  /** The music and the sound of the scene under it, by stretch of verses. */
  beds?: Bed[];
  /** A hard chapter's note (content/hard-chapters.json): autoplay waits on
   * it, as the chapter page's does (MVP goal 13). */
  hard?: string;
};

/** A place or person the chapter names, for the mini reader's "In this chapter". */
export type MiniName = {
  id: string;
  name: string;
  /** The verses that name them: lit while one of them is read. */
  verses: number[];
  about?: string;
  /** Our deep dive on them, else their glossary entry; none for a name we
   * have not written up. */
  href?: string;
  /** A place we have located: it on the Atlas. */
  atlas?: string;
  /** That place's Atlas id, for the map to follow the reading. */
  place?: string;
  img?: string;
};

export type MiniLink = { href: string; title: string };

/** What a chapter read aloud touches (src/lib/content/mini-context.ts). */
/**
 * A note that comes up on the Atlas as its verse is read, and goes again:
 * a scene beginning, a fact about it, a picture of it, a thing or a word
 * the verse uses (Rob, 2026-12-08: "like VHS pop-up video, but maybe not
 * as cutesy").
 */
export type MiniPop = {
  /** The verse it comes up at. */
  at: number;
  kind: "scene" | "note" | "picture" | "thing" | "word" | "power";
  title?: string;
  text?: string;
  image?: BookArtImage;
};

export type MiniContext = {
  /** The chapter's era, for the Atlas to turn to. */
  eraId?: EraId;
  pops: MiniPop[];
  era?: MiniLink;
  book?: MiniLink;
  places: MiniName[];
  people: MiniName[];
  dives: MiniLink[];
  journeys: MiniLink[];
  /** Stretches set in a room or on a day of creation
   * (data/atlas/interiors.json): its painted scene, under the Atlas too. */
  rooms?: { from: number; to: number; band: string }[];
};

/** The reading handed over: where it had got to on the chapter's clock. */
export type MiniHandoff = MiniChapter & {
  at: number;
  rate: number;
  /** The page's own audio, still playing, and which of the chapter's files
   * it is: the mini reader plays on from it, so there is no break. */
  el?: HTMLAudioElement;
  part?: number;
};

/** A chapter page handing its reading to the mini reader. */
export const MINI_HANDOFF = "myrtle:mini-handoff";
/** A chapter page asking for its reading back: the mini reader, if it is
 * reading that chapter, fills in `at` and stops. */
export const MINI_CLAIM = "myrtle:mini-claim";
/** A player on the page started: the mini reader stops. */
export const MINI_STOP = "myrtle:mini-stop";
/** Start a chapter in the mini reader from anywhere ("Listen"). */
export const MINI_START = "myrtle:mini-start";

/** On the Atlas, the places the verse being read names (our ids): the map
 * goes to them (Rob, 2026-12-08: the map following the reading, on the
 * Atlas only). */
export const MINI_PLACES = "myrtle:mini-places";
/** On the Atlas, the era the chapter read aloud belongs to: the map turns to it. */
export const MINI_ERA = "myrtle:mini-era";
/** The Atlas, going to a place for the reading: the power over it then, as a note. */
export const MINI_POP = "myrtle:mini-pop";
const FOLLOW = "myrtle:map-follow";
/** Whether the Atlas follows the reading: on unless turned off. */
export const mapFollowOn = () => {
  try {
    return localStorage.getItem(FOLLOW) !== "off";
  } catch {
    return true; // no storage here, or it is blocked: reading it throws
  }
};
export const setMapFollow = (on: boolean) => {
  try {
    localStorage.setItem(FOLLOW, on ? "on" : "off");
  } catch {
    // storage blocked: the choice lasts this page only
  }
};

/** On the Atlas, the scene around the reading (Rob, 2026-12-08: "more with
 * the background when the location stays the same"): whether it is on,
 * and the sound of the scene playing now (a clip
 * id in data/audio/beds.json: waves, storm, underwater, crowd), which the
 * map takes on as weather. */
export const MINI_SCENE = "myrtle:mini-scene";
export type MiniScene = {
  on: boolean;
  clip: string | null;
  /** The places the chapter names (Atlas ids) while the map follows it:
   * the map shows only these (Rob, 2026-12-08: "reduce the dots to the ones
   * mentioned in the chapter, like the mini map"). */
  places?: string[];
  /** The chapter, once known, names no place at all (Genesis 1): the map
   * shows the whole of the Bible's lands instead (Rob, 2026-12-08: "i guess
   * just the general area of the middle east"). */
  placeless?: boolean;
  /** Darkness on the face of the deep: the map is dark until light is
   * made (Rob, 2026-12-08: "starting dark and then becoming light when god
   * says let there be light would be cool"). See DARK_UNTIL. */
  dark?: boolean;
  /** The verse is in a room or on a day of creation: its painted scene
   * (public/art/atlas/band-{room}.webp), in place of the place's. */
  room?: string;
  /** The verse being read, for the Atlas's watch mode to show as a
   * subtitle (Rob, 2026-12-08: "a subtitles like verse at the top of the
   * atlas in that mode - very cinematic"). */
  line?: {
    v: number;
    text: string;
    /** What is said in it, as offsets into `text`: drawn as the reader
     * draws dialogue (Rob, 2026-12-08: "the dialogue should be bold like in
     * reading mode"). */
    speech?: {
      start: number;
      end: number;
      divine?: "god" | "jesus";
    }[];
    /** The word being read now, as offsets into `text`: it swells a little
     * while it is said (Rob, 2026-12-08: "make the current spoken word
     * scale slightly and then go back down when the word ends"). */
    word?: [from: number, to: number];
  };
  /** Who is speaking in it, if anyone: their medallion beside the verse
   * (Rob, 2026-12-08: "that can have the cast medallion bubbles maybe? for
   * speakers?"). `god` for the LORD, who has no picture. */
  voice?: Speaker & {
    god?: boolean;
    /** Speaking now, not the telling around it: the medallion stays for
     * the verse and lights while they speak (Rob, 2026-12-08: "the speaker
     * should stay for the verse instead of popping in and out"). */
    speaking?: boolean;
  };
};

/** Chapters that open in the dark, by the verse light comes in. */
export const DARK_UNTIL: Record<string, number> = { "gen/1": 3 };

/** Who says what in a chapter (/api/voices/bsb/jonah/1). */
export type MiniVoices = {
  speech: Record<number, VerseSpeech[]>;
  speakers: Record<string, Speaker>;
};

export type MiniClaim = { href: string; version: string; at?: number };

export function handToMini(h: MiniHandoff) {
  window.dispatchEvent(new CustomEvent(MINI_HANDOFF, { detail: h }));
}

/** Where the mini reader was in this chapter, if it was reading it; it stops. */
export function claimFromMini(href: string, version: string) {
  const claim: MiniClaim = { href, version };
  window.dispatchEvent(new CustomEvent(MINI_CLAIM, { detail: claim }));
  return claim.at;
}

export function stopMini() {
  window.dispatchEvent(new Event(MINI_STOP));
}

/** Start reading a chapter aloud in the mini reader. */
export function listenTo(book: string, chapter: number) {
  window.dispatchEvent(
    new CustomEvent(MINI_START, { detail: { book, chapter } }),
  );
}
