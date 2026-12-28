/**
 * The Path front door's stops: one per visible session, each with its cards
 * (every question in its checks), a medallion picture, and the cloud of the
 * people, places, objects and ideas it is about, each weighted by how much
 * the stop leans on it (see `cloudFor`). A stop with side stops branching
 * after it carries them (`side`), small and apart from the road.
 */
import { swapPart, type SwapFields } from "@/components/myrtle/art-swap";
import "server-only";
import type { BedClip, BedKind } from "@/components/bible/sound-bed";
import { parseRef } from "@/lib/bible/reference";
import type { Piece } from "@/components/bible/music-note";
import { bedClip, chapterBeds, clipPiece } from "./sound-beds";
import { getPortrait, portraitSrc } from "@/lib/art";
import { stopCards } from "@/lib/progress/stops";
import { eraSceneId, sceneSrc } from "@/lib/scenes";
import { ERAS } from "@/lib/story";
import pathScenes from "../../../content/path-scenes.json";
import { visiblePath } from "./paths";
import type { Tags } from "./schema";
import { cardFaces, getContent } from "./site-content";

export type CloudKind = "person" | "place" | "object" | "theme";

export type CloudItem = {
  key: string;
  kind: CloudKind;
  name: string;
  /** 3 = what the stop is most about, 1 = a passing part. */
  weight: 1 | 2 | 3;
  /** A face-centred portrait, when the entity has one. */
  src?: string;
};

export const linkLabel = (link: string) =>
  link.charAt(0).toUpperCase() + link.slice(1);

/** A side stop off the road: never one of the stops, never required. */
export type SideStopCard = {
  id: string;
  title: string;
  minutes: number;
  /** questionKey for every question in its checks. */
  cards: string[];
  ideas: string[];
  /** Its medallion: the first of its ideas' card art, if any has some. */
  image?: { src: string; alt: string; kind: "tile" | "portrait" };
};

export type PathStop = {
  id: string;
  n: number;
  title: string;
  eraLabel: string;
  /** Promise, Picture or Prophecy, where the path labels its stops. */
  linkLabel?: string;
  minutes: number;
  image: {
    src: string;
    alt: string;
    kind: "portrait" | "tile" | "scene";
    /** Where a round crop should centre (x, y as fractions). */
    focus?: [number, number];
    /** An artwork with nudity, and the picture shown when the reader hides it. */
    nudity?: true;
    swap?: SwapFields;
  };
  cards: string[];
  ideas: string[];
  cloud: CloudItem[];
  /** Side stops branching off the road after this stop, in order. */
  side?: SideStopCard[];
  /** The painted scene along the foot of the map, and its weather
   * (content/path-scenes.json). */
  scene?: PathScene;
  sound?: StopSound;
};

/** What plays under a stop on the board (path-board-sound): its chapter's
 * music and sound of the scene, the sound following the stop's weather where
 * it has one. */
export type StopSound = {
  music?: BedClip;
  /** The name and maker of the music and of each piece its mood may turn
   * to, for the note that names the one playing. */
  pieces?: Record<string, Piece>;
  scene?: BedClip;
  /** Its chapter's sounds are not yet listened to in place. */
  draft: boolean;
};

export type PathScene = {
  band: string;
  weather?: "storm" | "underwater" | "waves" | "crowd";
  /** The sound of the scene (a sound clip in data/audio/beds.json), where the
   * stop's chapter has none or the wrong one. */
  sound?: string;
  /** The music, where the stop's chapter has none. */
  music?: string;
};
const SCENES = pathScenes as unknown as Record<
  string,
  Record<string, PathScene>
>;

const TAG_KINDS: Array<[keyof Tags, CloudKind]> = [
  ["people", "person"],
  ["places", "place"],
  ["objects", "object"],
  ["themes", "theme"],
];

/** Most a cloud shows: more would crowd the medallion. */
const CLOUD_MAX = 10;

const usable = (id: string | undefined) => {
  const p = getPortrait(id);
  return p && p.review !== "rejected" ? p : undefined;
};

/** How many times a name appears in the text, as a whole word, any case. */
function mentions(text: string, name: string) {
  const bare = name
    .replace(/^the /i, "")
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/['’]/g, "['’]"); // the stop's text is curled (lib/curly)
  return (text.match(new RegExp(`\\b${bare}\\b`, "gi")) ?? []).length;
}

