/**
 * What the scene around a reading shows, kept per device and switched in the
 * waves menu (Rob, 2026-12-08: "put the visual ambiance into the waves menu
 * ... with toggles for weather and vingettes"): the weather (a storm, the
 * deep, a crowd, over the map or the page while its sound plays) and the
 * scenes (the painted place at the foot of the screen). Both on unless
 * turned off; the Atlas and the chapter page read the same setting.
 */
"use client";

import { useSyncExternalStore } from "react";

export type SceneLook = { weather: boolean; scenes: boolean };
/** Sent when either switch changes, so every open view follows. */
export const SCENE_LOOK = "myrtle:scene-look";
const KEY = { weather: "myrtle:scene-weather", scenes: "myrtle:scene-scenes" };
/** The one switch there was before (Show the scene on the map). */
const OLD = "myrtle:map-scene";

export function readLook(): SceneLook {
  if (typeof localStorage === "undefined")
    return { weather: true, scenes: true };
  const old = localStorage.getItem(OLD) === "off";
  const get = (k: string) => {
    const v = localStorage.getItem(k);
    return v ? v !== "off" : !old;
  };
  return { weather: get(KEY.weather), scenes: get(KEY.scenes) };
}

export function saveLook(look: SceneLook) {
  localStorage.setItem(KEY.weather, look.weather ? "on" : "off");
  localStorage.setItem(KEY.scenes, look.scenes ? "on" : "off");
  window.dispatchEvent(new CustomEvent(SCENE_LOOK, { detail: look }));
}

const ON: SceneLook = { weather: true, scenes: true };
let last: SceneLook = ON;
/** The same object while the setting stays the same (useSyncExternalStore). */
function snapshot(): SceneLook {
  const now = readLook();
  if (now.weather !== last.weather || now.scenes !== last.scenes) last = now;
  return last;
}
function subscribe(change: () => void) {
  window.addEventListener(SCENE_LOOK, change);
  window.addEventListener("storage", change);
  return () => {
    window.removeEventListener(SCENE_LOOK, change);
    window.removeEventListener("storage", change);
  };
}

/** The setting, kept up to date; on for the server's render. */
export function useSceneLook(): SceneLook {
  return useSyncExternalStore(subscribe, snapshot, () => ON);
}
