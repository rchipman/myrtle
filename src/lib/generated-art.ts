/**
 * Every AI-generated image on the site, by the model that made it, and where
 * each one shows (Rob, 2026-12-09: "extend the painted scenes page to cover
 * all generated art ... categorize it by model" and "include the usages of
 * them"), for /generated-art. Openly licensed art (Commons, public domain)
 * is not here.
 *
 * The model is recorded with the art: `model` in content/art/portraits.json
 * and content/art/scenes.json, and below for the files with no manifest (the
 * wide scenes in public/art/atlas, the sketches in public/art/covers/sketch
 * and God's mark). Where each shows is worked out with the same functions
 * the pages use.
 */
import { bibleHref } from "@/lib/bible/bible-href";
import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  allPortraits,
  ERA_PLACE,
  namePortrait,
  speakerPortrait,
  standIn,
} from "@/lib/art";
import { atlasSketches } from "@/lib/atlas";
import { BOOK_BY_OSIS, BOOKS, bookSlug } from "@/lib/bible/books";
import { nameEntries, nameLinks } from "@/lib/bible/names";
import { isVisible } from "@/lib/content/load";
import { eraDoor, eraDoorIds } from "@/lib/content/era-door";
import { visiblePaths } from "@/lib/content/paths";
import type { ImageModel, PortraitAsset } from "@/lib/content/schema";
import {
  getContent,
  visibleBooks,
  visibleDives,
} from "@/lib/content/site-content";
import { glossaryEntries } from "@/lib/glossary";
import { allScenes, eraSceneId } from "@/lib/scenes";
import { spineArt } from "@/lib/spine-sketch";
import type { SpeechFile } from "@/lib/speech-tags";
import { bookSketchSrc, eraSketchSrc } from "@/components/myrtle/era-sketch";
import { ERAS, type EraId } from "@/lib/story";

export const MODELS: Record<
  ImageModel,
  { name: string; id: string; about: string }
> = {
  pro: {
    name: "Nano Banana Pro",
    id: "gemini-3-pro-image-preview",
    about: "Finished paintings, at about $0.13 an image.",
  },
  flash: {
    name: "Gemini Flash",
    id: "gemini-3.1-flash-image-preview",
    about: "Unfinished sketches with no faces, at a few cents an image.",
  },
};

/**
 * The wide scenes at the foot of a chapter and the Atlas
 * (public/art/atlas/band-*.webp), by section: the creation days and the
 * great moments were painted with Pro, one each; the rooms, places and seas
 * with Flash, three each (from the generation log, 2026-12-08).
 */
export const BAND_MODEL = {
  moments: "pro",
  rooms: "flash",
  places: "flash",
} as const satisfies Record<string, ImageModel>;

/** The sketches in public/art/covers/sketch: all made with Flash. */
export const SKETCH_MODEL = {
  eras: "flash",
  doors: "flash",
  stops: "flash",
  dives: "flash",
  books: "flash",
  spines: "flash",
} as const satisfies Record<string, ImageModel>;

/** God's mark, the hand (public/art/marks/god-hand.webp): made with Pro. */
export const GOD_MARK_MODEL: ImageModel = "pro";

/** One place an image shows: a link where there is a page for it. */
export type ArtUse = { label: string; href?: string };
/** Many places of one sort, counted, with a few to try. */
export type ArtCount = { text: string; examples: ArtUse[] };
export type ArtUses = { links: ArtUse[]; counts: ArtCount[] };

const chapterHref = (osis: string, chapter: number, verse?: number) => {
  const book = BOOK_BY_OSIS.get(osis);
  return book
    ? `${bibleHref(book.osis, chapter)}${verse ? `#bsb-v${verse}` : ""}`
    : undefined;
};
const chapterLabel = (osis: string, chapter: number) =>
  `${BOOK_BY_OSIS.get(osis)?.name ?? osis} ${chapter}`;

/** How many examples to list after a count. */
const EXAMPLES = 6;

type Tally = Map<string, { n: number; examples: ArtUse[] }>;
function add(tally: Tally, key: string, example: ArtUse) {
  const t = tally.get(key) ?? { n: 0, examples: [] };
  t.n++;
  if (t.examples.length < EXAMPLES) t.examples.push(example);
  tally.set(key, t);
}

