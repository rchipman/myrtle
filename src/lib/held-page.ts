import { holdPage, reducedMotion, takeTravel } from "./path-travel";

/**
 * The page being left, kept on screen until the next one is ready to be seen
 * (path-transition-pop-ins). The move between two Path stops crosses two page
 * changes, and a page goes the moment the next one is put in, pictures loaded
 * or not. So as it goes, a still copy of it is laid over the window: the deck
 * lies over the board until the board is drawn, then slides off it; the board
 * lies under the next deck as that slides up.
 *
 * The copy sits straight on the body, outside React, and is only a picture:
 * inert, hidden from screen readers, without ids or the hooks code looks for.
 * Take it in a layout effect's cleanup, which runs before the old page is
 * hidden and in the same frame as the new one is put in.
 */
let held: {
  el: HTMLElement;
  card: HTMLElement | null;
  free: () => void;
} | null = null;

/** Longest a copy stays if nothing comes to take it (the next page failed). */
const GIVE_UP_MS = 12_000;

/** Attributes that make a node findable or part of a group; a copy has none. */
const HOOKS = [
  "name",
  "autofocus",
  "data-go-on",
  "data-moving",
  "aria-live",
  "role",
];

/** Never copied: what makes a sound, and what opens over the page. */
const LEFT_OUT = "audio, video, script, [popover], dialog";

/** A copy of `node` as it looks now, noting which copy is whose. */
function copy(node: Node, pairs: Map<Element, Element>): Node | null {
  if (node instanceof Element && node.matches(LEFT_OUT)) return null;
  const dup = node.cloneNode(false);
  if (!(node instanceof Element) || !(dup instanceof Element)) return dup;
  pairs.set(node, dup);
  for (const h of HOOKS) dup.removeAttribute(h);
  if (dup instanceof HTMLImageElement && node instanceof HTMLImageElement) {
    // the very file on screen, painted with the copy's first frame; one not
    // loaded (a stop far off the window) is not fetched for the copy
    dup.removeAttribute("srcset");
    dup.removeAttribute("sizes");
    if (node.naturalWidth) {
      dup.loading = "eager";
      dup.decoding = "sync";
      dup.src = node.currentSrc;
    } else {
      dup.removeAttribute("src");
      dup.alt = "";
    }
  }
  // the steps not showing: nothing of them is seen
  if (node instanceof HTMLElement && node.hidden) return dup;
  for (const child of node.childNodes) {
    const c = copy(child, pairs);
    if (c) dup.append(c);
  }
  if (
    (node instanceof HTMLTextAreaElement &&
      dup instanceof HTMLTextAreaElement) ||
    (node instanceof HTMLInputElement &&
      dup instanceof HTMLInputElement &&
      node.type !== "file")
  )
    dup.value = node.value;
  if (node instanceof HTMLCanvasElement && dup instanceof HTMLCanvasElement)
    if (node.width && node.height) dup.getContext("2d")?.drawImage(node, 0, 0);
  return dup;
}

/** Ids of the copy's own, with its drawings' masks and gradients following:
 * those of a hidden page draw nothing. */
