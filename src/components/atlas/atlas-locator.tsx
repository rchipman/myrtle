"use client";
/**
 * A small, still map of one place: the Path session's "See it" moment. The
 * same tiles and style as the Atlas, a single pin with its confidence ring,
 * and nothing to drag; the link under it opens the full Atlas there.
 */
import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { LocationConfidence } from "@/lib/content/schema";
import { CONFIDENCE_LABEL } from "./types";
import { CREDIT, mapStyle, watchTheme } from "./map-style";
import { cn } from "@/lib/cn";

export type LocatorPlace = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  confidence: LocationConfidence;
};

export function AtlasLocator({
  place,
  href,
  className,
}: {
  place: LocatorPlace;
  /** The Atlas, opened on this place (and its era). */
  href: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    let dispose = () => {};
    (async () => {
      const ml = await import("maplibre-gl");
      if (!alive || !box.current) return;
      const m = new ml.Map({
        container: box.current,
        style: mapStyle(),
        center: [place.lon, place.lat],
        zoom: 4.5,
        interactive: false,
        attributionControl: false,
        renderWorldCopies: false,
      });
      m.addControl(
        new ml.AttributionControl({ compact: true, customAttribution: CREDIT }),
        "bottom-right",
      );
      m.on("load", () =>
        box.current
          ?.querySelector(".maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show"),
      );
      const el = document.createElement("div");
      const marker = new ml.Marker({
        element: el,
        anchor: "left",
        offset: [-8, 0],
      })
        .setLngLat([place.lon, place.lat])
        .addTo(m);
      setHost(el);
      const o = watchTheme(m);
      dispose = () => {
        o.disconnect();
        marker.remove();
        m.remove();
      };
    })().catch(() => setFailed(true));
    return () => {
      alive = false;
      dispose();
    };
  }, [place.lat, place.lon]);

  return (
    <figure className={cn("space-y-2", className)}>
      <div className="atlas relative h-56 overflow-hidden rounded-md border border-rule bg-surface-sunken">
        <div className="absolute inset-0">
          <div
            ref={box}
            className="size-full"
            role="img"
            aria-label={`Map showing where ${place.name} is. ${CONFIDENCE_LABEL[place.confidence]}.`}
          />
        </div>
        {failed && (
          <p className="absolute inset-x-4 top-1/3 text-center type-ui-caption text-ink-muted">
            The map could not load.
          </p>
        )}
        {host &&
          createPortal(
            <span
              aria-hidden
              className="atlas-pin flex items-center gap-1.5"
              data-confidence={place.confidence}
            >
              <span className="atlas-dot block size-4 shrink-0 rounded-full border-2 border-ink bg-ink" />
              <span className="rounded-sm bg-page/85 px-1 font-ui text-xs leading-5 font-semibold whitespace-nowrap text-ink">
                {place.name}
              </span>
            </span>,
            host,
          )}
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 type-ui-caption text-ink-muted">
        <span>{CONFIDENCE_LABEL[place.confidence]}</span>
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          Open in the Atlas
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </figcaption>
    </figure>
  );
}