/**
 * The names in the Bible text with no picture of their own, by the stand-in
 * that shows on their hover card (lib/content/bible-chapter.ts viewFor):
 * every index name except our own visible people and places, which show
 * their own.
 */
function nameTally(): Tally {
  const links = nameLinks();
  const own = new Set(
    getContent()
      .entities.filter(
        (e) => isVisible(e) && (e.kind === "person" || e.kind === "place"),
      )
      .flatMap((e) => links[e.id] ?? []),
  );
  const tally: Tally = new Map();
  for (const e of nameEntries().values()) {
    if (own.has(e.id) || e.id === "lord") continue;
    const id = namePortrait(e);
    if (!id) continue;
    const [osis, ch] = (e.first ?? "").split(".");
    const chapter = Number(ch);
    add(tally, id, {
      label: chapter ? `${e.name} (${chapterLabel(osis, chapter)})` : e.name,
      href: chapter ? chapterHref(osis, chapter) : undefined,
    });
  }
  return tally;
}

/**
 * The speakers named only by a label in the tagged dialogue
 * (content/speech), by the stand-in the reader shows for them
 * (lib/content/bible-chapter.ts chapterSpeech).
 */
function speakerTally(): Tally {
  const tally: Tally = new Map();
  const root = join(process.cwd(), "content/speech");
  for (const book of getContent().books) {
    const dir = join(root, book.id);
    if (!existsSync(dir)) continue;
    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => Number(f.replace(".json", "")))
      .sort((a, b) => a - b);
    for (const chapter of files) {
      const file = JSON.parse(
        readFileSync(join(dir, `${chapter}.json`), "utf8"),
      ) as SpeechFile;
      for (const q of file.quotes) {
        if (q.who || !q.label) continue;
        const id = speakerPortrait(q.label, book.osis);
        if (!id) continue;
        add(tally, id, {
          label: `${q.label} (${chapterLabel(book.osis, chapter)})`,
          href: chapterHref(book.osis, chapter, q.from[0]),
        });
      }
    }
  }
  return tally;
}

/** The theme sketches on the home page's welcome card (app/(site)/page.tsx). */
const HOME_SKETCHES = new Set([
  "placeholder-theme-promise",
  "placeholder-theme-discipleship",
  "placeholder-theme-nations",
]);

