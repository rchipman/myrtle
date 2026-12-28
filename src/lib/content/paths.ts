/**
 * Server-side access to the Path (guided sessions). Applies the draft rule to
 * sessions (sessionStatus: a draft path makes every session a draft) and to
 * what they point at: an idea that isn't visible drops out of its session, and
 * a session left with no visible idea drops out of the path.
 */
import "server-only";
import { curl, curlClaim } from "@/lib/curly";
import { MAIN_PATH } from "@/lib/path-href";
import { isVisible } from "./load";
import type { AnyQuote, KeyIdea, Path, Session, SideStop } from "./schema";
import {
  cardQuizzes,
  frozen,
  getContent,
  once,
  visibleBeyondIdeas,
  visibleIdeasByBook,
} from "./site-content";
import {
  visibleSessions,
  type PathInfo,
  type PathSessionInfo,
} from "@/lib/progress/path";

/** The main path, The Whole Story: the one /path opens on. */
export const PATH_ID = MAIN_PATH;

/**
 * A key idea on a path, wherever it lives: a book of the Bible, or an era in
 * Beyond (`home`). A Beyond idea takes its era as its `book` (and title), has
 * no arc or passages to read, and its quotes may come from outside the Bible.
 */
export type PathIdea = Omit<KeyIdea, "quotes"> & {
  quotes: AnyQuote[];
  bookTitle: string;
  home: "book" | "beyond";
};

export type SessionWithIdeas = Session & { ideaViews: PathIdea[] };
export type SideStopWithIdeas = SideStop & { ideaViews: PathIdea[] };

type IdeaProse = Pick<
  KeyIdea,
  "title" | "opening" | "body" | "heads" | "deeper" | "claims" | "cited"
>;

/**
 * An idea's own words with curly apostrophes, for the Path's pages (lib/curly:
 * one character for one, so the narration's word timings still fit). Its
 * quotes stay as their texts have them.
 */
const curlIdea = <T extends IdeaProse>(k: T): T => ({
  ...k,
  title: curl(k.title),
  ...(k.opening && { opening: curl(k.opening) }),
  body: k.body.map(curl),
  ...(k.heads && { heads: k.heads.map(curl) }),
  deeper: k.deeper.map(curl),
  claims: k.claims.map(curlClaim),
  ...(k.cited && {
    cited: { body: k.cited.body.map(curl), deeper: k.cited.deeper.map(curl) },
  }),
});

/** A stop's own words, the same way. */
const curlStop = <S extends Session>(s: S): S => ({
  ...s,
  title: curl(s.title),
  recap: curl(s.recap),
  ...(s.when && { when: curl(s.when) }),
  ...(s.world && { world: curl(s.world) }),
  ...(s.reflect && { reflect: curl(s.reflect) }),
  ...(s.bridge && {
    bridge: {
      ...(s.bridge.before && { before: curl(s.bridge.before) }),
      ...(s.bridge.after && { after: curl(s.bridge.after) }),
    },
  }),
  ...(s.seeIt?.caption && {
    seeIt: { ...s.seeIt, caption: curl(s.seeIt.caption) },
  }),
  claims: s.claims.map(curlClaim),
});

/** Visible key ideas by id, from the books and from Beyond. */
function ideasById(): ReadonlyMap<string, PathIdea> {
  return once("pathIdeasById", buildIdeasById);
}

function buildIdeasById() {
  const out = new Map<string, PathIdea>();
  for (const { book, ideas } of visibleIdeasByBook())
    for (const k of ideas)
      out.set(k.id, { ...curlIdea(k), bookTitle: book.title, home: "book" });
  for (const { era, idea } of visibleBeyondIdeas())
    out.set(idea.id, {
      ...curlIdea(idea),
      book: era.id,
      arc: "",
      whereToRead: [],
      bookTitle: era.title,
      home: "beyond",
    });
  return out;
}

/**
 * A path as it can be shown. `sessions` is the road; `sideStops` are the
 * optional detours off it, each after one road session. Side stops never
 * count as the road: not in its steps, its progress, its opening rule or its
 * award (lib/progress/path.ts, lib/progress/stops.ts).
 */
export type VisiblePath = Omit<Path, "sessions" | "sideStops"> & {
  sessions: SessionWithIdeas[];
  sideStops: SideStopWithIdeas[];
};

/** A path with its visible sessions (each with its visible ideas), or null. */
export function visiblePath(id: string = PATH_ID): VisiblePath | null {
  // Pages ask for every path many times over (fast pages, 2026-12-14).
  return once(`visiblePath:${id}`, () => buildVisiblePath(id));
}

