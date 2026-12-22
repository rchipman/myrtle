/**
 * A small protocol between a Path session's Back / Continue (session-steps)
 * and a step that has its own sequence inside it (the idea cards, the Check
 * questions). The inner part marks its root with `data-flow` and keeps its
 * place in data attributes; the session reads them on "flow-change" and asks
 * it to move with "flow-go" (detail +1 or -1). So one Continue button carries
 * the reader through cards and questions, then on to the next step.
 */
import { useEffect, useRef, type RefObject } from "react";

export type FlowState = {
  /** There is more inside this step: Continue moves within it. */
  more: boolean;
  /** Continue waits: the reader has to do something first (answer). */
  wait?: boolean;
  /** Back moves within it, not to the previous step. */
  back: boolean;
  /** Continue's label while there is more, e.g. "Next card". */
  label: string;
  /** A quieter second part, e.g. "3 of 6". */
  sub?: string;
  /** Where it is, counted from 0, and how many parts it has: the session's
   * progress bar splits the step's segment into these. */
  at?: number;
  count?: number;
  go: (dir: 1 | -1) => void;
  /** Jump straight to part `i` (a stop's parts list), where it can. */
  to?: (i: number) => void;
};

export type FlowSnapshot = Omit<FlowState, "go">;

export const FLOW_CHANGE = "flow-change";
export const FLOW_GO = "flow-go";
export const FLOW_TO = "flow-to";

export function useFlowTarget(
  root: RefObject<HTMLElement | null>,
  state: FlowState,
) {
  const go = useRef(state.go);
  const to = useRef(state.to);
  useEffect(() => {
    go.current = state.go;
    to.current = state.to;
  });
  const { more, wait, back, label, sub, at, count } = state;
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const set = (name: string, value: string) =>
      el.setAttribute(`data-flow${name}`, value);
    set("", "");
    set("-more", more ? "1" : "");
    set("-wait", wait ? "1" : "");
    set("-back", back ? "1" : "");
    set("-label", label);
    set("-sub", sub ?? "");
    set("-at", at === undefined ? "" : String(at));
    set("-count", count === undefined ? "" : String(count));
    el.dispatchEvent(new CustomEvent(FLOW_CHANGE, { bubbles: true }));
  }, [root, more, wait, back, label, sub, at, count]);
  // gone: the session must stop reading its last snapshot (more: true), or
  // the foot bar and Play stick (flow-clear-on-unmount)
  useEffect(() => {
    const el = root.current;
    const parent = el?.parentElement;
    return () => {
      if (el) releaseFlow(el, parent);
    };
  }, [root]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onGo = (e: Event) =>
      go.current(Number((e as CustomEvent).detail) as 1 | -1);
    const onTo = (e: Event) => to.current?.(Number((e as CustomEvent).detail));
    el.addEventListener(FLOW_GO, onGo);
    el.addEventListener(FLOW_TO, onTo);
    return () => {
      el.removeEventListener(FLOW_GO, onGo);
      el.removeEventListener(FLOW_TO, onTo);
    };
  }, [root]);
}

const FLOW_ATTRS = [
  "",
  "-more",
  "-wait",
  "-back",
  "-label",
  "-sub",
  "-at",
  "-count",
];

/**
 * A flow target is going: take its marks off and tell the session. The
 * element may already be out of the page, so the news goes up from the
 * parent it had.
 */
export function releaseFlow(
  el: Pick<Element, "removeAttribute">,
  parent: Pick<Element, "dispatchEvent"> | null | undefined,
) {
  for (const name of FLOW_ATTRS) el.removeAttribute(`data-flow${name}`);
  parent?.dispatchEvent(new CustomEvent(FLOW_CHANGE, { bubbles: true }));
}

/** The flow inside an element (a session step), as last published. */
export function readFlow(
  scope: HTMLElement | null | undefined,
): FlowSnapshot | null {
  const el = scope?.querySelector<HTMLElement>("[data-flow]");
  if (!el) return null;
  return {
    more: el.dataset.flowMore === "1",
    wait: el.dataset.flowWait === "1",
    back: el.dataset.flowBack === "1",
    label: el.dataset.flowLabel ?? "",
    sub: el.dataset.flowSub || undefined,
    at: el.dataset.flowAt ? Number(el.dataset.flowAt) : undefined,
    count: el.dataset.flowCount ? Number(el.dataset.flowCount) : undefined,
  };
}

export function sendFlow(scope: HTMLElement | null | undefined, dir: 1 | -1) {
  scope
    ?.querySelector("[data-flow]")
    ?.dispatchEvent(new CustomEvent(FLOW_GO, { detail: dir }));
}

/** Jump the flow inside a step straight to its part `i` (from 0). */
export function sendFlowTo(scope: HTMLElement | null | undefined, i: number) {
  scope
    ?.querySelector("[data-flow]")
    ?.dispatchEvent(new CustomEvent(FLOW_TO, { detail: i }));
}
