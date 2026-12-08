"use client";

import { Lightbulb, MapPin, Users } from "lucide-react";
import { GodMark } from "@/components/myrtle/god-mark";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Portrait } from "@/components/myrtle/portrait";
import { MapLink, MAP_EVENT, type MapAsk } from "./map-link";
import { useReaderPanel } from "./reader-shell";
import { atlasBookHref } from "@/lib/atlas-href";
import { cn } from "@/lib/cn";
import { NOW_VERSE, type NowVerse } from "@/lib/now-verse";
import type {
  ChapterEvent,
  ChapterLink,
  ChapterPicture,
  ChapterScene,
  ChapterWord,
} from "@/lib/content/chapter-links";
import type { ChapterThing } from "@/lib/content/chapter-cues";

/** A name as the follow-along shows it. */
export type FollowName = {
  id: string;
  name: string;
  verses: number[];
  /** Of those, the verses that only speak of them (in quoted speech). */
  spoken?: number[];
  /** A place: what it lies within, out to the power over it. */
  within?: string[];
  /** A group: a people, a tribe, a party. */
  sort?: string;
  portrait?: string;
  about?: string;
  href?: string;
};

export type FollowData = {
  scenes: ChapterScene[];
  people: FollowName[];
  places: FollowName[];
  events: ChapterEvent[];
  things: ChapterThing[];
  ideas: ChapterLink[];
  words: ChapterWord[];
  god?: number[];
  /** The chapter's main place, for when nothing nearer is named. */
  map?: string;
  /** Pictures for listening, over their verses. */
  pictures?: ChapterPicture[];
  /** The key ideas with a card, by id: these open as the card. */
  cards?: string[];
  book: string;
  chapter: number;
};

const OVERLINE =
  "font-sans text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase";

/**
 * The panel as the story goes (Rob, 2026-12-07: "a 'follow along' panel,
 * location at the top, cast below ... and the main concept at the bottom").
 * The verse comes from the read-along as it reads, or from a tapped verse.
 * A scene is the chapter's own (its cue file) or else a BSB section.
 */
