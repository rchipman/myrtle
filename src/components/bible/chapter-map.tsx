"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MlMap } from "maplibre-gl";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Map as MapIcon, X } from "lucide-react";
import { useReaderPanel } from "./reader-shell";
import {
  addBookLayers,
  chapterBounds,
  focusOn,
  showChapter,
} from "@/components/atlas/book-layers";
import { addPatterns, mapStyle } from "@/components/atlas/map-style";
import { loadBook } from "@/components/atlas/load-book";
import type { AtlasBook } from "@/components/atlas/types";
import { atlasBookHref } from "@/lib/atlas-href";

/**
 * The chapter on a small live map, docked at the foot of the reader's panel
 * on a wide screen, under what the panel shows (Rob, 2026-12-07: "split the
 * panel and put the map sticky on the bottom"): the places this chapter names,
 * the book's key events so far, and what was named before, faint. Shown when a
 * place's entry opens or an "On the map" link asks; closed with its X.
 */
export function ChapterMap({
  book,
  chapter,
  title,
}: {
  /** Myrtle's id for the book ("genesis"). */
  book: string;
  chapter: number;
  /** "Genesis 4". */
  title: string;
}) {
  const panel = useReaderPanel();
  const ask = panel?.map ?? null;
  const open = Boolean(ask);
  const focus = ask?.focus ?? null;
  const [data, setData] = useState<AtlasBook | null>(null);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    loadBook(book).then(
      (b) => alive && setData(b),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [open, book]);

  // the map itself, made once the book is in and the dock is open
  useEffect(() => {
    if (!open || !data || !box.current) return;
    let alive = true;
    let m: MlMap | undefined;
    let theme: MutationObserver | undefined;
    const fit = { padding: 36, maxZoom: 8, duration: 0 };
    (async () => {
      const ml = await import("maplibre-gl");
      if (!alive || !box.current) return;
      const bounds = chapterBounds(data, chapter);
      m = new ml.Map({
        container: box.current,
        style: mapStyle(),
        ...(bounds
          ? { bounds, fitBoundsOptions: fit }
          : { center: [35.2, 31.8], zoom: 5 }),
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        renderWorldCopies: false,
      });
      m.touchZoomRotate.disableRotation();
      addPatterns(m);
      m.addControl(
        new ml.AttributionControl({ compact: true }),
        "bottom-right",
      );
      m.on("style.load", () => addBookLayers(m!, data, chapter));
      m.once("load", () => {
        // framed again now the dock has its size
        m!.resize();
        if (bounds) m!.fitBounds(bounds, fit);
        // the credit starts folded: the (i) opens it
        box.current
          ?.querySelector(".maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show");
      });
      theme = new MutationObserver(() => m?.setStyle(mapStyle()));
      theme.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-contrast"],
      });
      map.current = m;
    })();
    return () => {
      alive = false;
      theme?.disconnect();
      m?.remove();
      map.current = null;
    };
  }, [open, data, chapter]);

  // the place or event asked for: marked, and in view
  useEffect(() => {
    const m = map.current;
    if (!m || !data) return;
    const mark = () => {
      showChapter(m, chapter);
      focusOn(m, data, focus);
      const p =
        data.places.find((x) => x.id === focus) ??
        data.events.find((x) => x.id === focus);
      if (p && !m.getBounds().contains([p.lon, p.lat]))
        m.easeTo({ center: [p.lon, p.lat] });
    };
    if (m.getLayer("book-now")) mark();
    else m.once("idle", mark);
  }, [focus, data, chapter]);

  if (!open) return null;
  const here = data
    ? data.places.filter((p) => p.verses[chapter]).length +
      data.events.filter((e) => e.chapter === chapter).length
    : 1;
  return (
    <section
      aria-label={`${title} on the map`}
      className="hidden shrink-0 border-t border-rule bg-surface-raised lg:block"
    >
      <header className="flex items-center gap-2 py-1 pr-1.5 pl-5">
        <MapIcon aria-hidden className="size-4 shrink-0 text-ink-muted" />
        <h2 className="min-w-0 flex-1 truncate type-ui-label text-ink">
          On the map
        </h2>
        <Link
          href={atlasBookHref(book, chapter, focus ?? undefined)}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 type-ui-caption text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
        >
          Open the Atlas
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
        <button
          type="button"
          onClick={panel?.closeMap}
          aria-label="Close the map"
          className="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
        >
          <X aria-hidden className="size-4" />
        </button>
      </header>
      <div className="relative h-72 bg-map-land">
        {/* MapLibre makes its container position: relative, so it fills a box */}
        <div ref={box} className="size-full" />
        {(failed || (data && here === 0)) && (
          <p className="absolute inset-x-3 bottom-3 rounded-md bg-surface-raised/95 px-3 py-2 type-ui-caption text-ink-muted shadow-raised">
            {failed
              ? "The map could not load."
              : "This chapter names no place we can pin. The faint dots are the places named before it."}
          </p>
        )}
      </div>
    </section>
  );
}