/** Where each portrait and stand-in medallion shows, by its id. */
export function portraitUses(): Map<string, ArtUses> {
  const out = new Map<string, ArtUses>();
  const of = (id: string) => {
    let u = out.get(id);
    if (!u) out.set(id, (u = { links: [], counts: [] }));
    return u;
  };
  const portraits = allPortraits();

  // the glossary: our people, places, objects and themes, and the Then & Now
  // words, each with its own page
  for (const g of glossaryEntries())
    if (g.portrait)
      of(g.portrait).links.push({
        label: `${g.name}, in the glossary`,
        href: g.more,
      });
  // deep dives, by their subject's portrait
  const entities = getContent().entities;
  for (const d of visibleDives()) {
    const [kind, id] = d.entity.split(":");
    const e = entities.find((x) => x.kind === kind && x.id === id);
    if (e?.portrait)
      of(e.portrait).links.push({
        label: `The ${e.name} deep dive`,
        href: `/deep-dives/${d.id}`,
      });
  }
  // the Journey's stations without a painting show their era's setting
  for (const s of getContent().stations) {
    const id = s.portrait ?? standIn(ERA_PLACE[s.era]);
    if (id)
      of(id).links.push({
        label: `${s.place}, a stop on the Journey`,
        href: "/journey",
      });
  }
  // the Atlas stands its place sketches in its paper scene
  for (const id of Object.values(atlasSketches()))
    of(id).links.push({
      label: "Places of this kind on the Atlas",
      href: "/atlas",
    });

  for (const p of portraits) {
    const id = p.id;
    if (id.startsWith("placeholder-theme-")) {
      of(id).links.push({ label: "Themes on the Read page", href: "/read" });
      if (HOME_SKETCHES.has(id))
        of(id).links.push({
          label: "The welcome card on the home page",
          href: "/",
        });
    }
    if (id.startsWith("placeholder-canon-"))
      of(id).links.push({
        label: "How the Bible came to be, on the Read page",
        href: "/read",
      });
    if (id.startsWith("placeholder-hub-"))
      of(id).links.push({
        label: "A row on the Journey page",
        href: "/journey",
      });
    // a life-stage portrait shows beside its person's name in its passages
    for (const s of p.stages ?? []) {
      const book = BOOK_BY_OSIS.get(s.book)?.name ?? s.book;
      const range =
        s.from[0] === s.to[0]
          ? `${s.from[0]}:${s.from[1]}-${s.to[1]}`
          : `${s.from[0]}:${s.from[1]} to ${s.to[0]}:${s.to[1]}`;
      of(id).links.push({
        label: `Beside ${nameOfPortrait({ ...p, id: "" })}'s name and words in ${book} ${range}`,
        href: chapterHref(s.book, s.from[0], s.from[1]),
      });
    }
    // a painting's stand-in shows in its place when AI art is set to sketches
    const twin = p.standIn && standIn(p.standIn);
    if (twin)
      of(twin).links.push({
        label: `In place of the ${nameOfPortrait(p)} painting, with AI art set to sketches`,
        href: `#${p.id}`,
      });
  }

  for (const [id, t] of nameTally())
    of(id).counts.push({
      text: `${t.n} ${t.n === 1 ? "name" : "names"} in the Bible text with no picture of their own, on the card that opens from the name`,
      examples: t.examples,
    });
  for (const [id, t] of speakerTally())
    of(id).counts.push({
      text: `${t.n} ${t.n === 1 ? "speaker" : "speakers"} named only by a label, beside their words`,
      examples: t.examples,
    });
  return out;
}

/** A portrait's subject, or a stand-in's kind in plain words. */
export function nameOfPortrait(p: PortraitAsset): string {
  // a named sketch is a stand-in by its look, but has a subject
  if (p.likeness) return p.likeness.name;
  if (!p.placeholder || p.id.startsWith("sketch-")) {
    const [kind, id] = p.entity.split(":");
    const name =
      getContent().entities.find((e) => e.kind === kind && e.id === id)?.name ??
      id;
    const stage = /^stage-[a-z]+-(.+)$/.exec(p.id)?.[1];
    return stage ? `${name}, ${STAGE_NAMES[stage] ?? stage}` : name;
  }
  const kind = p.id.replace(/^placeholder-/, "");
  const theme = /^theme-(.+)$/.exec(kind)?.[1];
  if (theme) {
    const e = getContent().entities.find(
      (x) => x.kind === "theme" && x.id === theme,
    );
    if (e) return e.name;
  }
  return (
    STAND_IN_NAMES[kind] ??
    capital(
      kind
        .replace(/^(theme|canon|hub|group|place|artifact)-/, "")
        .replace(/-first-century$/, ", first century")
        .replace(/-patriarchs$/, ", time of the patriarchs")
        .replace(/-/g, " "),
    )
  );
}
/** The life stages a stage portrait's id ends with, in plain words. */
const STAGE_NAMES: Record<string, string> = {
  eden: "in Eden",
  after: "after Eden",
  young: "young",
  old: "old",
  youth: "the shepherd boy",
  boy: "the boy",
  baby: "the baby",
  prince: "prince of Egypt",
  vizier: "Pharaoh's second",
};
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Kinds whose plain words need help. */
const STAND_IN_NAMES: Record<string, string> = {
  "canon-told-aloud": "Told aloud",
  "canon-written-down": "Written down",
  "canon-greek": "Put into Greek",
  "canon-canon": "The 27 books listed",
  "canon-masoretes": "Copied with care",
  "canon-printed": "Printed",
  "canon-kjv": "The King James Version",
  "canon-scrolls": "The Dead Sea Scrolls found",
  "canon-today": "Your translation",
  "place-patriarchs": "A place in the time of the patriarchs",
  "place-israel": "A place in Israel",
  "place-exile": "A place in the exile",
  "place-roman": "A place in the Roman world",
  "place-egyptian-small": "A village in Egypt",
  "place-egyptian-medium": "A town in Egypt",
  "place-egyptian-large": "A city in Egypt",
  "place-levant-small": "A village in Israel and its neighbours",
  "place-levant-medium": "A town in Israel and its neighbours",
  "place-levant-large": "A city in Israel and its neighbours",
  "place-greco-roman-small": "A village in the Greek and Roman world",
  "place-greco-roman-medium": "A town in the Greek and Roman world",
  "place-greco-roman-large": "A city in the Greek and Roman world",
  "place-mesopotamian-small": "A village in Mesopotamia",
  "place-mesopotamian-medium": "A town in Mesopotamia",
  "place-mesopotamian-large": "A city in Mesopotamia",
  "place-desert": "The wilderness",
  "place-camp": "A camp of tents",
  "place-water": "Open water",
  "place-river": "A river",
  "place-spring": "A spring",
  "place-plain": "Open country",
  "place-mountain": "A mountain",
  "idol-canaanite": "A Canaanite idol",
  "idol-greco-roman": "A Greek or Roman idol",
  "unclean-spirit": "An unclean spirit",
  "heavenly-creature": "A heavenly creature",
  "city-woman": "A woman of the city",
  "soldier-roman": "A Roman soldier",
  "priest-first-century": "A priest, first century",
  adversary: "The Adversary",
};

