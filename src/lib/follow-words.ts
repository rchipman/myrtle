/**
 * The word being said, found on the page and lit where it stands, and kept
 * in view: the Path stop's follow along (path-narration-follow-along), a
 * dive's sitting and a question read aloud (questions-read-aloud) alike.
 */
import type { NarrationPart } from "@/lib/content/stop-narration";
import {
  alignTimed,
  joinText,
  SHOWN_WORD,
  TEXT_BLOCK,
  versePieces,
  type Lit,
} from "@/lib/path-follow";
import { setWordBoxes } from "@/lib/word-light";

/** Takes every follow-along mark off the page. */
export function unmark() {
  for (const el of document.querySelectorAll(
    "[data-said][data-now], [data-said] [data-v][data-now]",
  ))
    el.removeAttribute("data-now");
  setWordBoxes(WORD);
}

/** The highlight on the word being said (globals.css, the reader's look). */
const WORD = "follow-word";

/** Lights one word, or none. Where the browser can't paint highlights the
 * block's wash stands alone. */
export function lightWord(range: Range | undefined) {
  setWordBoxes(WORD, range);
}

/** A said word's place on the page, by its index in the part's words. */
export type WordRanges = (word: number) => Range | undefined;

/** Text inside a block that is not its words (as the reader skips them). */
const NOT_TEXT =
  'sup, svg, [popover], [aria-hidden="true"], [role="tooltip"], .sr-only';

function textNodes(roots: HTMLElement[]) {
  const nodes: Text[] = [];
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        const skip = n.parentElement?.closest(NOT_TEXT);
        return skip && root.contains(skip)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT;
      },
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode())
      nodes.push(n as Text);
  }
  return nodes;
}

/**
 * Where each word of the marked part sits on the page. A clip's words are
 * found among the block's own words in order (alignTimed: the clip is the
 * block as spoken, so a ref or note it leaves out is passed over); a
 * verse's, by their offsets in the verse's BSB text, as the reader finds
 * them. Nothing where the part has no timings: the block's mark stands.
 */
