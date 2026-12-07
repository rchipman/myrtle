import { Portrait, PortraitPlaceholder } from "./portrait";
import { cn } from "@/lib/cn";

export type LocationConfidence = "certain" | "likely" | "uncertain" | "unknown";

const RING: Record<LocationConfidence, string> = {
  certain: "solid",
  likely: "dashed",
  uncertain: "dotted",
  unknown: "dotted",
};
const CONFIDENCE_LABEL: Record<LocationConfidence, string> = {
  certain: "location certain",
  likely: "location likely",
  uncertain: "location uncertain",
  unknown: "location unknown",
};

/**
 * Map marker: the subject's portrait in a medallion with a pointer tail.
 * The outer ring style shows location certainty (solid / dashed / dotted).
 * Plain HTML so it can be handed to a MapLibre Marker in M3.
 */
export function MapPin({
  name,
  portrait,
  confidence = "certain",
  size = 44,
  locked = false,
  className,
}: {
  name: string;
  portrait?: string;
  confidence?: LocationConfidence;
  size?: number;
  locked?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-flex flex-col items-center", className)}
      title={`${name} — ${CONFIDENCE_LABEL[confidence]}`}
    >
      <span
        className="relative rounded-full p-[3px]"
        style={{
          border: `2px ${RING[confidence]} var(--ink)`,
          background: "var(--page)",
          opacity: confidence === "unknown" ? 0.7 : 1,
        }}
      >
        {portrait ? (
          <Portrait id={portrait} size={size} variant="bust" locked={locked} />
        ) : (
          <PortraitPlaceholder
            size={size}
            kind="place"
            variant="bust"
            locked={locked}
          />
        )}
        <span
          aria-hidden
          className="absolute left-1/2 -bottom-[7px] size-0 -translate-x-1/2 border-x-[6px] border-t-[7px] border-x-transparent border-t-ink"
        />
      </span>
      <span className="mt-2 rounded-sm bg-page/85 px-1 font-ui text-xs font-semibold text-ink">
        {name}
      </span>
      <span className="sr-only">, {CONFIDENCE_LABEL[confidence]}</span>
    </span>
  );
}