function ownIds(root: Element) {
  const own = (id: string) => `held-${id}`;
  const ids = new Set<string>();
  for (const el of root.querySelectorAll("[id]")) {
    ids.add(el.id);
    el.id = own(el.id);
  }
  for (const el of root.querySelectorAll("svg, svg *"))
    for (const a of [...el.attributes]) {
      if (!a.value.includes("#")) continue;
      const v = a.value
        .replace(/url\((["']?)#([^)"']+)\1\)/g, (all, _q, id: string) =>
          ids.has(id) ? `url(#${own(id)})` : all,
        )
        .replace(/^#(.+)$/, (all, id: string) =>
          ids.has(id) ? `#${own(id)}` : all,
        );
      if (v !== a.value) a.value = v;
    }
}

/** Moving things keep their place: a drift goes on from where it was, an
 * entrance already played is not played again, and whatever was part way (a
 * tap skipped the travel) stays part way. */
function keepMotion(
  el: Element,
  roots: Element[],
  pairs: Map<Element, Element>,
) {
  const fresh = new Set(el.getAnimations({ subtree: true }));
  for (const a of roots.flatMap((r) => r.getAnimations({ subtree: true }))) {
    const fx = a.effect;
    if (!(fx instanceof KeyframeEffect) || !fx.target || fx.pseudoElement)
      continue;
    const dup = pairs.get(fx.target);
    if (!(dup instanceof HTMLElement || dup instanceof SVGElement)) continue;
    if (a instanceof CSSAnimation) {
      const twin = dup
        .getAnimations()
        .find(
          (b) =>
            b instanceof CSSAnimation && b.animationName === a.animationName,
        );
      if (twin) {
        twin.currentTime = a.currentTime;
        fresh.delete(twin);
      }
      continue;
    }
    const now = getComputedStyle(fx.target);
    for (const k of fx.getKeyframes())
      for (const p of Object.keys(k)) {
        if (["offset", "computedOffset", "easing", "composite"].includes(p))
          continue;
        const css = p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
        dup.style.setProperty(css, now.getPropertyValue(css));
        dup.style.setProperty("transition", "none");
      }
  }
  for (const a of fresh)
    if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
}

/** Keep `parts` of the page being left on screen, over the page at `next`.
 * Gone before it is painted if the reader went somewhere else instead, and
 * nothing under reduced motion, a plain cut. `top` is how far down the window
 * the page began, taken before the change: by now both pages are in, and
 * nothing is where it was. */
export function holdView(parts: Element[], next: string, top = 0) {
  const seen = parts.filter((p) => p.getClientRects().length);
  // one is up already (a window with no room for the board): it stays
  if (held || !seen.length || reducedMotion()) return;
  const el = document.createElement("div");
  el.dataset.held = "";
  el.inert = true;
  el.ariaHidden = "true";
  // the same gutters as the page's own (the focus layout's main)
  el.className = "fixed inset-0 z-60 overflow-hidden px-6 md:px-12";
  const ground = document.createElement("div");
  ground.className = "absolute inset-0 -z-20 bg-page";
  el.append(ground);
  const pairs = new Map<Element, Element>();
  for (const p of seen) {
    const c = copy(p, pairs);
    if (c) el.append(c);
  }
  ownIds(el);
  // first in the body, so once let down (`layUnder`) the next deck is over it
  document.body.prepend(el);
  if (top) {
    el.style.top = `${top}px`;
    ground.style.top = `${-top}px`;
  }
  for (const [from, to] of pairs)
    if (from.scrollTop || from.scrollLeft) {
      to.scrollTop = from.scrollTop;
      to.scrollLeft = from.scrollLeft;
    }
  keepMotion(el, seen, pairs);
  const lock = holdPage(1, "forwards");
  const timer = window.setTimeout(dropView, GIVE_UP_MS);
  window.addEventListener("popstate", dropView);
  requestAnimationFrame(() => {
    if (held?.el !== el || location.pathname === next) return;
    dropView();
    takeTravel();
  });
  held = {
    el,
    card: el.querySelector<HTMLElement>(".focus-card"),
    free: () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", dropView);
      lock.cancel();
    },
  };
}

/** A page being left is still on screen. */
export const viewHeld = () => !!held;

/** Take the copy away at once. */
export function dropView() {
  held?.free();
  held?.el.remove();
  held = null;
}

/** The held deck slides off what came next; round its card, the page it lay
 * on fades out with it. */
export function slideViewAway(move: { duration: number; easing: string }) {
  const h = held;
  if (!h) return;
  for (const el of h.el.querySelectorAll(":scope > .-z-20, .idea-backdrop"))
    el.animate({ opacity: 0 }, { duration: move.duration, fill: "forwards" });
  const gone = (h.card ?? h.el).animate(
    { translate: ["0 0", "0 110%"] },
    { ...move, fill: "forwards" },
  );
  gone.onfinish = () => held === h && dropView();
}

/** The next deck slides up: the held page lies under it, and goes once
 * `up` is done, fading where a framed card leaves some of it in sight. */
export function layUnder(up: Animation) {
  const h = held;
  if (!h) return;
  h.el.style.zIndex = "0";
  up.onfinish = () => {
    if (held !== h) return;
    h.el.animate(
      { opacity: [1, 0] },
      { duration: 300, fill: "forwards" },
    ).onfinish = () => held === h && dropView();
  };
}

/** Resolves once every picture in sight within `el` is ready to paint, or
 * after `most` ms: a slow line never keeps the reader waiting on it. */
export async function picturesIn(el: Element, most: number) {
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  // measured once the page has taken its size
  await frame();
  const waits = [...el.querySelectorAll("img")]
    .filter((img) => {
      const r = img.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.bottom > 0 &&
        r.right > 0 &&
        r.top < innerHeight &&
        r.left < innerWidth
      );
    })
    .map((img) => img.decode());
  await Promise.race([
    Promise.allSettled(waits),
    new Promise((r) => setTimeout(r, most)),
  ]);
  // what waited on a load (the scene) is put on by now, and drawn
  await frame();
  await frame();
}
