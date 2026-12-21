import { ImageIcon, MapPin } from "lucide-react";
import { GodMark } from "@/components/myrtle/god-mark";
import Link from "@/components/myrtle/link";
import type { ReactNode } from "react";
import { ChartLocator } from "@/components/myrtle/chart-locator";
import { MapLink } from "@/components/bible/map-link";
import { MyMarks } from "@/components/bible/my-marks";
import { FollowAlong, type FollowName } from "@/components/bible/follow-along";
import { atlasBookHref } from "@/lib/atlas-href";
import { formatRef } from "@/lib/bible/reference";
import { OutsidePicture } from "@/components/myrtle/outside-picture";
import { Portrait } from "@/components/myrtle/portrait";
import { SceneVignette } from "@/components/myrtle/scene";
import type {
  CastMember,
  ChapterLink,
  ChapterLinks,
  ChapterWord,
  EchoView,
} from "@/lib/content/chapter-links";
import type { ChapterThing } from "@/lib/content/chapter-cues";
import type { CrossRef } from "@/lib/bible/xrefs";
import type { ChapterEcho } from "@/lib/content/echo-notes";
import { StrengthBadge, TagBadges } from "@/components/bible/echo-badges";
import {
  KeyIdeasHere,
  type KeyIdeaHere,
} from "@/components/bible/key-ideas-here";
import type { CatalogBook } from "@/lib/progress/rules";
import type { PassageCard } from "@/lib/progress/passage-cards";

const KIND: Record<CastMember["kind"], string> = {
  person: "Person",
  place: "Place",
  group: "People",
  being: "Spirit or god",
  other: "Word or name",
};

