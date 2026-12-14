import manifest from "../../content/art/scenes.json";
import type { SceneAsset, SceneManifest } from "./content/schema";
import type { EraId } from "./story";

// Checked by the content loader (npm run validate); no zod in the browser.
const parsed = manifest as SceneManifest;
/**
 * Only reviewed scenes are ever shown, and none retired: since 2026-12-09
 * that is all of them (the Pro paintings went; Rob: one sketch style). Each
 * place that drew a scene shows its openly licensed twin instead.
 */
const scenes = new Map(
  parsed.scenes
    .filter((s) => s.review === "approved" && !s.retired)
    .map((s) => [s.id, s] as const),
);

export function getScene(id: string): SceneAsset | undefined {
  return scenes.get(id);
}

export function allScenes(): SceneAsset[] {
  return [...scenes.values()];
}

/** The scenes that rotate on the opening screen, in story order. */
export function openingScenes(): SceneAsset[] {
  return parsed.opening.flatMap((id) => scenes.get(id) ?? []);
}

/** The scenes that sign an era, in story order. */
export function scenesForEra(era: EraId): SceneAsset[] {
  return allScenes().filter((s) => s.era === era);
}

/** The scene that heads an era on the Path: a chosen one, else its first. */
const ERA_LEAD: Partial<Record<string, string>> = {
  creation: "scene-creation",
  patriarchs: "scene-abraham",
  jesus: "scene-sermon-mount",
};
export function eraSceneId(era: string): string | undefined {
  const lead = ERA_LEAD[era];
  if (lead && scenes.has(lead)) return lead;
  return allScenes().find((s) => s.era === era)?.id;
}

export function sceneSrc(id: string, variant: "full" | "band" = "full") {
  return `/art/scenes/${id}${variant === "band" ? "-band" : ""}.webp`;
}

/** Natural size of the processed scene images. */
export const SCENE_SIZE = { width: 1376, height: 768 } as const;