function buildVisiblePath(id: string): VisiblePath | null {
  const path = getContent().paths.find((p) => p.id === id);
  if (!path || !isVisible(path)) return null;
  const ideas = ideasById();
  // The same treatment for the road and the side stops: only visible ideas,
  // and a stop left with none drops out.
  const withIdeas = <S extends Session>(list: S[]) =>
    visibleSessions({ status: path.status, sessions: list }, isVisible).flatMap(
      (s) => {
        const ideaViews = s.ideas.flatMap((id) => ideas.get(id) ?? []);
        return ideaViews.length
          ? [{ ...curlStop(s), ideas: ideaViews.map((k) => k.id), ideaViews }]
          : [];
      },
    );
  const sessions = withIdeas(path.sessions);
  if (sessions.length === 0) return null;
  return {
    id: path.id,
    title: curl(path.title),
    summary: curl(path.summary),
    kind: path.kind,
    ...(path.follows && { follows: path.follows }),
    status: path.status,
    ...(path.scene && { scene: path.scene }),
    ...(path.structure && {
      structure: {
        name: curl(path.structure.name),
        why: curl(path.structure.why),
      },
    }),
    ...(path.lesson && { lesson: curl(path.lesson) }),
    arcs: path.arcs,
    sessions,
    sideStops: withIdeas(path.sideStops),
  };
}

/** Every path that can be shown, The Whole Story first. */
export function visiblePaths(): VisiblePath[] {
  return once("visiblePaths", () => {
    const ids = getContent().paths.map((p) => p.id);
    return frozen(
      [PATH_ID, ...ids.filter((id) => id !== PATH_ID)].flatMap(
        (id) => visiblePath(id) ?? [],
      ),
    );
  });
}

export type FoundSession =
  | { path: VisiblePath; session: SessionWithIdeas; n: number; side: false }
  | {
      path: VisiblePath;
      session: SideStopWithIdeas;
      /** The place on the road of the session it branches from (0 if that isn't shown). */
      n: number;
      side: true;
    };

/**
 * The visible session or side stop with this id, its path and its place on
 * it. Ids are unique across paths, road and side stops alike, so the id
 * names its path.
 */
export function findSession(id: string): FoundSession | null {
  for (const path of visiblePaths()) {
    const i = path.sessions.findIndex((s) => s.id === id);
    if (i >= 0)
      return { path, session: path.sessions[i], n: i + 1, side: false };
    const side = path.sideStops.find((s) => s.id === id);
    if (side)
      return {
        path,
        session: side,
        n: path.sessions.findIndex((s) => s.id === side.after) + 1,
        side: true,
      };
  }
  return null;
}

/**
 * Where a side stop leads back to: the road session after the one it
 * branches from, or null (back to the board) when there is none.
 */
export function roadAfter(
  path: Pick<VisiblePath, "sessions">,
  side: { after: string },
): SessionWithIdeas | null {
  const i = path.sessions.findIndex((s) => s.id === side.after);
  return i >= 0 ? (path.sessions[i + 1] ?? null) : null;
}

/** Every visible session and side stop id, for the /path/<id> pages. */
export function sessionIds(): string[] {
  return visiblePaths().flatMap((p) => [
    ...p.sessions.map((s) => s.id),
    ...p.sideStops.map((s) => s.id),
  ]);
}

/** What the client needs to work out path progress (no prose beyond titles). */
export function pathIndex(id: string = PATH_ID): PathInfo | null {
  // Every page's layout asks for this, so build it once per content load.
  return once(`pathIndex:${id}`, () => buildPathIndex(id));
}

function buildPathIndex(id: string): PathInfo | null {
  const path = visiblePath(id);
  if (!path) return null;
  const cards = cardQuizzes();
  const info = (s: SessionWithIdeas): PathSessionInfo => ({
    id: s.id,
    title: s.title,
    era: s.era,
    minutes: s.minutes,
    ideas: s.ideas,
    cards: s.ideas.flatMap((id) => {
      const c = cards.get(id);
      return c ? [{ idea: id, ...c }] : [];
    }),
  });
  return {
    id: path.id,
    title: path.title,
    summary: path.summary,
    sessions: path.sessions.map(info),
    ...(path.sideStops.length > 0 && {
      sideStops: path.sideStops.map((s) => ({ ...info(s), after: s.after })),
    }),
  };
}