export function FollowAlong({
  data,
  children,
}: {
  data: FollowData;
  children: ReactNode;
}) {
  const [now, setNow] = useState<NowVerse | null>(null);
  const [chapter, setChapter] = useState(false);
  // a reader who picks "Whole chapter" while listening keeps it
  const stay = useRef(false);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<NowVerse>).detail;
      if (d.v < 0) {
        // the read-along let go: a tapped verse stays until the reader leaves it
        setNow((was) => (was?.source === "audio" ? null : was));
        stay.current = false;
        return;
      }
      setNow(d);
      if (d.source === "tap") {
        stay.current = false;
        setChapter(false);
      } else if (!stay.current) setChapter(false);
    };
    window.addEventListener(NOW_VERSE, on);
    return () => window.removeEventListener(NOW_VERSE, on);
  }, []);

  const following = now !== null && !chapter;

  // the switch sits in the panel's top bar, beside where the story is (Rob,
  // 2026-12-07: "move the follow along and the whole chapter into the top
  // bar as a toggle ... so it doesn't take up space")
  const setTools = useReaderPanel()?.setTools;
  const source = now?.source;
  useEffect(() => {
    setTools?.(
      source ? (
        <div
          role="tablist"
          aria-label="Panel view"
          className="flex shrink-0 gap-0.5 rounded-full border border-rule p-0.5 font-sans text-xs"
        >
          {(
            [
              ["Verse", "Follow along, verse by verse", true],
              ["Chapter", "The whole chapter", false],
            ] as const
          ).map(([label, title, on]) => (
            <button
              key={label}
              role="tab"
              type="button"
              title={title}
              aria-selected={following === on}
              onClick={() => {
                setChapter(!on);
                stay.current = !on && source === "audio";
              }}
              className={cn(
                "min-h-8 rounded-full px-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                following === on
                  ? "bg-ink text-page"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null,
    );
  }, [following, source, setTools]);
  useEffect(() => () => setTools?.(null), [setTools]);

  return (
    <>
      {following && (
        <Following data={data} v={now.v} listening={now.source === "audio"} />
      )}
      <div hidden={following}>{children}</div>
    </>
  );
}

const upTo = (xs: number[], from: number, v: number) =>
  xs.some((x) => x >= from && x <= v);
/** The verses where the story has them there, not only spoken of. */
const there = (n: FollowName) =>
  n.spoken ? n.verses.filter((x) => !n.spoken!.includes(x)) : n.verses;

function Following({
  data,
  v,
  listening,
}: {
  data: FollowData;
  v: number;
  /** The read-along is reading aloud (not a tapped verse). */
  listening: boolean;
}) {
  const scene = data.scenes.find((s) => s.from <= v && v <= s.to) ?? {
    from: v,
    to: v,
  };
  const panel = useReaderPanel();

  // where: the scene says, else the latest event told, else the latest place named
  const event = data.events.findLast(
    (e) => e.verses.some((x) => x <= v) && e.verses.at(-1)! >= scene.from,
  );
  const placeNamed = data.places
    .filter((p) => upTo(there(p), scene.from, v))
    .sort(
      (a, b) =>
        Math.max(...there(a).filter((x) => x <= v)) -
        Math.max(...there(b).filter((x) => x <= v)),
    )
    .at(-1);
  const where =
    scene.place?.name ?? event?.place ?? placeNamed?.name ?? data.map;
  const whereId = scene.place?.id ?? (event ? undefined : placeNamed?.id);
  // what it lies within, out to the power over it (Rob, 2026-12-07)
  const within =
    scene.place?.within ??
    (event ? event.within : undefined) ??
    data.places.find((p) => (whereId ? p.id === whereId : p.name === where))
      ?.within;

  // the map, if it's open, goes where the story is; while listening it opens
  // by itself, and over a picture's verses gives way to the picture
  const focus = event?.id ?? whereId;
  const picture = listening
    ? data.pictures?.find((p) => p.from <= v && v <= p.to)?.image
    : undefined;
  const auto =
    listening &&
    Boolean(focus || picture || data.ideas.some((i) => i.verses?.includes(v)));
  useEffect(() => {
    if (!panel?.map && !auto) return;
    if (panel?.map && (!focus || panel.map.focus === focus)) return;
    window.dispatchEvent(
      new CustomEvent<MapAsk>(MAP_EVENT, {
        detail: { focus, auto: !panel?.map },
        cancelable: true,
      }),
    );
  }, [focus, panel?.map, auto]);
  const setPicture = panel?.setPicture;
  useEffect(() => {
    setPicture?.(picture ?? null);
  }, [picture, setPicture]);
  useEffect(() => () => setPicture?.(null), [setPicture]);

  // the key idea the verse reads, in the dock while listening
  const reading = listening
    ? data.ideas.find((i) => i.verses?.includes(v))
    : undefined;
  const readingId = reading?.href.split("/").at(-1);
  const card = Boolean(readingId && data.cards?.includes(readingId));
  const ideaHref = card
    ? `/read/${data.book}/open/${readingId}`
    : reading?.href;
  const ideaTitle = reading?.title;
  const setIdea = panel?.setIdea;
  useEffect(() => {
    setIdea?.(
      ideaHref && ideaTitle ? { href: ideaHref, title: ideaTitle, card } : null,
    );
  }, [ideaHref, ideaTitle, card, setIdea]);
  useEffect(() => () => setIdea?.(null), [setIdea]);

  const cast = data.people.filter(
    (p) =>
      !p.sort && (upTo(there(p), scene.from, v) || scene.cast?.includes(p.id)),
  );
  // peoples and groups, apart from who is there by name (Rob, 2026-12-07:
  // "Pharisees or Israelites ... another categorization")
  const groups = data.people.filter(
    (p) => p.sort && upTo(there(p), scene.from, v),
  );
  const things = data.things.filter((t) => upTo(t.verses, scene.from, v));
  const places = data.places.filter(
    (p) => p.id !== whereId && upTo(there(p), scene.from, v),
  );
  // who and where the scene only talks about (Rob, 2026-12-07)
  const spokenOf = [...data.people, ...data.places].filter(
    (p) =>
      p.id !== whereId &&
      upTo(p.verses, scene.from, v) &&
      !upTo(there(p), scene.from, v) &&
      !scene.cast?.includes(p.id),
  );
  const words = data.words.filter((w) => upTo(w.verses, scene.from, v));
  const notes = (scene.notes ?? []).filter((n) => n.from <= v);
  const idea = data.ideas.find((i) => i.verses?.includes(v));
  const godHere = data.god && upTo(data.god, scene.from, v);
  const inVerse = (xs: number[]) => xs.includes(v);
  // While listening the list is cut to who is in this verse (Rob,
  // 2026-12-07: the one highlighted must be in view): or, in a verse naming
  // no one, whoever was named last. The rest wait as small faces below.
  const spotlit = (() => {
    const all = [
      ...(godHere ? [{ id: "god", verses: data.god! }] : []),
      ...cast.map((p) => ({ id: p.id, verses: there(p) })),
    ];
    const here = all.filter((p) => p.verses.includes(v));
    if (here.length) return new Set(here.map((p) => p.id));
    let last = 0;
    for (const p of all)
      for (const x of p.verses) if (x <= v && x > last) last = x;
    return new Set(all.filter((p) => p.verses.includes(last)).map((p) => p.id));
  })();
  const inFocus = (id: string) => spotlit.has(id);

  // Where the story is takes the panel's top bar, for room below (Rob,
  // 2026-12-07: "the location will be all the way in the top bar"): the
  // place, and under it what it lies within, like a breadcrumb.
  const setHeading = panel?.setHeading;
  const heading = (
    <span className="flex min-w-0 flex-col">
      <span className="flex items-center gap-1.5 font-read text-lg leading-6">
        <MapPin aria-hidden className="size-3.5 shrink-0 text-ink-muted" />
        <span key={where} className="follow-in truncate">
          {where ?? "The place isn’t named"}
        </span>
      </span>
      {within?.length ? (
        // wraps rather than cutting a name short (Ur: "Sumer › Lower
        // Mesopotamia › Third Dynasty of Ur"); each name stays whole
        <span
          className="flex min-w-0 flex-wrap type-ui-caption text-ink-muted"
          title={`${within.join(" › ")}. The last is who ruled there then, roughly.`}
        >
          <span className="sr-only">In </span>
          {within.map((n, i) => (
            <span key={n} className="whitespace-nowrap">
              {i > 0 && (
                <span aria-hidden className="px-1">
                  ›
                </span>
              )}
              {n}
              {i < within.length - 1 && <span className="sr-only">,</span>}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
  const headKey = `${where}|${within?.join()}`;
  useEffect(() => {
    setHeading?.(heading);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- by what it says
  }, [headKey, setHeading]);
  useEffect(() => () => setHeading?.(null), [setHeading]);

  return (
    <div aria-live="polite" className="follow-along">
      <p className={OVERLINE}>
        Verse {v}
        {scene.title && <> &middot; {scene.title}</>}
      </p>
      {event && (
        <p
          key={event.id}
          className="follow-in mt-1 type-ui-caption text-ink-muted"
        >
          {event.title}
        </p>
      )}

      <section aria-label="Who" className="py-4">
        <h3 className={OVERLINE}>Who</h3>
        <Sliding
          items={[
            ...(godHere && (!listening || inFocus("god"))
              ? [
                  {
                    key: "god",
                    node: <GodRow now={inVerse(data.god!)} />,
                  },
                ]
              : []),
            ...cast
              .filter((p) => !listening || inFocus(p.id))
              .map((p) => ({
                key: p.id,
                node: <NameRow n={p} now={inVerse(p.verses)} />,
              })),
          ]}
          empty="No one is named yet."
        />
        {listening && (godHere || cast.length > 0) && (
          <AlsoHere
            god={godHere && !inFocus("god")}
            people={cast.filter((p) => !inFocus(p.id))}
          />
        )}
        <SpokenOf names={spokenOf} now={inVerse} />
      </section>

      {groups.length > 0 && (
        <section
          aria-label="Peoples and groups"
          className="border-t border-rule py-4"
        >
          <h3 className={OVERLINE}>Peoples and groups</h3>
          <Sliding
            items={groups.map((p) => ({
              key: p.id,
              node: <NameRow n={p} now={inVerse(p.verses)} group />,
            }))}
          />
        </section>
      )}

      {(things.length > 0 || places.length > 0) && (
        <section
          aria-label="In the story"
          className="border-t border-rule py-4"
        >
          <h3 className={OVERLINE}>In the story</h3>
          <Sliding
            items={[
              ...things.map((t) => ({
                key: t.key,
                node: (
                  <div
                    className={cn("py-1.5", inVerse(t.verses) && "follow-now")}
                  >
                    <p className="type-ui-body text-ink">{t.title}</p>
                    <p className="type-ui-caption text-ink-muted">{t.text}</p>
                  </div>
                ),
              })),
              ...places.map((p) => ({
                key: p.id,
                node: <NameRow n={p} now={inVerse(p.verses)} place />,
              })),
            ]}
          />
        </section>
      )}

      {notes.length > 0 && (
        <section
          aria-label="Worth knowing"
          className="border-t border-rule py-4"
        >
          <h3 className={OVERLINE}>Worth knowing</h3>
          <Sliding
            items={notes.map((n) => ({
              key: n.text,
              node: (
                <p
                  className={cn(
                    "py-1.5 font-read text-read--1 text-ink",
                    n.from === v && "follow-now",
                  )}
                >
                  {n.text}
                </p>
              ),
            }))}
          />
        </section>
      )}

      {words.length > 0 && (
        <section
          aria-label="Then and now"
          className="border-t border-rule py-4"
        >
          <h3 className={OVERLINE}>Then and now</h3>
          <Sliding
            items={words.map((w) => ({
              key: w.id,
              node: (
                <div
                  className={cn("py-1.5", inVerse(w.verses) && "follow-now")}
                >
                  <p className="type-ui-body">
                    <Link
                      href={`/reference/${w.id}`}
                      className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                    >
                      {w.term}
                    </Link>
                  </p>
                  <p className="type-ui-caption text-ink-muted">{w.summary}</p>
                </div>
              ),
            }))}
          />
        </section>
      )}

      {idea && (
        <section aria-label="The idea" className="border-t border-rule py-4">
          <h3 className={OVERLINE}>The idea</h3>
          <Link
            key={idea.href}
            href={idea.href}
            className="follow-in mt-2 flex gap-2 type-ui-body text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            <Lightbulb
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-ink-muted"
            />
            {idea.title}
          </Link>
          {idea.note && (
            <p className="mt-1 type-ui-caption text-ink-muted">{idea.note}</p>
          )}
        </section>
      )}

      {focus && !panel?.map && (
        <p className="border-t border-rule pt-4">
          <MapLink
            href={atlasBookHref(data.book, data.chapter, focus)}
            focus={focus}
            className="type-ui-label text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            See it on the map
          </MapLink>
        </p>
      )}
    </div>
  );
}

/**
 * A list whose rows slide in as they're named and out when the scene
 * moves on: a leaving row stays a moment, marked, so it can go.
 */
function Sliding({
  items,
  empty,
}: {
  items: Array<{ key: string; node: ReactNode }>;
  empty?: string;
}) {
  const [leaving, setLeaving] = useState<
    Array<{ key: string; node: ReactNode }>
  >([]);
  const last = useRef(items);
  const sig = items.map((i) => i.key).join("|");
  useEffect(() => {
    const keys = new Set(sig.split("|"));
    const gone = last.current.filter((i) => !keys.has(i.key));
    last.current = items;
    setLeaving((was) => [
      ...was.filter(
        (w) => !keys.has(w.key) && !gone.some((g) => g.key === w.key),
      ),
      ...gone,
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- by its names
  }, [sig]);

  const live = new Set(items.map((i) => i.key));
  const shown = [
    ...items.map((i) => ({ ...i, gone: false })),
    ...leaving
      .filter((l) => !live.has(l.key))
      .map((l) => ({ ...l, gone: true })),
  ];
  if (!shown.length)
    return empty ? (
      <p className="mt-2 type-ui-caption text-ink-muted">{empty}</p>
    ) : null;
  return (
    <ul className="mt-1">
      {shown.map((i) => (
        <li
          key={i.key}
          className="follow-item"
          data-leaving={i.gone || undefined}
          aria-hidden={i.gone || undefined}
          onAnimationEnd={
            i.gone
              ? () => setLeaving((was) => was.filter((w) => w.key !== i.key))
              : undefined
          }
        >
          {i.node}
        </li>
      ))}
    </ul>
  );
}

function NameRow({
  n,
  now,
  place,
  group,
}: {
  n: FollowName;
  now: boolean;
  place?: boolean;
  group?: boolean;
}) {
  const name = n.href ? (
    <Link
      href={n.href}
      className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
    >
      {n.name}
    </Link>
  ) : (
    n.name
  );
  return (
    <div className={cn("flex items-center gap-3 py-1.5", now && "follow-now")}>
      {place || group ? (
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-full border border-rule bg-surface-sunken text-ink-muted"
        >
          {group ? (
            <Users className="size-3.5" />
          ) : (
            <MapPin className="size-3.5" />
          )}
        </span>
      ) : (
        <Portrait
          id={n.portrait ?? ""}
          alt={n.portrait ? "" : n.name}
          size={32}
          kind="person"
        />
      )}
      <div className="min-w-0">
        <p className="type-ui-body text-ink">{name}</p>
        {(n.sort || n.about) && (
          <p className="truncate type-ui-caption text-ink-muted">
            {n.sort ?? n.about}
          </p>
        )}
        {n.within?.length ? (
          <p className="truncate type-ui-caption text-ink-faint">
            <span className="sr-only">In </span>
            {n.within.join(" › ")}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** The rest of the scene's cast while listening, by name: the first three,
 * then how many more (Rob, 2026-12-07: "one two or three names and then a
 * number more"). */
function AlsoHere({ god, people }: { god?: boolean; people: FollowName[] }) {
  const names = [...(god ? ["God"] : []), ...people.map((p) => p.name)];
  if (!names.length) return null;
  const shown = names.slice(0, 3);
  const more = names.length - shown.length;
  const list =
    more > 0
      ? `${shown.join(", ")} and ${more} more`
      : shown.length > 1
        ? `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`
        : shown[0];
  return (
    <p
      className="follow-in mt-2 type-ui-caption text-ink-muted"
      title={more > 0 ? names.join(", ") : undefined}
    >
      Also here: <span className="text-ink">{list}</span>
    </p>
  );
}

/** Who and where the scene only talks about, by name: not there, so no
 * face (Rob, 2026-12-07: "who they are talking about or locations they're
 * talking about"). */
function SpokenOf({
  names,
  now,
}: {
  names: FollowName[];
  now: (xs: number[]) => boolean;
}) {
  if (!names.length) return null;
  return (
    <p className="follow-in mt-2 type-ui-caption text-ink-muted">
      Spoken of:{" "}
      {names.map((n, i) => (
        <span key={n.id}>
          {i > 0 && (i === names.length - 1 ? " and " : ", ")}
          <span className={cn("text-ink", now(n.verses) && "font-semibold")}>
            {n.name}
          </span>
        </span>
      ))}
    </p>
  );
}

function GodRow({ now }: { now: boolean }) {
  return (
    <div className={cn("flex items-center gap-3 py-1.5", now && "follow-now")}>
      <GodMark size={32} />
      <p className="type-ui-body text-ink">God</p>
    </div>
  );
}
