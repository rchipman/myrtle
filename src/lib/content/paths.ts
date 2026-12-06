/**
 * Server-side access to the Path (guided sessions). Applies the draft rule to
 * sessions (sessionStatus: a draft path makes every session a draft) and to
 * what they point at: an idea that isn't visible drops out of its session, and
 * a session left with no visible idea drops out of the path.
 */
import "server-only";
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

/** The one path there is for now: The Whole Story. */
export const PATH_ID = "whole-story";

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

/** The path with its visible sessions (each with its visible ideas), or null. */
export function visiblePath():
  (Omit<Path, "sessions"> & { sessions: SessionWithIdeas[] }) | null {
  const path = getContent().paths.find((p) => p.id === PATH_ID);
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
    sessions,
  };
}

/** What the client needs to work out path progress (no prose beyond titles). */
export function pathIndex(): PathInfo | null {
  const path = visiblePath();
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
