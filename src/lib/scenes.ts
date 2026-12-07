import manifest from "../../content/art/scenes.json";
import { SceneManifest, type SceneAsset } from "./content/schema";
import type { EraId } from "./story";

const parsed = SceneManifest.parse(manifest);
/** Only reviewed scenes are ever shown. */
const scenes = new Map(
  parsed.scenes
    .filter((s) => s.review === "approved")
    .map((s) => [s.id, s] as const),
);

export function getScene(id: string): SceneAsset | undefined {
  return scenes.get(id);
}

export function allScenes(): SceneAsset[] {
  return [...scenes.values()];
}

/** The 2–3 scenes that rotate on the opening screen (they share a calm area). */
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
  return ERA_LEAD[era] ?? allScenes().find((s) => s.era === era)?.id;
}

export function sceneSrc(id: string, variant: "full" | "band" = "full") {
  return `/art/scenes/${id}${variant === "band" ? "-band" : ""}.webp`;
}

/** Natural size of the processed scene images. */
export const SCENE_SIZE = { width: 1376, height: 768 } as const;
