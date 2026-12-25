/**
 * A deep dive's sitting read aloud (dive-narration-player): the sitting's
 * parts in the order it is heard, from the same list the clips were voiced
 * from (scripts/audio/dive-lines.mjs), with the clips' manifest and word
 * timings (data/audio/narration/dive-<dive>.json and .words.json).
 *
 * The page's own text is lit where it stands (`at`: the block carrying
 * `data-said="dive:<key>"` on the sitting page); the narrator's own words
 * (welcome, lead-ins, picture descriptions, the quiz's invitation, the
 * close) are captions, kept beside the block they lead into (`near`). A
 * lead-in is followed by its verses in the chapter's own reading, as on a
 * Path stop. The narrator waits for Play after a quiz's invitation (the
 * reader answers first) and after an interactive part's lead (the reader
 * tries it first). A picture slot's sketch, painting and swap each have a
 * part; the player says the one the reader's settings show.
 */
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { unrespellClip } from "@/lib/pronounce";
import { diveLines, slug } from "../../../scripts/audio/dive-lines.mjs";
import { quoteListen } from "./quote-listen";
import {
  breathe,
  verseTimes,
  type NarrationPart,
  type Said,
  type Timed,
} from "./stop-narration";

type Manifest = Record<
  string,
  {
    src: string;
    hash: string;
    /** the audio's own version (scripts/audio/clip-versions.mjs) */
    v?: string;
    ms: number;
    text: string;
  }
>;

type Line = {
  key: string;
  text: string;
  own: boolean;
  picture?: string;
  choice?: string;
  plays?: string;
  waits?: "answers" | "play";
};

type Art = {
  sketch?: { src: string };
  image?: { src: string; swap?: { src: string } };
};

const read = <T>(file: string): T | null => {
  const f = join(process.cwd(), file);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as T) : null;
};

/** A quote's block on the sitting page, which its reading lights. */
export const quoteSaid = (section: string, ref: string): Said =>
  diveSaid(`${section}/quote-${slug(ref)}`);

/** The block a key is read from, as the sitting page marks it. */
export const diveSaid = (key: string): Said => `dive:${key}`;

/** Where a picture's part may be said: with AI art on (its sketch) or off
 * (its painting), and with artworks with nudity shown or hidden. */
function pictureViews(dive: unknown) {
  const out = new Map<
    string,
    Pick<Extract<NarrationPart, { kind: "clip" }>, "view" | "modest">
  >();
  const walk = (o: unknown) => {
    if (!o || typeof o !== "object") return;
    const a = o as Art;
    // a sketch is Myrtle's own art, shown only with AI art on; a painting
    // beside it stands in with it off (DiveArtFigure)
    if (a.sketch?.src) out.set(a.sketch.src, { view: "ai" });
    if (a.sketch?.src && a.image?.src) out.set(a.image.src, { view: "plain" });
    if (a.image?.swap?.src) {
      out.set(a.image.src, { ...out.get(a.image.src), modest: false });
      out.set(a.image.swap.src, { ...out.get(a.image.src), modest: true });
    }
    for (const v of Object.values(o)) walk(v);
  };
  walk(dive);
  return out;
}

/** A sitting's parts in heard order, or undefined where it isn't voiced. */
export function diveScript(
  diveId: string,
  sittingId: string,
): NarrationPart[] | undefined {
  const m = read<Manifest>(`data/audio/narration/dive-${diveId}.json`);
  const dive = read<{
    sittings: { id: string; sections: string[] }[];
  }>(`content/deep-dives/${diveId}.json`);
  const sitting = dive?.sittings.find((s) => s.id === sittingId);
  if (!m || !dive || !sitting) return undefined;
  const timed =
    read<Record<string, Timed[]>>(
      `data/audio/narration/dive-${diveId}.words.json`,
    ) ?? {};
  const owners = new Set([sitting.id, ...sitting.sections]);
  const lines = (diveLines(diveId) as Line[]).filter((l) =>
    owners.has(l.key.split("/")[0]),
  );
  // every clip voiced, or the sitting isn't narrated yet
  if (lines.some((l) => !m[l.key])) return undefined;
  const views = pictureViews(dive);

  const parts: NarrationPart[] = [];
  lines.forEach((l, i) => {
    const c = m[l.key];
    const [owner, part] = l.key.split("/");
    const said = unrespellClip(c.text, timed[l.key]);
    parts.push({
      kind: "clip",
      // a new take of the same words is a new URL (release-2-review-code M3)
      src: `${c.src}?v=${c.v ?? c.hash}`,
      ms: c.ms,
      text: said.text,
      ...(said.words?.length && { words: said.words }),
      ...(l.own
        ? { caption: true as const, near: near(owner, part, l, i) }
        : { at: diveSaid(l.key) }),
      ...(l.picture && { picture: l.picture, ...views.get(l.picture) }),
    });
    if (l.plays) {
      const heard = quoteListen(l.plays, "BSB");
      const times = verseTimes(l.plays);
      if (heard)
        parts.push({
          kind: "verses",
          src: heard.src,
          start: heard.start,
          end: heard.end,
          ...(heard.gainDb && { gainDb: heard.gainDb }),
          ref: l.plays,
          at: quoteSaid(owner, l.plays),
          ...(times && { times }),
        });
    }
    if (l.waits) parts.push({ kind: "pause", ms: 0, wait: true });
  });
  return breathe(parts);

  /** The page block a caption leads into, to keep in view while it is said. */
  function near(owner: string, part: string, l: Line, i: number): Said {
    if (l.plays) return quoteSaid(owner, l.plays);
    if (part === "quiz-intro") return diveSaid(`${owner}/quiz`);
    if (part === "timeline") return diveSaid(`${owner}/timeline`);
    // an insert's lead: the insert itself
    const insert = /^(insert-\d+)-lead$/.exec(part);
    if (insert) return diveSaid(`${owner}/${insert[1]}`);
    // a welcome, an intro, a picture, the views' lead: the page's next line
    const next = lines.slice(i + 1).find((x) => !x.own);
    // the close: the bridge after it
    return diveSaid(next?.key ?? `${owner}/bridge`);
  }
}
