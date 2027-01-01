"use client";
/**
 * What a reader can pick for the music and the sound of the scene, and which
 * one is chosen now: one list for the corner widget's panel and a Path step's
 * sound menu (sound-widget-page-switch). The pick itself is the widget's
 * (pickLayer, sound-bed.ts), so it plays on from page to page.
 */
import { useEffect, useState } from "react";
import { chosen, useSound } from "@/lib/sound/controller";
import type { SoundCatalog } from "@/lib/content/sound-beds";
import { pickLayer, type BedClip, type BedKind } from "./sound-bed";

/** Fetched once per tab, when a list first needs it. */
let catalog: Promise<SoundCatalog> | null = null;
function loadCatalog() {
  catalog ??= fetch("/api/sounds").then((r) =>
    r.ok ? (r.json() as Promise<SoundCatalog>) : Promise.reject(r.status),
  );
  catalog.catch(() => (catalog = null));
  return catalog;
}

export type Choice = {
  id: string;
  label: string;
  on: boolean;
  pick: () => void;
};

/** The names and clips, once `wanted`; a change of `again` (a list opened)
 * asks once more if they never came. */
export function useSoundChoices(wanted: boolean, again?: unknown) {
  const s = useSound();
  const [cat, setCat] = useState<SoundCatalog>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!wanted) return;
    let here = true;
    loadCatalog().then(
      (c) => {
        if (!here) return;
        setCat(c);
      },
      () => here && setFailed(true),
    );
    return () => {
      here = false;
      // the next try starts as loading, not as failed
      setFailed(false);
    };
  }, [wanted, again]);

  const list = (
    kind: BedKind,
    from: SoundCatalog["moods"] | undefined,
  ): Choice[] | undefined => {
    const now = chosen(kind, s);
    // a mood plays its pieces in turn: any of them is that mood
    const plays = (clip: BedClip) =>
      (clip.list ?? [clip]).some((c) => c.id === now);
    const on = now ? from?.find((c) => plays(c.clip))?.id : undefined;
    return from?.map((c) => ({
      id: c.id,
      label: c.label,
      on: c.id === on,
      pick: () => pickLayer(kind, c.clip),
    }));
  };
  const clip = chosen("music", s);
  const piece = clip ? cat?.pieces[clip] : undefined;
  const music = list("music", cat?.moods);
  const sound = list("sound", cat?.scenes);
  /** What a layer's row calls the one chosen: a piece in no mood has its own
   * title, and "Playing" holds the place until the names arrive. */
  const name = (kind: BedKind, from?: Choice[], title?: string) =>
    chosen(kind, s)
      ? (from?.find((c) => c.on)?.label ?? title ?? "Playing")
      : undefined;
  return {
    /** The names didn't come: opening a list again asks again. */
    failed,
    piece,
    music,
    sound,
    names: {
      music: name("music", music, piece?.title),
      sound: name("sound", sound),
    },
  };
}
