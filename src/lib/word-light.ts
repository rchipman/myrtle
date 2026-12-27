/**
 * The word light: one CSS Custom Highlight per name, replaced word by word
 * (the Path's narrator, stop-narrator.tsx; the reader's read-along).
 *
 * Safari on iPhone can leave the old word painted when the light moves on
 * (word-light-drop-cap-stuck, Rob 2026-12-22: the drop cap and the title's
 * last word stayed lit while the voice read on): WebKit doesn't always
 * repaint the place a highlight leaves, worst from a floated drop cap or
 * another block, nor always the place it lands (a name's chip, Rob: "The
 * underlined glossary words are not being highlighted"). So each time the
 * light moves, the elements the old and the new word sit in are marked
 * data-word-repaint through a painted frame, which changes their outline
 * (globals.css, invisible) and makes the browser paint them afresh.
 */

const shown = new Map<string, Range>();

/** Lights `range` under `name`, or nothing; clears the old word's paint. */
export function setWordLight(name: string, range?: Range, priority = 0) {
  const old = shown.get(name);
  if (range) {
    const h = new Highlight(range);
    h.priority = priority;
    CSS.highlights.set(name, h);
    shown.set(name, range);
  } else {
    CSS.highlights.delete(name);
    shown.delete(name);
  }
  if (old === range) return;
  if (old) repaint(old);
  // and where it lands: Safari on iPhone could miss painting a word inside
  // a glossary chip (a button) too (word-light-glossary-words)
  if (range) repaint(range);
}

/** The elements a range's ends sit in, each once. */
export function rangeHosts(range: Range): Element[] {
  const hosts = new Set<Element>();
  for (const node of [range.startContainer, range.endContainer]) {
    const el = node.nodeType === 1 ? (node as Element) : node.parentElement;
    if (el) hosts.add(el);
  }
  return [...hosts];
}

function repaint(range: Range) {
  const hosts = rangeHosts(range);
  for (const el of hosts) el.setAttribute("data-word-repaint", "");
  // two frames: set outside a frame (a part ending, the reader closing),
  // one frame could take it off before any paint (Codex, 09382bde)
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      for (const el of hosts) el.removeAttribute("data-word-repaint");
    }),
  );
}

/**
 * The same light as boxes behind the text, with rounded corners
 * (word-light-rounded, Rob 2026-12-22: "a rounded corner rather than 90
 * degree corners, like the ones in the caption box"). The Custom Highlight
 * API paints only a square background, so the word light is drawn this way
 * on Path slides and in Bible chapters, in every browser; the reader's
 * verse wash uses it too where the API can't paint. Boxes are measured from
 * the range inside a host (the chapter's text, else the word's block) and
 * placed again when the host is resized or the page reflows.
 */
const BLOCKS = "p, li, h1, h2, h3, h4, h5, h6, blockquote, figcaption, dd, dt";

const boxed = new Map<
  string,
  { range: Range; host: HTMLElement; ro: ResizeObserver }
>();

function hostOf(range: Range): HTMLElement | undefined {
  const el =
    range.startContainer.nodeType === 1
      ? (range.startContainer as Element)
      : range.startContainer.parentElement;
  const host = el?.closest(".read-scripture") ?? el?.closest(BLOCKS) ?? el;
  // a solid block between the two (an answer's row in its list item) would
  // cover boxes laid behind it in the host: the light goes inside that block
  // (question-choices-lit-as-read)
  for (let b = el; b && b !== host; b = b.parentElement)
    if (isSolidBlock(b)) return b as HTMLElement;
  return host instanceof HTMLElement ? host : undefined;
}

function isSolidBlock(el: Element) {
  const { display, backgroundColor, backgroundImage } = getComputedStyle(el);
  return (
    el instanceof HTMLElement &&
    !/^(inline$|contents)/.test(display) &&
    (backgroundImage !== "none" ||
      !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(backgroundColor))
  );
}

const borderRight = (el: HTMLElement) =>
  parseFloat(getComputedStyle(el).borderRightWidth) || 0;

function draw(name: string, range: Range, host: HTMLElement) {
  for (const old of host.querySelectorAll(`:scope > [data-lit="${name}"]`))
    old.remove();
  const at = host.getBoundingClientRect();
  // a touch of room so the round doesn't clip the letters
  const pad = name === "read-verse" ? 0 : 2;
  for (const r of range.getClientRects()) {
    if (!r.width) continue;
    const box = document.createElement("span");
    box.dataset.lit = name;
    box.setAttribute("aria-hidden", "true");
    box.className = `read-lit read-lit-${name}`;
    // kept inside the host at both ends: a word that starts or ends a line
    // sits on the column's edge, where a clipping column (the dive's
    // overflow-x-clip) would cut its round square (dive-narration-player)
    // Only the pad is given up, never the word: measured from the padding
    // box, as the box is placed.
    const x = at.left + host.clientLeft;
    // unrounded (clientWidth rounds, and a block as wide as its words, a
    // heading in a row, ends a fraction past it)
    const inner = at.width - host.clientLeft - borderRight(host);
    const word = [r.left - x, r.right - x];
    const from = word[0] >= -0.5 ? Math.max(0, word[0] - pad) : word[0] - pad;
    const to =
      word[1] <= inner + 0.5 ? Math.min(inner, word[1] + pad) : word[1] + pad;
    box.style.left = `${from + host.scrollLeft}px`;
    box.style.top = `${r.top - at.top - host.clientTop + host.scrollTop}px`;
    box.style.width = `${to - from}px`;
    box.style.height = `${r.height}px`;
    host.append(box);
  }
}

/** Lights `range` under `name` as rounded boxes, or nothing. */
export function setWordBoxes(name: string, range?: Range) {
  const old = boxed.get(name);
  if (old) {
    old.ro.disconnect();
    boxed.delete(name);
  }
  // every box of this name, wherever the last host was
  for (const b of document.querySelectorAll(`[data-lit="${name}"]`)) b.remove();
  const host = range && hostOf(range);
  if (!range || !host) return;
  host.classList.add("read-lit-host");
  draw(name, range, host);
  const ro = new ResizeObserver(() => draw(name, range, host));
  ro.observe(host);
  boxed.set(name, { range, host, ro });
}
