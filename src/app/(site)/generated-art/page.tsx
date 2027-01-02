import type { PortraitAsset } from "@/lib/content/schema";
import { bibleHref } from "@/lib/bible/bible-href";
import type { Metadata } from "next";
import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import type { ReactNode } from "react";
import { Portrait } from "@/components/myrtle/portrait";
import { OpenOnHash } from "@/components/myrtle/open-on-hash";
import { ScenePreview } from "@/components/myrtle/scene-preview";
import {
  allPortraits,
  portraitShelf,
  speakingPoses,
  type PortraitShelf,
} from "@/lib/art";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import { sceneUses } from "@/lib/content/chapter-scenes";
import type { ImageModel } from "@/lib/content/schema";
import { getContent } from "@/lib/content/site-content";
import {
  BAND_MODEL,
  coverSketches,
  GOD_MARK_MODEL,
  GOD_MARK_USES,
  WAX_SEAL_MODEL,
  WAX_SEAL_USES,
  WAX_SEALS,
  heroSceneUses,
  MODELS,
  nameOfPortrait,
  portraitUses,
  ROOM_MODEL,
  ROOM_SKETCHES,
  SKETCH_MODEL,
  type ArtUse,
  type ArtUses,
  type SketchArt,
} from "@/lib/generated-art";
import {
  BAND_VERSIONS,
  CREATION,
  INTERIORS,
  SCENE_BANDS,
  STORIES,
} from "@/lib/scene-kind";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { licenceUrl } from "@/lib/credit";

export const metadata: Metadata = {
  title: "Generated art",
  description:
    "Every picture on Myrtle made with an AI image model, sorted by the model that made it, with the pages where each one shows.",
  robots: { index: false },
};

/** What each scene shows, in a few words. */
const NAMES: Record<string, string> = {
  "creation-light": "Day one: light",
  "creation-sky": "Day two: the sky and the waters",
  "creation-land": "Day three: land and plants",
  "creation-lights": "Day four: sun, moon and stars",
  "creation-creatures": "Day five: sea creatures and birds",
  "creation-animals": "Day six: the animals",
  "creation-people": "Day six: the first people",
  "creation-hand": "The making of the first man",
  "story-eden": "The Garden of Eden",
  "story-flood": "The flood",
  "story-ark-rest": "The ark at rest, and the rainbow",
  "story-babel": "The tower of Babel",
  "story-moriah": "Mount Moriah",
  "story-ladder": "Jacob's ladder",
  "story-well": "The well outside Haran",
  "story-bush": "The burning bush",
  "story-passover": "The night of the Passover",
  "story-red-sea": "Crossing the Red Sea",
  "story-sinai": "Mount Sinai in cloud and fire",
  "story-jericho": "The walls of Jericho",
  "story-elah": "The Valley of Elah",
  "story-carmel": "Fire on Mount Carmel",
  "story-furnace": "The fiery furnace",
  "story-lions": "The lions' den",
  "story-pasture": "Green pastures and still waters",
  "story-bethlehem": "The shepherds' fields at Bethlehem",
  "story-jordan": "The baptism in the Jordan",
  "story-galilee": "The Sea of Galilee at dawn",
  "story-mount": "The Sermon on the Mount",
  "story-entry": "The road into Jerusalem",
  "story-gethsemane": "The garden of Gethsemane",
  "story-golgotha": "Golgotha",
  "story-tomb": "The empty tomb",
  "story-pentecost": "Pentecost",
  "story-damascus": "The road to Damascus",
  "story-shipwreck": "The shipwreck at Malta",
  "story-new-jerusalem": "The new Jerusalem",
  "interior-tent": "Inside a tent",
  "interior-house": "Inside a house",
  "interior-upper-room": "The upper room",
  "interior-tabernacle": "The tabernacle",
  "interior-temple-solomon": "Solomon's temple",
  "interior-temple-herod": "Herod's temple",
  "interior-synagogue": "A synagogue",
  "interior-egyptian-court": "An Egyptian court",
  "interior-palace": "A palace",
  "interior-prison": "A prison",
  "place-camp": "A camp of tents",
  "place-water": "The calm sea",
  "place-river": "A river",
  "place-spring": "A spring",
  "place-plain": "Open country",
  "place-mountain": "A mountain",
  "place-desert": "The wilderness",
  "sea-storm": "A storm at sea",
  "sea-deep": "The deep",
};
const REGION: Record<string, string> = {
  levant: "Israel and its neighbours",
  "greco-roman": "the Greek and Roman world",
  mesopotamian: "Mesopotamia",
  egyptian: "Egypt",
};
const SIZE: Record<string, string> = {
  small: "A village",
  medium: "A town",
  large: "A city",
};
function nameOf(kind: string) {
  const town = /^place-(.+)-(small|medium|large)$/.exec(kind);
  return town
    ? `${SIZE[town[2]]} in ${REGION[town[1]]}`
    : (NAMES[kind] ?? kind);
}

