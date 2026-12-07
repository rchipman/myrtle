"use client";
/**
 * Book pages laid out to fit (Rob, 2026-12-06, an experiment on Genesis):
 * instead of each page scrolling on its own, a spread's content comes as
 * whole blocks (a fact, a story, a person) that are packed into as many
 * pages as the screen needs, left page then right, spread after spread.
 * Nothing splits inside a block: a paragraph is never broken. Each section
 * starts a fresh page; one that runs over carries on under a small
 * "continued" line. The blocks are measured once, off screen, at the real
 * page size, and packed again when the window changes size or the fonts
 * arrive. Phones keep one spread that scrolls.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { cn } from "@/lib/cn";

/** Space above a block, from the spacing scale; dropped at a page's top. */
export type FlowGap = 0 | 1 | 2 | 3 | 4 | 5;
const GAP: Record<FlowGap, string> = {
  0: "",
  1: "mt-(--space-1)",
  2: "mt-(--space-2)",
  3: "mt-(--space-3)",
  4: "mt-(--space-4)",
  5: "mt-(--space-5)",
};

export type FlowBlock = {
  key: string;
  node: ReactNode;
  gap?: FlowGap;
  /** A heading: never the last thing on a page. */
  keepWithNext?: boolean;
};

export type FlowSection = {
  id: string;
  /** Names a spread it starts, on the turn-the-page button. */
  title: string;
  /** Heads a page the section runs onto, e.g. "Key players, continued". */
  continued: string;
  blocks: FlowBlock[];
};

export type Flow = { label: string; sections: FlowSection[] };

/** One page: a section's blocks from `from` to `to` (exclusive). */
type FlowPage = { section: number; from: number; to: number };
/** Per flow, its pages; two to a spread. */
export type FlowLayout = Record<string, FlowPage[]>;

function measureFlow(root: HTMLElement, flow: Flow): FlowPage[] {
  const page = root.querySelector<HTMLElement>(".book-page");
  if (!page) return [];
  const cs = getComputedStyle(page);
  const avail =
    page.clientHeight -
    parseFloat(cs.paddingTop) -
    parseFloat(cs.paddingBottom) -
    1;
  const size = (el: Element | null) => {
    if (!el) return { h: 0, m: 0 };
    return {
      h: el.getBoundingClientRect().height,
      m: parseFloat(getComputedStyle(el).marginTop) || 0,
    };
  };
  const pages: FlowPage[] = [];
  flow.sections.forEach((section, s) => {
    const cont = size(root.querySelector(`[data-flow-cont="${s}"]`));
    const b = section.blocks.map((_, i) =>
      size(root.querySelector(`[data-flow-block="${s}-${i}"]`)),
    );
    let from = 0;
    let used = 0;
    let continued = false;
    for (let i = 0; i < b.length; i++) {
      const first = i === from;
      const own = b[i].h + (first && !continued ? 0 : b[i].m);
      let need = own;
      if (section.blocks[i].keepWithNext && b[i + 1])
        need += b[i + 1].m + b[i + 1].h;
      if (!first && used + need > avail) {
        pages.push({ section: s, from, to: i });
        from = i;
        continued = true;
        used = cont.h + b[i].m + b[i].h;
        continue;
      }
      used += own;
    }
    pages.push({ section: s, from, to: b.length });
  });
  return pages;
}

function ContinuedLine({ text }: { text: string }) {
  return <p className="type-ui-overline text-ink-muted">{text}</p>;
}

function FlowPageView({
  flow,
  page,
  side,
}: {
  flow: Flow;
  page: FlowPage | undefined;
  side: "left" | "right";
}) {
  const cls = `book-page book-page-${side}`;
  if (!page) return <div className={cls} />;
  const section = flow.sections[page.section];
  const continued = page.from > 0;
  return (
    <div className={cls}>
      {continued && <ContinuedLine text={section.continued} />}
      {section.blocks.slice(page.from, page.to).map((b, i) => (
        <div
          key={b.key}
          className={cn(
            "flow-root",
            i === 0 && !continued ? "" : GAP[b.gap ?? 0],
          )}
        >
          {b.node}
        </div>
      ))}
    </div>
  );
}

/** The spreads a flow makes: its pages two at a time, each named for what
 * it opens with. */
export function flowSpreads(
  flow: Flow,
  pages: FlowPage[],
): { label: string; spread: ReactNode }[] {
  const out: { label: string; spread: ReactNode }[] = [];
  for (let p = 0; p < Math.max(1, pages.length); p += 2)
    out.push({
      label: pages[p]
        ? pages[p].from > 0
          ? flow.sections[pages[p].section].continued
          : flow.sections[pages[p].section].title
        : flow.label,
      spread: (
        <section aria-label={flow.label} className="book-spread">
          <FlowPageView flow={flow} page={pages[p]} side="left" />
          <FlowPageView flow={flow} page={pages[p + 1]} side="right" />
        </section>
      ),
    });
  return out;
}

/** Before measuring, and on phones: one spread, a page per section. */
export function unflowedPages(flow: Flow): FlowPage[] {
  return flow.sections.map((s, i) => ({
    section: i,
    from: 0,
    to: s.blocks.length,
  }));
}

/**
 * Measures every flow in a hidden spread the size of the real one, and
 * measures again when that size changes or the fonts load. Null on phones.
 */
export function useFlowLayout(
  flows: Record<string, Flow>,
  stack: RefObject<HTMLElement | null>,
): { layout: FlowLayout | null; measurer: ReactNode } {
  const [layout, setLayout] = useState<FlowLayout | null>(null);
  const [round, setRound] = useState(0);
  const [wide, setWide] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const ids = Object.keys(flows);
  const measuring = wide && ids.length > 0 && round > 0;

  useEffect(() => {
    const mq = matchMedia("(min-width: 48rem)");
    const on = () => {
      setWide(mq.matches);
      setRound((r) => r + 1);
    };
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Measure again when the book's frame changes size or the fonts arrive.
  const again = useCallback(() => setRound((r) => r + 1), []);
  useEffect(() => {
    const el = stack.current;
    if (!el) return;
    let last = "";
    const ro = new ResizeObserver(([e]) => {
      const key = `${Math.round(e.contentRect.width)}x${Math.round(e.contentRect.height)}`;
      if (key !== last) {
        last = key;
        again();
      }
    });
    ro.observe(el);
    document.fonts?.ready.then(again);
    return () => ro.disconnect();
  }, [stack, again]);

  const [measured, setMeasured] = useState(0);
  // Runs after each render: it measures only when a new round is waiting.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!measuring || measured === round || !box.current) return;
    const next: FlowLayout = {};
    for (const id of ids) {
      const root = box.current.querySelector<HTMLElement>(
        `[data-flow="${id}"]`,
      );
      if (root) next[id] = measureFlow(root, flows[id]);
    }
    setLayout(next);
    setMeasured(round);
  });

  const measurer =
    measuring && measured !== round ? (
      <div ref={box} aria-hidden inert className="book-flow-measure">
        {ids.map((id) => (
          <div key={id} data-flow={id} className="book-spread">
            <div className="book-page book-page-left">
              {flows[id].sections.map((section, s) => (
                <div key={section.id}>
                  <div data-flow-cont={s} className="flow-root">
                    <ContinuedLine text={section.continued} />
                  </div>
                  {section.blocks.map((b, i) => (
                    <div
                      key={b.key}
                      data-flow-block={`${s}-${i}`}
                      className={cn("flow-root", GAP[b.gap ?? 0])}
                    >
                      {b.node}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    ) : null;

  return { layout: wide ? layout : null, measurer };
}
