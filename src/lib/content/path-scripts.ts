/**
 * Every stop's narration script as its page builds it (stop-narration.ts):
 * the page and the narration checks (scripts/audio/narration-keys.ts) take
 * the same arguments from here, so what the checks see is what plays.
 */
import "server-only";
import { isValidRef } from "@/lib/bible/reference";
import { hasFurther, readsInScripture } from "@/lib/idea-cards";
import { isWorkQuote } from "./schema";
import { visiblePath, type FoundSession } from "./paths";
import { furtherPictures, stopPictures } from "./slide-pictures";
import { visibleFacts } from "./site-content";
import { stopScript, type ScriptIdea, type StopScript } from "./stop-narration";

type Idea = FoundSession["session"]["ideaViews"][number];

/** An idea as the script places its readings. */
export const scriptIdea = (k: Idea): ScriptIdea => ({
  id: k.id,
  body: k.body,
  verses: k.verses,
  whereToRead: k.whereToRead,
  quotes: k.quotes.flatMap((q) =>
    !isWorkQuote(q) && isValidRef(q.ref) ? [q.ref] : [],
  ),
  further: hasFurther(k),
  ...(readsInScripture(k) && { furtherShowsPassages: false }),
});

/** A stop's script, as its page asks for it. */
export function scriptFor({ path, session, n, side }: FoundSession) {
  const arcAfter = path.sessions[n]?.arc;
  const args = {
    path: path.id,
    stop: session.id,
    arc: session.arc,
    arcEnds: !side && !!session.arc && arcAfter !== session.arc,
    last: !side && n === path.sessions.length,
    side,
    // a road stop with a side stop after it offers it in its close
    offers: !side && path.sideStops.some((x) => x.after === session.id),
    ideas: session.ideaViews.map(scriptIdea),
    seeRef: session.seeIt?.ref,
  };
  // the decks are laid out by the readings the script leads into, and each
  // slide picture's part is placed by its card (slide-art-narration): so
  // the script once for the layout, then again with the pictures. Each Go
  // further's pictures are the ones the page shows there, so the stop's
  // spotlight fact is looked up as the page does (go-further-pictures-
  // narrated)
  const plain = stopScript(args);
  if (!plain) return plain;
  const spot = session.spotlight;
  const fact =
    spot?.kind === "fact"
      ? visibleFacts().find((f) => f.id === spot.id)
      : undefined;
  const { slides, further } = stopPictures(session, plain, fact?.image);
  return stopScript({
    ...args,
    pictures: [...slides, ...furtherPictures(further)],
  });
}

/** Every stop of a path, road then side, with its script and ideas. */
export function pathScripts(pathId: string): Array<{
  stop: string;
  ideas: ScriptIdea[];
  seeRef?: string;
  script: StopScript | undefined;
}> {
  const path = visiblePath(pathId);
  if (!path) return [];
  const found: FoundSession[] = [
    ...path.sessions.map((session, i) => ({
      path,
      session,
      n: i + 1,
      side: false as const,
    })),
    ...path.sideStops.map((session) => ({
      path,
      session,
      n: path.sessions.findIndex((s) => s.id === session.after) + 1,
      side: true as const,
    })),
  ];
  return found.map((f) => ({
    stop: f.session.id,
    ideas: f.session.ideaViews.map(scriptIdea),
    seeRef: f.session.seeIt?.ref,
    script: scriptFor(f),
  }));
}
