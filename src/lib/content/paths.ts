/**
 * Server-side access to the Path (guided sessions). Applies the draft rule to
 * sessions (sessionStatus: a draft path makes every session a draft) and to
 * what they point at: an idea that isn't visible drops out of its session, and
 * a session left with no visible idea drops out of the path.
 */
import "server-only";
import { MAIN_PATH } from "@/lib/path-href";
import { isVisible } from "./load";
import type { KeyIdea, Path, Session } from "./schema";
import {
  cardFaces,
  getContent,
  visibleBooks,
  visibleIdeas,
} from "./site-content";
import {
  visibleSessions,
  type PathInfo,
  type PathSessionInfo,
} from "@/lib/progress/path";

/** The main path, The Whole Story: the one /path opens on. */
export const PATH_ID = MAIN_PATH;

export type SessionWithIdeas = Session & {
  ideaViews: Array<KeyIdea & { bookTitle: string }>;
};

/** Visible key ideas by id, with their book's title. */
function ideasById() {
  const out = new Map<string, KeyIdea & { bookTitle: string }>();
  for (const b of visibleBooks())
    for (const k of visibleIdeas(b.id))
      out.set(k.id, { ...k, bookTitle: b.title });
  return out;
}

export type VisiblePath = Omit<Path, "sessions"> & {
  sessions: SessionWithIdeas[];
};

/** A path with its visible sessions (each with its visible ideas), or null. */
export function visiblePath(id: string = PATH_ID): VisiblePath | null {
  const path = getContent().paths.find((p) => p.id === id);
  if (!path || !isVisible(path)) return null;
  const ideas = ideasById();
  const sessions = visibleSessions(path, isVisible).flatMap((s) => {
    const ideaViews = s.ideas.flatMap((id) => ideas.get(id) ?? []);
    return ideaViews.length
      ? [{ ...s, ideas: ideaViews.map((k) => k.id), ideaViews }]
      : [];
  });
  if (sessions.length === 0) return null;
  return {
    id: path.id,
    title: path.title,
    summary: path.summary,
    kind: path.kind,
    status: path.status,
    ...(path.scene && { scene: path.scene }),
    sessions,
  };
}

/** Every path that can be shown, The Whole Story first. */
export function visiblePaths(): VisiblePath[] {
  const ids = getContent().paths.map((p) => p.id);
  return [PATH_ID, ...ids.filter((id) => id !== PATH_ID)].flatMap(
    (id) => visiblePath(id) ?? [],
  );
}

/** The visible session with this id, its path and its place on it. */
export function findSession(
  id: string,
): { path: VisiblePath; session: SessionWithIdeas; n: number } | null {
  for (const path of visiblePaths()) {
    const i = path.sessions.findIndex((s) => s.id === id);
    if (i >= 0) return { path, session: path.sessions[i], n: i + 1 };
  }
  return null;
}

/** What the client needs to work out path progress (no prose beyond titles). */
export function pathIndex(id: string = PATH_ID): PathInfo | null {
  const path = visiblePath(id);
  if (!path) return null;
  const faces = new Map(cardFaces().map((f) => [f.idea, f]));
  return {
    id: path.id,
    title: path.title,
    summary: path.summary,
    sessions: path.sessions.map((s): PathSessionInfo => ({
      id: s.id,
      title: s.title,
      era: s.era,
      minutes: s.minutes,
      ideas: s.ideas,
      cards: s.ideas.flatMap((id) => {
        const f = faces.get(id);
        return f
          ? [
              {
                idea: id,
                quiz: f.questions[0].quiz,
                questions: f.questions.map((q) => q.id),
              },
            ]
          : [];
      }),
    })),
  };
}
