import { modalOpen } from "@/lib/modal-open";
import { useEffect, useRef, type RefObject } from "react";

/**
 * Answer a question from the keyboard: 1, 2, 3… or the letter shown on the
 * choice (A, B, C…) picks that choice. Only while the question is on screen
 * (not inside something hidden, such as another session step) and while
 * nothing that takes typing has focus.
 */
export function useChoiceKeys(
  root: RefObject<HTMLElement | null>,
  count: number,
  pick: (i: number) => void,
  on = true,
) {
  const latest = useRef(pick);
  useEffect(() => {
    latest.current = pick;
  });
  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const el = root.current;
      if (!el || el.closest("[hidden]")) return;
      const t = e.target as HTMLElement | null;
      if (
        t?.closest("input, textarea, select, [contenteditable], dialog") ||
        modalOpen()
      )
        return;
      const k = e.key.toLowerCase();
      const i = /^[1-9]$/.test(k)
        ? Number(k) - 1
        : /^[a-z]$/.test(k)
          ? k.charCodeAt(0) - 97
          : -1;
      if (i < 0 || i >= count) return;
      e.preventDefault();
      latest.current(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [root, count, on]);
}