type Use = {
  label: string;
  href: string;
  book: string;
  chapter: number;
  chapterHref: string;
};

/**
 * Every AI-generated picture on the site (Rob, 2026-12-09: "extend the
 * painted scenes page to cover all generated art and called it generated
 * art, and categorize it by model" and "like the painted scenes, include the
 * usages of them"): by the model that made it, then by kind, each with the
 * pages where it shows. Grew from the painted scenes page (Rob, 2026-12-08:
 * "a gallery page for it like our sources, sounds and music pages ... to say
 * where and when they are used"), whose #scene anchors it keeps.
 */
export default async function Page() {
  const uses = await sceneUses();
  const once = new Set<string>([...CREATION, ...STORIES]);
  const scene = (kind: string) => {
    const bands = once.has(kind)
      ? [`${kind}-1`]
      : Array.from({ length: BAND_VERSIONS }, (_, i) => `${kind}-${i + 1}`);
    const where: Use[] = bands
      .flatMap((b) => uses[b] ?? [])
      .sort(
        (a, b) =>
          [...BOOK_BY_OSIS.keys()].indexOf(a.osis) -
            [...BOOK_BY_OSIS.keys()].indexOf(b.osis) ||
          a.chapter - b.chapter ||
          a.from - b.from,
      )
      .flatMap(({ osis, chapter, from, to }) => {
        const book = BOOK_BY_OSIS.get(osis);
        if (!book) return [];
        const verses = from === to ? `${from}` : `${from}–${to}`;
        return [
          {
            label: `${book.name} ${chapter}:${verses}`,
            href: `${bibleHref(book.osis, chapter)}#bsb-v${from}`,
            book: book.name,
            chapter,
            chapterHref: bibleHref(book.osis, chapter),
          },
        ];
      });
    return { kind, name: nameOf(kind), bands, where };
  };
  const moments = [...CREATION, ...STORIES].map(scene);
  const rooms = INTERIORS.map(scene);
  const places = [...SCENE_BANDS]
    .filter(
      (k) => !once.has(k) && !(INTERIORS as readonly string[]).includes(k),
    )
    .map(scene);
  const painted = (list: { bands: string[] }[]) =>
    list.reduce((n, s) => n + s.bands.length, 0);

  // the portraits and stand-in medallions (content/art/portraits.json)
  const portraitWhere = portraitUses();
  const portraits = allPortraits();
  // the section each sits in is portraitShelf's call, which validate checks
  const by = (shelf: PortraitShelf) =>
    portraits
      .filter((p) => portraitShelf(p) === shelf)
      .map((p) => ({
        id: p.id,
        name: nameOfPortrait(p),
        draft: p.review !== "approved",
        likeness: p.likeness,
        uses: portraitWhere.get(p.id) ?? { links: [], counts: [] },
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  const named = by("portraits");
  const proStandIns = by("pro-stand-ins");
  const people = by("people");
  const namedSketches = by("named-sketches");
  const likenesses = by("likenesses");
  const stages = by("stages");
  const poses = speakingPoses()
    .map(({ pose, of }) => ({
      id: pose.id,
      name: `${nameOfPortrait(of)}, speaking`,
      draft: pose.review !== "approved",
      uses: portraitWhere.get(of.id) ?? { links: [], counts: [] },
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const placeSketches = by("place");
  const themes = by("theme");
  const canon = by("canon");
  const hubs = by("hub");

  // the hero scenes (content/art/scenes.json)
  const heroWhere = heroSceneUses();
  const heroes = getContent()
    .scenes.filter((s) => !s.retired)
    .map((s) => ({
      id: s.id,
      name: s.title,
      src: `/art/scenes/${s.id}.webp`,
      model: s.model,
      draft: s.review !== "approved",
      uses: heroWhere.get(s.id) ?? [],
    }));
  const sketches = coverSketches();

  const heroGroup = (model: ImageModel) =>
    heroes.filter((h) => h.model === model);
  // each kind, under the model recorded for it, with how many images it has
  const groups: { model: ImageModel; images: number; node: ReactNode }[] = [
    {
      model: "pro",
      images: named.length,
      node: (
        <Group
          id="pro-portraits"
          title="Portraits"
          note="The main people and places of the story, painted in full."
        >
          <Medallions items={named} />
        </Group>
      ),
    },
    {
      model: "pro",
      images: proStandIns.length,
      node: (
        <Group
          id="pro-stand-ins"
          title="Stand-in medallions"
          note="Faceless figures for anyone with no portrait of their own: men, women and children of each time, peoples, places and things."
        >
          <Medallions items={proStandIns} />
        </Group>
      ),
    },
    ...(["pro", "flash"] as const).map((model) => ({
      model,
      images: heroGroup(model).length,
      node: (
        <Group
          id={`${model}-scenes`}
          title="Scenes for pages"
          note="Wide paintings for the home page, the chapter panels, paths and deep dives."
        >
          <Pictures
            items={heroGroup(model)}
            thumb="aspect-video object-center"
            size={[1376, 768]}
          />
        </Group>
      ),
    })),
    {
      model: BAND_MODEL.moments,
      images: painted(moments),
      node: (
        <BandSection
          id="great-moments"
          title="Great moments"
          note="One painting each, set by the verse, at the foot of a chapter and of the Atlas while it is read. People are small and far off."
          scenes={moments}
        />
      ),
    },
    {
      model: GOD_MARK_MODEL,
      images: 1,
      node: (
        <Group
          id="god-mark"
          title="God's mark"
          note="A hand of light, shown where God speaks. It stands for God and is never a figure."
        >
          <ul>
            <li id="god-hand" className="flex scroll-mt-24 gap-4">
              <Image
                src="/art/marks/god-hand.webp"
                alt=""
                width={72}
                height={72}
                className="size-18 shrink-0 rounded-full"
              />
              <div className="min-w-0">
                <h4 className="font-reading text-lg font-medium">The hand</h4>
                <Uses uses={{ links: GOD_MARK_USES, counts: [] }} />
              </div>
            </li>
          </ul>
        </Group>
      ),
    },
    {
      model: WAX_SEAL_MODEL,
      images: WAX_SEALS.length,
      node: (
        <Group
          id="wax-seals"
          title="Wax for seals"
          note="Blank red sealing wax, three of them. The gold Scholar seal for a book is pressed into one."
        >
          <ul>
            <li id="wax-red" className="flex scroll-mt-24 flex-wrap gap-4">
              {WAX_SEALS.map((src) => (
                <Image
                  key={src}
                  src={src}
                  alt=""
                  width={72}
                  height={72}
                  className="size-18 shrink-0"
                />
              ))}
              <div className="min-w-0">
                <h4 className="font-reading text-lg font-medium">Red wax</h4>
                <Uses uses={{ links: WAX_SEAL_USES, counts: [] }} />
              </div>
            </li>
          </ul>
        </Group>
      ),
    },
    {
      model: BAND_MODEL.rooms,
      images: painted(rooms),
      node: (
        <BandSection
          id="rooms-and-courts"
          title="Rooms and courts"
          note="For stretches of a chapter set indoors. Each is painted three times, so neighbouring chapters can look different."
          scenes={rooms}
        />
      ),
    },
    {
      model: BAND_MODEL.places,
      images: painted(places),
      node: (
        <BandSection
          id="places-and-seas"
          title="Places and seas"
          note="For the place a verse names, by its kind and region, and for the sea while its sound plays. Each is painted three times."
          scenes={places}
        />
      ),
    },
    {
      model: "flash",
      images: people.length,
      node: (
        <Group
          id="flash-people"
          title="People, beings and groups"
          note="Stand-ins for callings, peoples, crowds and heavenly beings, so a name with no portrait still has a figure with no face."
        >
          <Medallions items={people} />
        </Group>
      ),
    },
    {
      model: "flash",
      images: namedSketches.length,
      node: (
        <Group
          id="flash-named-sketches"
          title="Named sketches"
          note="The main people and places drawn in the sketch style, each recognisable by dress and emblem, faceless like the rest. They stand in for the paintings when only sketches show."
        >
          <Medallions items={namedSketches} />
        </Group>
      ),
    },
    {
      model: "flash",
      images: likenesses.length,
      node: (
        <Group
          id="flash-likenesses"
          title="Real faces"
          note="People whose face survives from their own lifetime, or a close copy: the sketch takes its features from that likeness, named under it with its licence. Everyone else stays faceless."
        >
          <Medallions items={likenesses} />
        </Group>
      ),
    },
    {
      model: "flash",
      images: stages.length,
      node: (
        <Group
          id="flash-stages"
          title="Life stages"
          note="One person at different times of life, faceless like the stand-ins: Moses the prince and Moses at 120, Jesus as a baby and at twelve. The reader shows the stage that fits the passage; elsewhere the person's own portrait stands."
        >
          <Medallions items={stages} />
        </Group>
      ),
    },
    {
      model: "flash",
      images: poses.length,
      node: (
        <Group
          id="flash-speaking"
          title="Speaking poses"
          note="The same sketch with one hand raised and a slight lean. In Watch mode and the read-along, the medallion fades to this pose while that person speaks, then back."
        >
          <Medallions items={poses} />
        </Group>
      ),
    },
    {
      model: "flash",
      images: placeSketches.length,
      node: (
        <Group
          id="flash-places"
          title="Places"
          note="Stand-ins for places by their land and size, on cards and on the Atlas."
        >
          <Medallions items={placeSketches} />
        </Group>
      ),
    },
    {
      model: "flash",
      images: themes.length,
      node: (
        <Group
          id="flash-themes"
          title="Themes"
          note="One sketch for each big theme of the Bible."
        >
          <Medallions items={themes} />
        </Group>
      ),
    },
    {
      model: "flash",
      images: canon.length,
      node: (
        <Group
          id="flash-canon"
          title="How the Bible came to be"
          note="One sketch for each step, on the Read page."
        >
          <Medallions items={canon} />
        </Group>
      ),
    },
    {
      model: "flash",
      images: hubs.length,
      node: (
        <Group
          id="flash-journey"
          title="The Journey page"
          note="One sketch for each row of the Journey page."
        >
          <Medallions items={hubs} />
        </Group>
      ),
    },
    {
      model: SKETCH_MODEL.eras,
      images: sketches.eras.length,
      node: (
        <Group
          id="era-sketches"
          title="Era sketches"
          note="Faint behind award cards and the welcome. Some eras share one."
        >
          <Pictures
            items={sketches.eras}
            thumb="aspect-[2/3] object-center"
            size={[848, 1264]}
            cols="grid-cols-2 sm:grid-cols-4"
          />
        </Group>
      ),
    },
    {
      model: SKETCH_MODEL.doors,
      images: sketches.doors.length,
      node: (
        <Group
          id="era-door-covers"
          title="Era front door covers"
          note="The wide sketch across the top of each era's front door."
        >
          <Pictures
            items={sketches.doors}
            thumb="aspect-[21/9] object-center"
            size={[1584, 672]}
            cols="grid-cols-1 sm:grid-cols-2"
          />
        </Group>
      ),
    },
    {
      model: SKETCH_MODEL.stops,
      images: sketches.stops.length,
      node: (
        <Group
          id="path-stop-sketches"
          title="Path step sketches"
          note="One for each step on a path, at its head. With AI art off, the step's painting or its era's scene shows instead."
        >
          <Pictures
            items={sketches.stops}
            thumb="aspect-video object-center"
            size={[1376, 768]}
            cols="grid-cols-2 sm:grid-cols-3"
          />
        </Group>
      ),
    },
    {
      model: SKETCH_MODEL.dives,
      images: sketches.dives.length,
      node: (
        <Group
          id="deep-dive-sketches"
          title="Deep dive sketches"
          note="Scenes on the deep dives that no painting or photo shows: a sitting's head, a section's banner, a picture in the text. A dive also borrows Path step sketches, listed above with the dive among their places. With AI art off, the slot's painting or its hatched placeholder shows instead."
        >
          <Pictures
            items={sketches.dives}
            thumb="aspect-video object-center"
            size={[1376, 768]}
            cols="grid-cols-2 sm:grid-cols-3"
          />
        </Group>
      ),
    },
    {
      model: ROOM_MODEL,
      images: ROOM_SKETCHES.length,
      node: (
        <Group
          id="room-sketches"
          title="Room sketches"
          note="The pieces of a room you can look around in, each drawn on its own so they slide past each other. With AI art off, the room shows as a list instead."
        >
          <Pictures
            items={ROOM_SKETCHES}
            thumb="aspect-square object-contain"
            size={[1000, 1000]}
            cols="grid-cols-2 sm:grid-cols-3"
          />
        </Group>
      ),
    },
    {
      model: SKETCH_MODEL.books,
      images: sketches.books.length,
      node: (
        <Group
          id="book-sketches"
          title="Book sketches"
          note="Across the top of a book's page and its key ideas' pages."
        >
          <Pictures
            items={sketches.books}
            thumb="aspect-video object-center"
            size={[1600, 894]}
            cols="grid-cols-2 sm:grid-cols-3"
          />
        </Group>
      ),
    },
    {
      model: SKETCH_MODEL.spines,
      images: sketches.spines.length,
      node: (
        <Group
          id="book-bindings"
          title="Book bindings"
          note="The spines of the books on the Read shelf: dark leather for a book Myrtle has written, pale linen for the rest."
        >
          <Pictures
            items={sketches.spines}
            thumb="aspect-[1/4] object-center"
            size={[371, 1835]}
            cols="grid-cols-3 sm:grid-cols-6"
          />
        </Group>
      ),
    },
  ];
  const of = (model: ImageModel) =>
    groups.filter((g) => g.model === model && g.images > 0);
  const count = (model: ImageModel) =>
    of(model).reduce((n, g) => n + g.images, 0);

  return (
    <article className="max-w-4xl space-y-16 py-6 pb-16">
      <OpenOnHash />
      <header>
        <h1 className="font-reading text-4xl font-medium">Generated art</h1>
        <p className="mt-4 font-reading text-xl text-ink-muted">
          Some of the pictures on Myrtle were made with an AI image model, from
          briefs we wrote ourselves, and each one was picked by hand. Here is
          every one of them, a few from each kind first, sorted by the model
          that made it, with the pages where it shows. Paintings from museums
          and open collections are listed on the{" "}
          <Link href="/sources" className="underline underline-offset-2">
            sources page
          </Link>{" "}
          instead.
        </p>
        <p className="mt-4 font-ui text-sm text-ink-muted">
          {count("pro") + count("flash")} images: {count("pro")} from{" "}
          {MODELS.pro.name} and {count("flash")} from {MODELS.flash.name}. God
          is never shown as a figure. A picture marked draft is still waiting
          for review. You can hide the AI art, or keep only the sketches, in
          Settings.
        </p>
      </header>
      {(["pro", "flash"] as const).map((model) => (
        <Model key={model} model={model} count={count(model)}>
          {of(model).map((g, i) => (
            <div key={i}>{g.node}</div>
          ))}
        </Model>
      ))}
    </article>
  );
}

/** One model's pictures, under its name. */
function Model({
  model,
  count,
  children,
}: {
  model: ImageModel;
  count: number;
  children: ReactNode;
}) {
  const m = MODELS[model];
  return (
    <section id={model} className="scroll-mt-24 space-y-12">
      <div className="border-b border-rule pb-4">
        <h2 className="font-reading text-3xl font-medium">{m.name}</h2>
        <p className="mt-1 font-ui text-sm text-ink-muted">
          {m.about} {count} images. Model{" "}
          <code className="text-xs">{m.id}</code>.
        </p>
      </div>
      {children}
    </section>
  );
}

function Group({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-6">
      <div>
        <h3 className="font-reading text-2xl font-medium">{title}</h3>
        <p className="mt-1 font-ui text-sm text-ink-muted">{note}</p>
      </div>
      {children}
    </section>
  );
}

function Draft({ draft }: { draft: boolean }) {
  return draft ? <DraftBadge className="ml-2" /> : null;
}

/**
 * A few examples, the rest folded away (Rob, 2026-12-09): the page holds
 * hundreds of pictures, and a closed fold's lazy images never load.
 */
function Fold<T>({
  items,
  shown,
  list,
}: {
  items: T[];
  shown: number;
  list: (items: T[]) => ReactNode;
}) {
  if (items.length <= shown + 2) return list(items);
  return (
    <div>
      {list(items.slice(0, shown))}
      <details className="mt-8">
        <summary className="cursor-pointer font-ui text-sm text-ink-muted">
          Show the other {items.length - shown}
        </summary>
        <div className="mt-8">{list(items.slice(shown))}</div>
      </details>
    </div>
  );
}

/** Portraits and stand-ins, each a small medallion with its uses. */
function Medallions({
  items,
}: {
  items: {
    id: string;
    name: string;
    draft: boolean;
    likeness?: PortraitAsset["likeness"];
    uses: ArtUses;
  }[];
}) {
  return <Fold items={items} shown={6} list={MedallionList} />;
}

function MedallionList(
  items: {
    id: string;
    name: string;
    draft: boolean;
    likeness?: PortraitAsset["likeness"];
    uses: ArtUses;
  }[],
) {
  return (
    <ul className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2">
      {items.map((p) => (
        <li key={p.id} id={p.id} className="flex scroll-mt-24 gap-4">
          <Portrait id={p.id} size={72} variant="bust" alt="" />
          <div className="min-w-0">
            <h4 className="font-reading text-lg font-medium">
              {p.name}
              <Draft draft={p.draft} />
            </h4>
            {p.likeness && (
              <p className="type-ui-caption text-ink-muted">
                {p.likeness.caption} (
                {p.likeness.author && <>photo: {p.likeness.author}, </>}
                <a
                  href={p.likeness.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="link-underline"
                >
                  Wikimedia Commons
                </a>
                , <Licence licence={p.likeness.licence} />)
                {p.likeness.licence.includes("BY-SA") && (
                  <>
                    . This sketch is shared under{" "}
                    <Licence licence={p.likeness.licence} /> too.
                  </>
                )}
              </p>
            )}
            <Uses uses={p.uses} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Scenes and sketches with a file of their own, each opening whole. */
function Pictures({
  items,
  thumb,
  size,
  cols = "sm:grid-cols-2",
}: {
  items: (Pick<SketchArt, "id" | "name" | "src"> & {
    draft?: boolean;
    uses: ArtUse[];
  })[];
  thumb: string;
  size: [number, number];
  cols?: string;
}) {
  return (
    <Fold
      items={items}
      shown={cols.includes("grid-cols-6") ? 6 : 4}
      list={(shown) => (
        <ul className={`grid gap-x-6 gap-y-8 ${cols}`}>
          {shown.map((s) => (
            <li key={s.id} id={s.id} className="scroll-mt-24">
              <ScenePreview
                name={s.name}
                images={[s.src]}
                thumb={thumb}
                size={size}
              />
              <h4 className="mt-2 font-reading text-lg font-medium">
                {s.name}
                <Draft draft={!!s.draft} />
              </h4>
              <Uses uses={{ links: s.uses, counts: [] }} />
            </li>
          ))}
        </ul>
      )}
    />
  );
}

/** Where a picture shows: its pages, and the many places of one sort. */
function Uses({ uses }: { uses: ArtUses }) {
  const { links, counts } = uses;
  if (!links.length && !counts.length)
    return (
      <p className="font-ui text-sm text-ink-muted">Not shown anywhere yet.</p>
    );
  const list = (
    <ul className="mt-1 space-y-0.5 font-ui text-sm">
      {links.map((u, i) => (
        <li key={i} className="text-ink-muted">
          <Place use={u} />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="space-y-2">
      {links.length > 12 ? (
        <details className="font-ui text-sm">
          <summary className="cursor-pointer text-ink-muted">
            Shows in {links.length} places
          </summary>
          {list}
        </details>
      ) : (
        links.length > 0 && list
      )}
      {counts.map((c) => (
        <p key={c.text} className="font-ui text-sm text-ink-muted">
          {c.text}, such as{" "}
          {c.examples.map((u, k) => (
            <span key={k}>
              {k > 0 && (k === c.examples.length - 1 ? " and " : ", ")}
              <Place use={u} />
            </span>
          ))}
          .
        </p>
      ))}
    </div>
  );
}

function Place({ use }: { use: ArtUse }) {
  return use.href ? (
    <Link href={use.href} className="underline-offset-2 hover:underline">
      {use.label}
    </Link>
  ) : (
    <>{use.label}</>
  );
}

function BandSection({
  id,
  title,
  note,
  scenes,
}: {
  id: string;
  title: string;
  note: string;
  scenes: { kind: string; name: string; bands: string[]; where: Use[] }[];
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-6">
      <div>
        <h3 className="font-reading text-2xl font-medium">{title}</h3>
        <p className="mt-1 font-ui text-sm text-ink-muted">{note}</p>
      </div>
      <Fold
        items={scenes}
        shown={4}
        list={(shown) => (
          <ul className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2">
            {shown.map((s) => (
              <li key={s.kind} id={s.kind} className="scroll-mt-24">
                <ScenePreview name={s.name} bands={s.bands} />
                <h4 className="mt-2 font-reading text-lg font-medium">
                  {s.name}
                </h4>
                <Where uses={s.where} />
              </li>
            ))}
          </ul>
        )}
      />
    </section>
  );
}

/** The chapters it shows under; a long list folded away. */
function Where({ uses }: { uses: Use[] }) {
  if (!uses.length)
    return (
      <p className="font-ui text-sm text-ink-muted">
        Not shown in any chapter yet.
      </p>
    );
  const links = (
    <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-ui text-sm">
      {uses.map((u) => (
        <li key={u.href + u.label}>
          <Link
            href={u.href}
            className="text-ink-muted underline-offset-2 hover:underline"
          >
            {u.label}
          </Link>
        </li>
      ))}
    </ul>
  );
  if (uses.length <= 12) return links;
  // a long list: each book once, with its chapters
  const books = new Map<string, Use[]>();
  for (const u of uses) {
    const list = books.get(u.book) ?? [];
    if (list.at(-1)?.chapter !== u.chapter) list.push(u);
    books.set(u.book, list);
  }
  return (
    <details className="font-ui text-sm">
      <summary className="cursor-pointer text-ink-muted">
        Shows in {uses.length} stretches of {books.size} books
      </summary>
      <dl className="mt-2 space-y-1">
        {[...books].map(([book, list]) => (
          <div key={book}>
            <dt className="inline font-medium">{book} </dt>
            <dd className="inline text-ink-muted">
              {list.map((u, k) => (
                <span key={u.chapter}>
                  {k > 0 && ", "}
                  <Link href={u.chapterHref} className="hover:underline">
                    {u.chapter}
                  </Link>
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/** A likeness's licence, linked to its deed when it is Creative Commons. */
function Licence({ licence }: { licence: string }) {
  const url = licenceUrl(licence);
  if (!url) return <>{licence}</>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer noopener license"
      className="link-underline"
    >
      {licence}
    </a>
  );
}
