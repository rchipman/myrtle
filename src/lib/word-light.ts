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
