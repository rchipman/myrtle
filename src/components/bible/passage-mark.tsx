"use client";
import { useEffect } from "react";

const HASH = /^#passage-(\d+)-(\d+)$/;
const PREFIXES = ["bsb", "kjv"];

/**
 * A link that says "this passage" (`#passage-16-18`, from a Path or an idea's
 * Go further) lands with those verses marked and centred, so the reader sees
 * the story in its chapter. The mark is only a wash; it is not a saved mark.
 */
export function PassageMark() {
  useEffect(() => {
    const m = HASH.exec(location.hash);
    if (!m) return;
    const from = Number(m[1]);
    if (from < 1 || from > 200) return;
    const to = Math.min(Number(m[2]), 200);
    const els: Element[] = [];
    for (let v = from; v <= to; v++) {
      const found = PREFIXES.flatMap(
        (p) => document.getElementById(`${p}-v${v}`) ?? [],
      );
      if (v > from && found.length === 0) break;
      els.push(...found);
    }
    // a whole chapter is just the chapter: no wash over all of it
    const last = PREFIXES.some((p) =>
      document.getElementById(`${p}-v${to + 1}`),
    );
    if (from === 1 && !last) return;
    for (const el of els) el.setAttribute("data-passage", "");
    els
      .find((el) => el.checkVisibility())
      ?.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    return () => els.forEach((el) => el.removeAttribute("data-passage"));
  }, []);
  return null;
}
