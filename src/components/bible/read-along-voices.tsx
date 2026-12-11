"use client";
/**
 * The chapter's player with a choice of voice (narrators.ts). The page sends
 * the version's own reading; a listener who has picked another voice gets
 * that one's timings from /api/listen/<tr>/<book>/<ch>/<voice> and the player
 * starts over in it, from the verse it was reading.
 */
import {
  useEffect,
  useEffectEvent,
  useState,
  type ComponentProps,
} from "react";
import type { ChapterAudio } from "@/lib/content/chapter-audio";
import { defaultNarrator, type Version } from "@/lib/content/narrators";
import { readNarrator, saveNarrator } from "@/lib/narrator-pref";
import { ReadAlong, type VoiceChoice } from "./read-along";

export function ReadAlongVoices({
  book,
  chapter,
  voices,
  ...props
}: Omit<ComponentProps<typeof ReadAlong>, "voices" | "onVoice" | "startAt"> & {
  /** The book's slug in reader URLs ("gen"). */
  book: string;
  chapter: number;
  voices: VoiceChoice[];
}) {
  const version = props.prefix.toUpperCase() as Version;
  const [shown, setShown] = useState<{
    audio: ChapterAudio;
    key: string;
    startAt?: number;
  }>({ audio: props.audio, key: "page" });
  const current = shown.audio.voice ?? defaultNarrator(version).id;

  async function load(id: string, startAt?: number) {
    const r = await fetch(
      `/api/listen/${version.toLowerCase()}/${book}/${chapter}/${id}`,
    );
    if (!r.ok) return;
    const audio = (await r.json()) as ChapterAudio;
    setShown({ audio, key: `${id}:${Date.now()}`, startAt });
  }

  // the voice picked on an earlier visit, where it reads this chapter
  const restore = useEffectEvent(() => {
    const pick = readNarrator(version);
    if (pick && pick !== current && voices.some((v) => v.id === pick))
      void load(pick);
  });
  useEffect(() => restore(), []);

  return (
    <ReadAlong
      key={shown.key}
      {...props}
      audio={shown.audio}
      voices={voices}
      startAt={shown.startAt}
      onVoice={(id, verse) => {
        saveNarrator(version, id);
        if (id !== current) void load(id, verse);
      }}
    />
  );
}
