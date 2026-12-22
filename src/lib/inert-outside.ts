/** The parts of an element inertOutside reads (a DOM Element has them). */
export type InertNode = {
  parentElement: InertNode | null;
  readonly children: ArrayLike<object>;
};
/** What it sets: an HTMLElement's inert (an SVG element has none). A part
 * marked data-stay-live (the celebration toasts, drawn over any layer) is
 * left as it is. */
type Settable = { inert?: boolean; dataset?: { stayLive?: string } };

/**
 * Makes everything on the page outside `keep` inert: each sibling of `keep`
 * and of each of its ancestors up to <body>, so a layer drawn over the page
 * (a full-screen skeleton) is the only thing a reader can tab into or have
 * read out, all but a part marked data-stay-live. Returns the undo, which frees only what it made inert: a part
 * that was inert already stays so.
 */
export function inertOutside(keep: InertNode): () => void {
  const made: Settable[] = [];
  // stops below the root (<html>), whose children are <head> and <body>
  for (
    let node = keep;
    node.parentElement?.parentElement;
    node = node.parentElement
  ) {
    for (const sibling of Array.from(node.parentElement.children)) {
      const s = sibling as Settable;
      if (sibling === node || s.inert !== false) continue;
      if (s.dataset?.stayLive !== undefined) continue;
      s.inert = true;
      made.push(s);
    }
  }
  return () => {
    for (const s of made) s.inert = false;
  };
}