/** How many of a long list (a genealogy) show before "and N more". */
const SHOWN = 12;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6 first:mt-0">
      <h3 className="type-ui-heading text-ink">{title}</h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Links({ links }: { links: ChapterLink[] }) {
  return (
    <ul className="space-y-1">
      {links.map((l) => (
        <li
          key={l.href}
          {...(l.verses?.length && {
            className: "now-verse",
            "data-verses": l.verses.join(" "),
            "data-cue": `idea:${l.href.split("/").at(-1)}`,
          })}
        >
          <Link
            href={l.href}
            className="block rounded-md px-2 py-1.5 -mx-2 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
          >
            <span className="type-ui-body text-ink link-underline">
              {l.title}
            </span>
            {l.note && (
              <span className="block type-ui-caption text-ink-muted">
                {l.note}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const KIND_LABEL: Record<EchoView["work"]["kind"], string> = {
  film: "Film",
  tv: "TV series",
  novel: "Novel",
  song: "Song",
  music: "Music",
  comic: "Comic",
  play: "Play",
  game: "Game",
};

const LINK_LABEL: Record<EchoView["link"], string> = {
  retells: "Retells it",
  quotes: "Quotes it",
  named: "Named for it",
  parallel: "A parallel",
};

/** Asides on where the chapter turns up in films, books, songs and shows, each with its source. */
function Echoes({ echoes }: { echoes: EchoView[] }) {
  return (
    <ul className="space-y-4">
      {echoes.map((e) => (
        <li key={e.id}>
          <p className="type-ui-caption text-ink-muted">
            {KIND_LABEL[e.work.kind]}, {e.work.year}
            {e.work.by && <> · {e.work.by}</>} · {LINK_LABEL[e.link]}
          </p>
          <p className="type-headline-s text-ink">
            <cite className="not-italic">{e.work.title}</cite>
          </p>
          <p className="mt-1 type-ui-caption text-ink-muted">{e.text}</p>
          <p className="mt-1 type-ui-caption text-ink-muted">
            Source:{" "}
            {e.sources.map((s, i) => (
              <span key={s.url}>
                {i > 0 && "; "}
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-underline hover:text-ink"
                >
                  {s.title}
                </a>
              </span>
            ))}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** The chapter's measures, money, hours, roles, customs and words, in today's terms. */
function Words({ words }: { words: ChapterWord[] }) {
  return (
    <ul className="space-y-3">
      {words.map((w) => (
        <li
          key={w.id}
          className="now-verse"
          data-verses={w.verses.join(" ")}
          data-cue={`word:${w.id}`}
        >
          <p className="flex flex-wrap items-baseline gap-x-2">
            <Link
              href={`/reference/${w.id}`}
              className="type-ui-body text-ink link-underline"
            >
              {w.term}
            </Link>
            <span className="type-ui-caption text-ink-muted">{w.kind}</span>
          </p>
          <p className="mt-0.5 type-ui-caption text-ink">{w.summary}</p>
          <p className="type-ui-caption text-ink-muted tabular-nums">
            {verseList(w.verses)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** How many echoes the panel lists before pointing to the echoes pages. */
const ECHOES_SHOWN = 8;

/**
 * The chapter's echoes in other books (Rob, 2026-12-13): quotes and allusions
 * with Myrtle's note on how they connect and their tags (Prophecy, Promise,
 * Law, Foreshadowing, Same story, Reversal), tagged ones first. Each opens
 * its pair's echoes page.
 */
function ScriptureEchoes({
  book,
  echoes,
}: {
  book: string;
  echoes: ChapterEcho[];
}) {
  const shown = echoes.slice(0, ECHOES_SHOWN);
  const more = echoes.length - shown.length;
  return (
    <>
      <ul className="space-y-3">
        {shown.map((e) => (
          <li
            key={`${e.from} > ${e.to}`}
            className="now-verse"
            data-verses={e.verse}
          >
            <Link
              href={`/read/${book}/echoes/${e.other}`}
              className="-mx-2 block rounded-md px-2 py-1.5 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
            >
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="type-ui-body text-ink link-underline">
                  {e.from} → {e.to}
                </span>
                <StrengthBadge strength={e.strength} />
                <TagBadges tags={e.tags} />
              </span>
              <span className="mt-0.5 block font-reading text-sm leading-snug text-ink-muted">
                {e.note}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {more > 0 && (
        <p className="mt-2 type-ui-caption text-ink-muted">
          {more} more on the echoes pages, one for each pair of books.
        </p>
      )}
    </>
  );
}

/**
 * Where the chapter's verses lead elsewhere in the Bible: the passages readers
 * most often link them to, grouped under the verse they start from, each with
 * the opening of the verse it points to.
 */
function CrossRefs({ refs }: { refs: CrossRef[] }) {
  const byVerse = new Map<number, CrossRef[]>();
  for (const r of refs)
    byVerse.set(r.from, [...(byVerse.get(r.from) ?? []), r]);
  return (
    <ul className="space-y-3">
      {[...byVerse].map(([from, rs]) => (
        <li key={from} className="now-verse" data-verses={from}>
          <p className="type-ui-caption text-ink-muted tabular-nums">
            Verse {from}
          </p>
          <ul className="mt-0.5 space-y-1">
            {rs.map((r) => (
              <li key={r.href}>
                <Link
                  href={r.href}
                  className="-mx-2 block rounded-md px-2 py-1.5 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <span className="type-ui-body text-ink link-underline">
                    {r.label}
                  </span>
                  <span className="mt-0.5 block font-reading text-sm leading-snug text-ink-muted">
                    {r.text}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/** "Verses 1–5, 8": runs of three or more shown as a range. */
const verseList = (v: number[]) => {
  const runs: string[] = [];
  for (let i = 0; i < v.length;) {
    let j = i;
    while (j + 1 < v.length && v[j + 1] === v[j] + 1) j++;
    if (j - i >= 2) runs.push(`${v[i]}–${v[j]}`);
    else for (let k = i; k <= j; k++) runs.push(String(v[k]));
    i = j + 1;
  }
  return `${v.length === 1 ? "Verse" : "Verses"} ${runs.join(", ")}`;
};

/** A person's medallion (painted, or the illuminated initial); a place's pin. */
function Token({ m }: { m: CastMember }) {
  if (m.kind === "place")
    return (
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full border border-rule bg-surface-sunken text-ink-muted"
      >
        <MapPin className="size-4" />
      </span>
    );
  return (
    <Portrait
      id={m.portrait ?? ""}
      alt={m.portrait ? "" : m.name}
      size={40}
      kind="person"
    />
  );
}

function Member({ m }: { m: CastMember }) {
  return (
    // data-verses: the read-along marks who is in the verse being read
    <li
      className="now-verse flex gap-3 py-2"
      data-verses={m.verses.join(" ")}
      data-cue={`name:${m.id}`}
    >
      <Token m={m} />
      <div className="min-w-0">
        <p className="type-ui-body text-ink">
          {m.name}
          <span className="ml-2 type-ui-caption text-ink-muted">
            {KIND[m.kind]}
          </span>
        </p>
        {m.about && <p className="type-ui-caption text-ink-muted">{m.about}</p>}
        <p className="type-ui-caption text-ink-faint">{verseList(m.verses)}</p>
        {m.links.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-x-4 type-ui-caption">
            {m.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-ink link-underline"
              >
                {l.title}
              </Link>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}

/**
 * God, for the read-along to turn to when God speaks or is named. No
 * picture of God: the gilt sun the speaker bubble uses.
 */
function God({ verses }: { verses: number[] }) {
  return (
    <li
      className="now-verse flex gap-3 py-2"
      data-verses={verses.join(" ")}
      data-cue="god"
    >
      <GodMark size={40} />
      <div className="min-w-0">
        <p className="type-ui-body text-ink">God</p>
        <p className="type-ui-caption text-ink-faint">{verseList(verses)}</p>
      </div>
    </li>
  );
}

/** Things and ideas the chapter's cues bring their own note for: the ark, the lights in the sky. */
function Things({ things }: { things: ChapterThing[] }) {
  return (
    <ul className="space-y-1">
      {things.map((t) => (
        <li
          key={t.key}
          className="now-verse py-1.5"
          data-verses={t.verses.join(" ")}
          data-cue={t.key}
        >
          <p className="type-ui-body text-ink">{t.title}</p>
          <p className="mt-0.5 type-ui-caption text-ink-muted">{t.text}</p>
          <p className="type-ui-caption text-ink-faint">
            {verseList(t.verses)}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Cast({
  members,
  god,
}: {
  members: CastMember[];
  god?: { verses: number[] };
}) {
  // Ours first: they have somewhere to go.
  const sorted = [
    ...members.filter((m) => m.ours),
    ...members.filter((m) => !m.ours),
  ];
  const head = sorted.slice(0, SHOWN);
  const rest = sorted.slice(SHOWN);
  return (
    <>
      <ul className="divide-y divide-rule">
        {god && <God verses={god.verses} />}
        {head.map((m) => (
          <Member key={m.id} m={m} />
        ))}
      </ul>
      {rest.length > 0 && (
        <details className="mt-1">
          <summary className="cursor-pointer py-2 type-ui-label text-ink-muted hover:text-ink">
            And {rest.length} more
          </summary>
          <ul className="divide-y divide-rule">
            {rest.map((m) => (
              <Member key={m.id} m={m} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

/**
 * The reader's side panel: where this chapter is in the rest of Myrtle (its
 * book in Read, key ideas, Path sessions, Atlas journeys), then who and
 * where the chapter names.
 */
export function ChapterPanel({
  links,
  at,
  cards,
  echoes = [],
}: {
  links: ChapterLinks;
  /** The chapter's quotes and allusions in other books, with notes and tags. */
  echoes?: ChapterEcho[];
  /** The chapter, for the reader's own notes and highlights. */
  at: { book: string; osis: string; chapter: number };
  /** The book's key ideas with a card that cover this chapter, to collect
   * while reading (key-ideas-here.tsx). */
  cards?: { ideas: PassageCard[]; catalog?: CatalogBook };
}) {
  const own = new Set(
    cards?.ideas.map((i) => `/read/${links.bookId}/${i.idea}`) ?? [],
  );
  const here: KeyIdeaHere[] =
    cards?.ideas.map((i) => ({
      ...i,
      verses: links.ideas.find(
        (l) => l.href === `/read/${links.bookId}/${i.idea}`,
      )?.verses,
    })) ?? [];
  const myrtle = [
    ...(links.book ? [links.book] : []),
    ...links.ideas.filter((l) => !own.has(l.href)),
  ];
  const named = (m: CastMember): FollowName => ({
    id: m.id,
    name: m.name,
    verses: m.verses,
    ...(m.spoken?.length && { spoken: m.spoken }),
    ...(m.within?.length && { within: m.within }),
    ...(m.sort && { sort: m.sort }),
    ...(m.portrait && { portrait: m.portrait }),
    ...(m.about && { about: m.about }),
    ...(m.links[0] && { href: m.links[0].href }),
  });
  return (
    <FollowAlong
      data={{
        scenes: links.scenes,
        people: links.people.map(named),
        places: links.places.map(named),
        events: links.events,
        things: links.things,
        ideas: links.ideas,
        words: links.words,
        ...(links.god && { god: links.god.verses }),
        ...(links.map && { map: links.map.name }),
        ...(links.pictures.length > 0 && { pictures: links.pictures }),
        ...(cards?.ideas.length && { cards: cards.ideas.map((i) => i.idea) }),
        book: links.bookId,
        chapter: links.chapter,
      }}
    >
      {links.scene ? (
        <SceneVignette
          id={links.scene}
          sizes="(min-width: 80rem) 24rem, (min-width: 64rem) 22rem, 100vw"
          className="-mx-2 mb-6"
        />
      ) : links.media ? (
        <OutsidePicture
          img={links.media}
          sizes="(min-width: 80rem) 24rem, (min-width: 64rem) 22rem, 100vw"
          className="mb-6"
        />
      ) : (
        <figure
          className="mb-6"
          data-standin="hatched"
          data-standin-for={`chapter: ${at.book} ${at.chapter}`}
        >
          <div className="art-placeholder scene-slot grid aspect-[1376/768] place-items-center">
            <ImageIcon aria-hidden className="size-8 text-ink-muted/60" />
          </div>
          <figcaption className="pt-2 type-ui-caption text-ink-muted">
            A painting of this chapter is to come.
          </figcaption>
        </figure>
      )}
      <MyMarks {...at} heading="Your notes" className="mb-6" />
      {here.length > 0 && (
        <Section title="Key ideas here">
          <KeyIdeasHere
            book={links.bookId}
            ideas={here}
            catalog={cards?.catalog}
          />
        </Section>
      )}
      {myrtle.length > 0 && (
        <Section title="Read more">
          <Links links={myrtle} />
        </Section>
      )}
      {echoes.length > 0 && (
        <Section title="Echoes in Scripture">
          <ScriptureEchoes book={links.bookId} echoes={echoes} />
        </Section>
      )}
      {links.sessions.length > 0 && (
        <Section title="On the Path">
          <Links links={links.sessions} />
        </Section>
      )}
      {links.journeys.length > 0 && (
        <Section title="On the Atlas">
          <Links links={links.journeys} />
        </Section>
      )}
      {links.echoes.length > 0 && (
        <Section title="In films, books and songs">
          <Echoes echoes={links.echoes} />
        </Section>
      )}
      {myrtle.length +
        here.length +
        links.sessions.length +
        links.journeys.length ===
        0 && (
        <p className="type-ui-caption text-ink-muted">
          Myrtle hasn&apos;t written about this chapter yet. Its key ideas,
          sessions and journeys arrive book by book; until then, here is who and
          where it names.
        </p>
      )}
      {(links.people.length > 0 || links.god) && (
        <Section title={`Who (${links.people.length + (links.god ? 1 : 0)})`}>
          <Cast members={links.people} god={links.god} />
        </Section>
      )}
      {links.events.length > 0 && (
        <Section title="On the map">
          <ul className="space-y-3">
            {links.events.map((e) => (
              <li
                key={e.id}
                className="now-verse"
                data-verses={e.verses.join(" ")}
                data-cue={`event:${e.id}`}
              >
                <MapLink
                  href={atlasBookHref(links.bookId, links.chapter, e.id)}
                  focus={e.id}
                  className="inline-flex items-center gap-1.5 font-reading text-base text-ink link-underline"
                >
                  <MapPin aria-hidden className="size-4 shrink-0" />
                  {e.title}
                </MapLink>
                <p className="mt-0.5 type-ui-caption text-ink-muted">
                  {e.text} ({formatRef(e.ref)})
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {links.things.length > 0 && (
        <Section title="In the story">
          <Things things={links.things} />
        </Section>
      )}
      {links.places.length > 0 && (
        <Section title={`Where (${links.places.length})`}>
          {links.map && (
            <ChartLocator
              place={links.map}
              href={atlasBookHref(links.bookId, links.chapter, links.mapAt)}
              className="mb-3"
            />
          )}
          <MapLink
            href={atlasBookHref(links.bookId, links.chapter)}
            className="mb-3 inline-flex items-center gap-1.5 type-ui-caption text-ink link-underline"
          >
            <MapPin aria-hidden className="size-3.5" />
            See this chapter on the map
          </MapLink>
          <Cast members={links.places} />
        </Section>
      )}
      {links.words.length > 0 && (
        <Section title="Words and measures">
          <Words words={links.words} />
        </Section>
      )}
      {links.xrefs.length > 0 && (
        <Section title="Elsewhere in the Bible">
          <CrossRefs refs={links.xrefs} />
        </Section>
      )}
      <p className="mt-8 type-ui-caption text-ink-faint">
        Names from STEPBible.org (CC BY 4.0).
        {links.xrefs.length > 0 &&
          " Cross-references from OpenBible.info (CC BY 4.0), the ones its readers rate highest."}
      </p>
    </FollowAlong>
  );
}