/** Where each hero scene (content/art/scenes.json) shows, by its id. */
export function heroSceneUses(): Map<string, ArtUse[]> {
  const out = new Map<string, ArtUse[]>();
  const push = (id: string | undefined, use: ArtUse) => {
    if (id) out.set(id, [...(out.get(id) ?? []), use]);
  };
  const scenes = allScenes();
  const { opening } = sceneManifest();
  for (const id of opening)
    push(id, { label: "The opening pictures on the home page", href: "/" });
  // the home page's three door cards (components/home/door-previews.tsx)
  push("scene-door-read", {
    label: "The Read card on the home page",
    href: "/",
  });
  push("scene-door-atlas", {
    label: "The Atlas card on the home page",
    href: "/",
  });
  push("scene-door-paths", {
    label: "The Paths card on the home page",
    href: "/",
  });
  // a chapter's panel shows the first scene whose verses touch it
  // (lib/content/chapter-links.ts)
  const claimed = new Set<string>();
  for (const s of scenes)
    for (const ref of s.refs) {
      const m = /^(.+) (\d+)(?::|$)/.exec(ref);
      const book = m && BOOKS.find((b) => b.name === m[1]);
      if (!book) continue;
      const key = `${book.osis} ${m[2]}`;
      if (claimed.has(key)) continue;
      claimed.add(key);
      push(s.id, {
        label: `The ${chapterLabel(book.osis, Number(m[2]))} panel`,
        href: chapterHref(book.osis, Number(m[2])),
      });
    }
  for (const p of visiblePaths()) {
    if (p.scene)
      push(p.scene, { label: `The ${p.title} path card`, href: "/paths" });
    for (const s of p.sessions)
      push(eraSceneId(s.era), {
        label: `${s.title}, a session of ${p.title}`,
        href: `/path/${s.id}`,
      });
  }
  for (const d of visibleDives()) {
    const text = JSON.stringify(d);
    for (const s of scenes)
      if (text.includes(`"${s.id}"`))
        push(s.id, {
          label: `The ${d.id} deep dive`,
          href: `/deep-dives/${d.id}`,
        });
  }
  return out;
}
function sceneManifest(): { opening: string[] } {
  return JSON.parse(
    readFileSync(join(process.cwd(), "content/art/scenes.json"), "utf8"),
  );
}

/** A sketch in public/art/covers/sketch and the pages it is drawn on. */
export type SketchArt = {
  id: string;
  name: string;
  src: string;
  uses: ArtUse[];
};