export function wordRanges(
  p: NarrationPart | undefined,
  now: Lit,
  blocks: HTMLElement[],
): {
  at: WordRanges;
  blockStart?: Array<number | undefined>;
  /** The block each said word was found in. */
  blockOf?: Array<number | undefined>;
} {
  const none = { at: (() => undefined) as WordRanges };
  if (!p || p.kind === "pause") return none;
  if (p.kind === "clip") {
    // a caption's words are lit in its band, not looked for on the page
    if (!p.words?.length || p.caption) return none;
    // a block's words across its text nodes, so a word split by markup (a
    // drop cap's first letter) is still one word
    const shown: Array<{ range: () => Range; text: string; block: number }> =
      [];
    for (const [bi, block] of blocks.entries()) {
      const nodes = textNodes([block]);
      // a label above its line is two words, not one run together
      const { all, starts } = joinText(
        nodes.map((n) => ({
          data: n.data,
          block: n.parentElement?.closest(TEXT_BLOCK),
        })),
      );
      const spot = (at: number): [Text, number] => {
        let i = starts.length - 1;
        while (i > 0 && starts[i] > at) i--;
        return [nodes[i], at - starts[i]];
      };
      for (const m of all.matchAll(SHOWN_WORD)) {
        const from = m.index;
        const to = from + m[0].length;
        shown.push({
          text: m[0],
          block: bi,
          range: () => {
            const r = document.createRange();
            r.setStart(...spot(from));
            // the end falls in the node holding its last letter
            const [node, at] = spot(to - 1);
            r.setEnd(node, at + 1);
            return r;
          },
        });
      }
    }
    const made: Range[] = [];
    const map = alignTimed(
      p.text,
      p.words,
      shown.map((w) => w.text),
    );
    // when each block's first word is said, in ms into the clip
    const blockStart: Array<number | undefined> = [];
    map.forEach((k, i) => {
      const b = shown[k]?.block;
      if (b !== undefined) blockStart[b] ??= p.words![i][2];
    });
    return {
      blockStart,
      blockOf: map.map((k) => shown[k]?.block),
      at: (word) => {
        const k = map[word] ?? -1;
        // one range per word, so the frame loop sees the same word unchanged
        return k < 0 ? undefined : (made[k] ??= shown[k].range());
      },
    };
  }
  const words = p.times?.find((t) => t.v === now.verse)?.words;
  if (!words?.length || now.verse === undefined) return none;
  // the verse in the BSB as shown (the other translation's is hidden, and
  // the reading's offsets are the BSB's)
  const bsb = (el: HTMLElement) => {
    const tr = el.closest<HTMLElement>("[data-tr]")?.dataset.tr;
    return (!tr || tr === "BSB") && el.getClientRects().length > 0;
  };
  // found when first lit, not when marked: the quote's card may still be
  // turning into view, and a translation switched mid-verse is followed
  const verseNodes = () => {
    let spans = blocks
      .flatMap((b) => versePieces(b, now.verse!, now.run))
      .filter(bsb);
    // a quote of one verse has no verse marks: its passage is the verse
    if (!spans.length)
      spans = blocks
        .flatMap((b) => [...b.querySelectorAll<HTMLElement>("blockquote")])
        .filter((q) => bsb(q) && !q.querySelector("[data-v]"));
    return textNodes(spans);
  };
  const made = new Map<number, Range>();
  return {
    at: (word) => {
      let r = made.get(word);
      if (!r && (r = verseWord(word))) made.set(word, r);
      return r;
    },
  };
  function verseWord(word: number) {
    const w = words![word];
    if (!w) return undefined;
    const [from, to] = w;
    const range = document.createRange();
    let at = 0;
    let started = false;
    for (const n of verseNodes()) {
      const len = n.data.length;
      if (!started && from < at + len) {
        range.setStart(n, from - at);
        started = true;
      }
      if (started && to <= at + len) {
        range.setEnd(n, to - at);
        return range;
      }
      at += len;
    }
    return undefined;
  }
}

/**
 * Scrolls what is being read back into the comfortable band of its scroller,
 * only when it has left it, as the reader keeps its voice in view; up and
 * down only, so a deck's track never slides. Reduced motion: no glide.
 */
export function keepInView(
  el: HTMLElement,
  rect?: DOMRect,
  /** A floating player the lines keep clear of, its caption included (the
   * dive's pill), in place of the foot bar's fixed reserve. */
  clearOf?: HTMLElement | null,
) {
  let box: HTMLElement | null = el.parentElement;
  while (box) {
    const y = getComputedStyle(box).overflowY;
    if ((y === "auto" || y === "scroll") && box.scrollHeight > box.clientHeight)
      break;
    box = box.parentElement;
  }
  const frame = box?.getBoundingClientRect() ?? {
    top: 0,
    bottom: window.innerHeight,
  };
  // clear of the top controls and the foot bar
  const top = frame.top + (box ? 24 : 96);
  const player = clearOf
    ? Math.min(
        ...[clearOf, ...clearOf.querySelectorAll(".narr-band[data-shown]")].map(
          (p) => p.getBoundingClientRect().top,
        ),
      ) - 16
    : Infinity;
  // a short screen (a phone on its side) under a tall caption leaves no
  // room clear of the player: the foot bar's reserve stands then
  const reserve = frame.bottom - (box ? 24 : 120);
  const bottom = player - top >= 120 ? Math.min(reserve, player) : reserve;
  const r = rect ?? el.getBoundingClientRect();
  if (r.top >= top && (r.bottom <= bottom || r.height > bottom - top)) return;
  const by = r.top - (top + (bottom - top) * 0.25);
  const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
  (box ?? window).scrollBy({ top: by, behavior });
}