export function pathStops(pathId?: string): PathStop[] {
  const path = visiblePath(pathId);
  if (!path) return [];
  const content = getContent();
  const entities = new Map<string, (typeof content.entities)[number]>(
    content.entities.map((e) => [`${e.kind}:${e.id}`, e]),
  );
  const quizzes = new Map(content.quizzes.map((q) => [q.id, q] as const));
  const faces = new Map(cardFaces().map((f) => [f.idea, f]));
  const sideAfter = (id: string): SideStopCard[] =>
    path.sideStops
      .filter((x) => x.after === id)
      .map((x) => ({
        id: x.id,
        title: x.title,
        minutes: x.minutes,
        cards: stopCards(x.quizzes.flatMap((q) => quizzes.get(q) ?? [])),
        ideas: x.ideas,
        ...withImage(x.ideas.map((id) => faces.get(id)?.image).find(Boolean)),
      }));
  function withImage(img?: {
    src: string;
    alt: string;
    kind: "tile" | "portrait";
  }) {
    return img ? { image: { src: img.src, alt: img.alt, kind: img.kind } } : {};
  }

  return path.sessions.map((s, i) => {
    const qs = s.quizzes.flatMap((id) => quizzes.get(id) ?? []);
    const text = [
      s.recap,
      ...s.ideaViews.flatMap((k) => [k.title, ...k.body, ...k.deeper]),
      ...qs.flatMap((q) =>
        q.questions.flatMap((x) => [x.prompt, x.explanation]),
      ),
    ].join("\n");

    // Every tagged entity: tags count twice (the idea is about it), each
    // mention in the stop's text once, and the session's spotlight gets 3.
    const score = new Map<string, number>();
    for (const k of s.ideaViews)
      for (const [field, kind] of TAG_KINDS)
        for (const id of k.tags[field] as string[]) {
          const key = `${kind}:${id}`;
          score.set(key, (score.get(key) ?? 0) + 2);
        }
    const spot = s.spotlight && `${s.spotlight.kind}:${s.spotlight.id}`;
    if (spot && entities.has(spot)) score.set(spot, (score.get(spot) ?? 0) + 3);
    const ranked = [...score]
      .flatMap(([key, base]) => {
        const e = entities.get(key);
        return e ? [{ e, key, value: base + mentions(text, e.name) }] : [];
      })
      .sort((a, b) => b.value - a.value || a.e.name.localeCompare(b.e.name))
      .slice(0, CLOUD_MAX);

    // The medallion: the spotlight's portrait, else the stop's own picture,
    // else the first idea's card art, else the stop's leading figure, else
    // the era's scene. A painting beats a stand-in: the spotlight's
    // unfinished placeholder only shows when the stop has no picture.
    const spotted = usable(spot ? entities.get(spot)?.portrait : undefined);
    const spotPortrait =
      s.picture && spotted?.id.startsWith("placeholder-") ? undefined : spotted;
    const face = s.ideas.map((id) => faces.get(id)?.image).find(Boolean);
    const lead = ranked.map(({ e }) => usable(e.portrait)).find(Boolean);
    const scene = eraSceneId(s.era);
    const image = spotPortrait
      ? {
          src: portraitSrc(spotPortrait.id, "medallion"),
          alt: entities.get(spot!)!.name,
          kind: "portrait" as const,
        }
      : s.picture
        ? {
            src: s.picture.src,
            alt: s.picture.alt,
            kind: "scene" as const,
            ...(s.picture.focus && { focus: s.picture.focus }),
            ...swapPart(s.picture),
          }
        : face
          ? { src: face.src, alt: face.alt, kind: face.kind }
          : lead
            ? {
                src: portraitSrc(lead.id, "medallion"),
                alt: "",
                kind: "portrait" as const,
              }
            : {
                src: scene ? sceneSrc(scene) : "",
                alt: "",
                kind: "scene" as const,
              };

    const side = sideAfter(s.id);

    // The cloud, less whoever the medallion already shows.
    const shown = image.src.match(
      /\/art\/portraits\/(.+)-medallion\.webp$/,
    )?.[1];
    const top = ranked[0]?.value ?? 1;
    const cloud = ranked
      .filter(({ e }) => !shown || usable(e.portrait)?.id !== shown)
      .map(({ e, key, value }): CloudItem => {
        const p = usable(e.portrait);
        return {
          key,
          kind: e.kind as CloudKind,
          name: e.name,
          weight: value >= top * 0.6 ? 3 : value >= top * 0.3 ? 2 : 1,
          src: p ? portraitSrc(p.id, "bust") : undefined,
        };
      });

    return {
      id: s.id,
      n: i + 1,
      title: s.title,
      eraLabel: ERAS.find((e) => e.id === s.era)?.label ?? s.era,
      ...(s.link && { linkLabel: linkLabel(s.link) }),
      minutes: s.minutes,
      image,
      cards: stopCards(qs),
      ideas: s.ideas,
      cloud,
      ...(side.length > 0 && { side }),
      ...(SCENES[path.id]?.[s.id] && { scene: SCENES[path.id][s.id] }),
      ...withSound(
        stopSound(
          s.ideaViews.flatMap((k) => k.verses ?? []),
          SCENES[path.id]?.[s.id],
        ),
      ),
    };
  });
}

const withSound = (sound?: StopSound) => (sound ? { sound } : {});

/**
 * A stop's sound: the music and the sound of the scene its first verse plays
 * under when the chapter is read aloud (data/audio/beds.json), so the board
 * and Read agree; a stop with weather (a storm, the sea) has that sound, and
 * a stop's own sound or music (content/path-scenes.json) comes before both.
 */
export function stopSound(
  verses: string[],
  look?: Pick<PathScene, "weather" | "sound" | "music">,
): StopSound | undefined {
  let music: BedClip | undefined;
  let scene: BedClip | undefined;
  let draft = false;
  for (const ref of verses) {
    const at = parseRef(ref)?.ranges[0]?.start;
    if (!at) continue;
    const { beds, status } = chapterBeds(at.book, at.chapter);
    if (!beds.length) continue;
    const pick = (kind: BedKind) =>
      (
        beds.find(
          (b) => b.clip.kind === kind && b.from <= at.verse && at.verse <= b.to,
        ) ?? beds.find((b) => b.clip.kind === kind)
      )?.clip;
    music = pick("music");
    scene = pick("sound");
    draft = status !== "approved";
    break;
  }
  const own = (id?: string) => (id ? bedClip(id) : undefined);
  scene = own(look?.sound) ?? own(look?.weather) ?? scene;
  music = own(look?.music) ?? music;
  // A stop's own pick is not yet heard in place either.
  if (look?.sound || look?.music) draft = true;
  const pieces = Object.fromEntries(
    [music?.id, ...(music?.list ?? []).map((c) => c.id)].flatMap((id) => {
      const p = id && clipPiece(id);
      return p ? [[id, p]] : [];
    }),
  );
  return music || scene ? { music, pieces, scene, draft } : undefined;
}
