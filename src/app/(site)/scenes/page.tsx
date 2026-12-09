import type { Metadata } from "next";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { BOOK_BY_OSIS, bookSlug } from "@/lib/bible/books";
import { sceneUses } from "@/lib/content/chapter-scenes";
import {
  BAND_VERSIONS,
  CREATION,
  INTERIORS,
  SCENE_BANDS,
  STORIES,
} from "@/lib/scene-kind";

export const metadata: Metadata = {
  title: "Painted scenes",
  description:
    "Every painted scene that rises at the foot of a chapter and of the Atlas while it is read, and the chapters and verses where each one shows.",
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
 * Every painted scene (Rob, 2026-12-08: "maybe we should build a gallery
 * page for it like our sources, sounds and music pages ... to say where and
 * when they are used"): its paintings, and each chapter and verses it shows
 * under, on the chapter page and on the Atlas while the chapter is read.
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
            href: `/bible/${bookSlug(book)}/${chapter}#v${from}`,
            book: book.name,
            chapter,
            chapterHref: `/bible/${bookSlug(book)}/${chapter}`,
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
  const count = moments.length + rooms.length + places.length;
  const paintings = [...moments, ...rooms, ...places].reduce(
    (n, s) => n + s.bands.length,
    0,
  );

  return (
    <article className="max-w-4xl space-y-14 py-6 pb-16">
      <header>
        <h1 className="font-reading text-4xl font-medium">Painted scenes</h1>
        <p className="mt-4 font-reading text-xl text-ink-muted">
          As a chapter is read, a painted scene rises at the foot of the page
          and of the Atlas: the place the verse names, the room it happens in,
          or one of the great moments with a painting of its own. Here is each
          one, and the chapters and verses where it shows.
        </p>
        <p className="mt-4 font-ui text-sm text-ink-muted">
          {count} scenes in {paintings} paintings. They were made for Myrtle
          with an AI image model from our own written briefs, and each was
          picked by hand. God is never shown as a figure; people are small and
          far off. Some places are painted three times, so neighbouring chapters
          can look different.
        </p>
      </header>
      <Section
        title="Great moments"
        note="One painting each, set by the verse."
        scenes={moments}
      />
      <Section
        title="Rooms and courts"
        note="For stretches of a chapter set indoors."
        scenes={rooms}
      />
      <Section
        title="Places and seas"
        note="For the place a verse names, by its kind and region, and for the sea while its sound plays."
        scenes={places}
      />
    </article>
  );
}

function Section({
  title,
  note,
  scenes,
}: {
  title: string;
  note: string;
  scenes: { kind: string; name: string; bands: string[]; where: Use[] }[];
}) {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-reading text-2xl font-medium">{title}</h2>
        <p className="mt-1 font-ui text-sm text-ink-muted">{note}</p>
      </div>
      <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
        {scenes.map((s) => (
          <li key={s.kind} id={s.kind} className="scroll-mt-24">
            <div
              className={
                s.bands.length > 1 ? "grid grid-cols-3 gap-1" : undefined
              }
            >
              {s.bands.map((b) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={b}
                  src={`/art/atlas/band-${b}.webp`}
                  alt=""
                  loading="lazy"
                  width={1584}
                  height={672}
                  // the painted strip along the foot, not the bare paper above it
                  className={cn(
                    "w-full object-cover object-bottom mix-blend-multiply",
                    s.bands.length > 1 ? "aspect-[3/2]" : "aspect-[3/1]",
                  )}
                />
              ))}
            </div>
            <h3 className="mt-2 font-reading text-lg font-medium">{s.name}</h3>
            <Where uses={s.where} />
          </li>
        ))}
      </ul>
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
