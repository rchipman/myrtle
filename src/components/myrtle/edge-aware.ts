"use client";
/**
 * Sets each popover sheet under the pill that opens it, kept inside the
 * screen: slid left when it would run off the right edge, opened upward when
 * there is no room below (Rob, 2026-12-10: "edge aware"). Done here, not with
 * CSS anchors, which older iPhones lack and which could only flip a sheet to
 * one side of a pill in the middle of a phone's row. The sheet is `fixed
 * inset-auto m-0`; its opener has `popovertarget` set to the sheet's id.
 */
import { useEffect } from "react";

export function useEdgeAware(ids: string[]) {
  const key = ids.join(" ");
  useEffect(() => {
    const undo = key.split(" ").map((id) => {
      const pop = document.getElementById(id);
      const btn = document.querySelector<HTMLElement>(
        `[popovertarget="${id}"]`,
      );
      if (!pop || !btn) return () => {};
      const fit = () => {
        const b = btn.getBoundingClientRect();
        const M = 8;
        pop.style.maxHeight = "";
        // the sheet's own cap (its max-h class), and its height uncapped by the screen
        const cap = parseFloat(getComputedStyle(pop).maxHeight) || Infinity;
        const w = pop.offsetWidth;
        const h = pop.offsetHeight;
        const below = innerHeight - b.bottom - 4 - M;
        const above = b.top - 4 - M;
        const down = h <= below || below >= above;
        pop.style.left = `${Math.max(M, Math.min(b.left, innerWidth - w - M))}px`;
        // capped by the room, not by today's content: a sheet whose content
        // changes while open (ChapterSheet's book list) keeps growing
        pop.style.maxHeight = `${Math.min(cap, down ? below : above)}px`;
        pop.style.top = down
          ? `${b.bottom + 4}px`
          : `${b.top - 4 - Math.min(h, above)}px`;
      };
      // refit as the content changes, for a sheet opened upward
      const ro = new ResizeObserver(() => fit());
      const onToggle = (e: Event) => {
        const open = (e as ToggleEvent).newState === "open";
        if (open) fit();
        if (open) ro.observe(pop);
        else ro.disconnect();
        const act = open ? addEventListener : removeEventListener;
        act("resize", fit);
        act("scroll", fit, true);
      };
      pop.addEventListener("toggle", onToggle);
      return () => {
        pop.removeEventListener("toggle", onToggle);
        ro.disconnect();
        removeEventListener("resize", fit);
        removeEventListener("scroll", fit, true);
      };
    });
    return () => undo.forEach((f) => f());
  }, [key]);
}

/** The one jump-menu pill: Chapters ▾ and Key ideas ▾ (design review, 2026-12-15). */
export const JUMP_PILL =
  "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-rule bg-surface-raised/70 px-3 type-ui-label text-ink-muted hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-focus";

/** The jump menus' floating sheet, placed by useEdgeAware. */
export const JUMP_SHEET =
  "fixed inset-auto m-0 max-h-[min(32rem,calc(100dvh-6rem))] overflow-y-auto";