/** The era sketches and the books' own, each with where it shows. */
export function coverSketches(): {
  eras: SketchArt[];
  doors: SketchArt[];
  stops: SketchArt[];
  dives: SketchArt[];
  books: SketchArt[];
  spines: SketchArt[];
} {
  const dir = join(process.cwd(), "public/art/covers/sketch");
  const files = (sub: string) =>
    readdirSync(join(dir, sub))
      .filter((f) => f.endsWith(".webp"))
      .map((f) => f.replace(/\.webp$/, ""))
      .sort();
  const uses = new Map<string, ArtUse[]>();
  const push = (src: string, use: ArtUse) =>
    uses.set(src, [...(uses.get(src) ?? []), use]);

  const books = visibleBooks();
  // the top of each book's page and its key ideas' pages: its own, else its
  // era's (components/myrtle/era-sketch.tsx)
  for (const b of books)
    push(bookSketchSrc(b.id), {
      label: `The ${b.title} page`,
      href: `/read/${b.id}`,
    });
  // each era's front door
  for (const era of eraDoorIds()) {
    const door = eraDoor(era);
    if (door?.hero?.src)
      push(door.hero.src, {
        label: `The ${door.title} front door`,
        href: `/eras/${era}`,
      });
  }
  // the welcome and award cards wash their era's sketch in behind them
  for (const e of ERAS)
    push(eraSketchSrc(e.id), {
      label: `Award cards in the ${e.label} era`,
    });

  const eraNames: Record<string, string> = {
    wilderness: "The wilderness",
    "hill-town": "A hill town",
    kingdom: "The kingdom",
    wisdom: "Hills and vines",
    prophets: "The prophets",
    exile: "The exile",
    galilee: "Galilee",
    letters: "The letters",
  };
  const eras = files("").map((id) => {
    const src = `/art/covers/sketch/${id}.webp`;
    return {
      id,
      name: eraNames[id] ?? capital(id),
      src,
      uses: uses.get(src) ?? [],
    };
  });
  const bookArt = files("books").map((id) => {
    const src = `/art/covers/sketch/books/${id}.webp`;
    const book = BOOKS.find((b) => bookSlug(b) === id);
    return {
      id,
      name: book?.name ?? capital(id),
      src,
      uses: uses.get(src) ?? [],
    };
  });

  // the Read shelf's bindings (components/myrtle/bookshelf.tsx)
  const written = new Set(books.map((b) => b.osis));
  const shelf = new Map<string, string[]>();
  for (const b of BOOKS) {
    const art = spineArt(b.osis, written.has(b.osis));
    shelf.set(art, [...(shelf.get(art) ?? []), b.name]);
  }
  const spines = files("spines").map((id) => {
    const on = shelf.get(id) ?? [];
    return {
      id,
      name: `${id.startsWith("dark") ? "Dark leather" : "Pale linen"} binding ${id.slice(-1)}`,
      src: `/art/covers/sketch/spines/${id}.webp`,
      uses: on.length
        ? [
            {
              label: `${on.length} ${on.length === 1 ? "book" : "books"} on the Read shelf: ${on.join(", ")}`,
              href: "/read",
            },
          ]
        : [],
    };
  });
  // the era front doors' wide covers (content/era-doors.json, 2026-12-12)
  const doors = files("era").map((id) => {
    const src = `/art/covers/sketch/era/${id}.webp`;
    return {
      id,
      name: eraDoor(id as EraId)?.title ?? capital(id),
      src,
      uses: uses.get(src) ?? [],
    };
  });

  // each path stop's own sketch, at the head of its session (content/paths)
  const pathDir = join(process.cwd(), "content/paths");
  const stops: SketchArt[] = readdirSync(pathDir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .flatMap((f) => {
      const path = JSON.parse(readFileSync(join(pathDir, f), "utf8")) as {
        title: string;
        sessions: { id: string; title: string; sketch?: { src: string } }[];
      };
      return path.sessions.flatMap((s) =>
        s.sketch
          ? [
              {
                id: s.id,
                name: s.title,
                src: s.sketch.src,
                uses: [
                  { label: `${path.title}: ${s.title}`, href: `/path/${s.id}` },
                ],
              },
            ]
          : [],
      );
    });

  // each deep dive's sketches (moses-dive-art): a Path stop's sketch it
  // borrows is listed on the stop, with the dive as one more place it shows
  const diveDir = join(process.cwd(), "content/deep-dives");
  const dives: SketchArt[] = [];
  for (const f of readdirSync(diveDir)
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    const dive = JSON.parse(readFileSync(join(diveDir, f), "utf8")) as {
      id: string;
      hero: DiveSketchSlot;
      sittings?: {
        id: string;
        title: string;
        hero: DiveSketchSlot;
        sections: string[];
      }[];
      sections: {
        id: string;
        title: string;
        art?: DiveSketchSlot;
        inserts?: { art?: DiveSketchSlot; items?: { art: DiveSketchSlot }[] }[];
      }[];
    };
    const at = (part?: string) =>
      `/deep-dives/${dive.id}${part ? `/${part}` : ""}`;
    // a section reads on its sitting's page
    const sittingOf = (section: string) =>
      dive.sittings?.find((s) => s.sections.includes(section));
    const slots: { art?: DiveSketchSlot; label: string; href: string }[] = [
      {
        art: dive.hero,
        label: `The ${capital(dive.id)} deep dive`,
        href: at(),
      },
      ...(dive.sittings ?? []).map((s) => ({
        art: s.hero,
        label: `${capital(dive.id)} deep dive: ${s.title}`,
        href: at(s.id),
      })),
      ...dive.sections.flatMap((s) =>
        // the section's banner, its figures and its galleries' pictures
        [
          s.art,
          ...(s.inserts ?? []).flatMap((i) => [
            i.art,
            ...(i.items ?? []).map((x) => x.art),
          ]),
        ].map((art) => ({
          art,
          label: `${capital(dive.id)} deep dive: ${s.title}`,
          href: `${at(sittingOf(s.id)?.id)}#${s.id}`,
        })),
      ),
    ];
    for (const { art, label, href } of slots) {
      if (!art?.sketch) continue;
      const use = { label, href };
      const stop = stops.find((x) => x.src === art.sketch!.src);
      if (stop) stop.uses.push(use);
      else
        dives.push({
          // "/art/dives/moses/sketch/seder.webp" → "dive-moses-seder"
          id: `dive-${dive.id}-${art.sketch.src.replace(/^.*\/|\.webp$/g, "")}`,
          name: capital(
            art.sketch.alt.replace(/^A sketch of /, "").replace(/\.$/, ""),
          ),
          src: art.sketch.src,
          uses: [use],
        });
    }
  }

  return { eras, doors, stops, dives, books: bookArt, spines };
}

/** The rooms of Beyond, each drawn in layers (beyond-room-sample): its pieces. */
const ROOM_PIECES: Record<string, string> = {
  wall: "The back wall",
  "way-out": "The way out",
  chain: "The soldier and the chain",
  door: "The door, and who came",
  question: "The guests with a question",
  "shut-door": "The next room’s door",
  jars: "Storage jars",
  lamp: "A hanging lamp",
  "tent-cloth": "Tent cloth, half sewn",
};
export const ROOM_MODEL: ImageModel = "flash";
export const ROOM_SKETCHES: SketchArt[] = Object.entries(ROOM_PIECES).map(
  ([id, name]) => ({
    id: `room-rented-house-${id}`,
    name,
    src: `/art/beyond/rooms/rented-house/${id}.webp`,
    // no link while the room is a dev page (page.dev.tsx)
    uses: [{ label: "Paul’s rented house, a room not open yet" }],
  }),
);

type DiveSketchSlot = { sketch?: { src: string; alt: string } };

/** Where God's mark shows (components/myrtle/god-mark.tsx). */
/** The blank red wax the gold Scholar seal is pressed into (Flash, 2026-12-10). */
export const WAX_SEAL_MODEL: ImageModel = "flash";
export const WAX_SEALS = [1, 2, 3].map((n) => `/art/seals/wax-red-${n}.webp`);
export const WAX_SEAL_USES: ArtUse[] = [
  {
    label: "A gold seal, a book test with every answer right",
    href: "/journey/books",
  },
  { label: "At the end of a book's last chapter, and when a seal is won" },
];

export const GOD_MARK_USES: ArtUse[] = [
  { label: "Where God speaks, in the chapter panel", href: "/bible/genesis/1" },
  { label: "Where God speaks, in Follow along and Read along" },
  { label: "God's words on the Atlas", href: "/atlas" },
];
