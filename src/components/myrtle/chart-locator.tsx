/*
 * A small, still map of one place on Myrtle's antique chart: the Path
 * session's "See it" moment and a deep dive's map lens. A pin whose ring shows
 * how sure the location is (as in the Atlas), and a link under it that opens
 * the full Atlas there. Server-rendered SVG: no map library, no tiles.
 */
import Link from "@/components/myrtle/link";
import { ArrowRight } from "lucide-react";
import { CONFIDENCE_LABEL } from "@/components/atlas/types";
import type { LocationConfidence } from "@/lib/content/schema";
import { chartFor, windowAround } from "@/lib/chart/chart";
import { cn } from "@/lib/cn";
import { AntiqueChart } from "./antique-chart";

export type LocatorPlace = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  confidence: LocationConfidence;
};

/** Height over width of the map box (aspect-[16/7]). */
const RATIO = 7 / 16;
/** Degrees of longitude in view: a region, wide enough to see where it sits. */
const SPAN = 9;

export function ChartLocator({
  place,
  href,
  className,
}: {
  place: LocatorPlace;
  /** The Atlas, opened on this place (and its era). */
  href: string;
  className?: string;
}) {
  const win = windowAround(place.lon, place.lat, SPAN, RATIO);
  const chart = chartFor(win);
  const [x, y] = chart.at(place.lon, place.lat);
  const left = (x / chart.width) * 100;
  const top = (y / chart.height) * 100;
  // The name sits to the right of the pin, or to its left near the east edge.
  const flip = left > 70;
  return (
    <figure className={cn("space-y-2", className)}>
      <div
        role="img"
        aria-label={`Map showing where ${place.name} is. ${CONFIDENCE_LABEL[place.confidence]}.`}
        className="relative aspect-[16/7] overflow-hidden rounded-md border border-rule bg-surface-sunken"
      >
        <AntiqueChart
          chart={chart}
          id={`locator-${place.id}`}
          className="text-ink-muted opacity-55"
        />
        <span
          aria-hidden
          className={cn(
            "atlas-pin absolute flex -translate-y-1/2 items-center gap-1.5",
            flip && "flex-row-reverse",
          )}
          data-confidence={place.confidence}
          style={
            flip
              ? { right: `calc(${100 - left}% - 8px)`, top: `${top}%` }
              : { left: `calc(${left}% - 8px)`, top: `${top}%` }
          }
        >
          {/* open, as the Atlas's pins are: on a filled dot the dashed and
              dotted rings can't be told from the solid one */}
          <span className="atlas-dot block size-4 shrink-0 rounded-full border-2 border-ink bg-page" />
          <span className="rounded-sm bg-page/85 px-1 font-ui text-xs leading-5 font-semibold whitespace-nowrap text-ink">
            {place.name}
          </span>
        </span>
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 type-ui-caption text-ink-muted">
        <span>{CONFIDENCE_LABEL[place.confidence]}</span>
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-ink link-underline"
        >
          Open in the Atlas
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </figcaption>
    </figure>
  );
}
