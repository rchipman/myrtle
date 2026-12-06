import { useId } from "react";
import { cn } from "@/lib/cn";

const SIZES = {
  /** An arc of a long book, in a row beside its book. */
  xs: { w: 14, h: 34, text: "text-[9px]" },
  /** In the celebration, beside its title. */
  toast: { w: 30, h: 64, text: "text-[10px]" },
  /** The shelf of all 66 books on My Journey. */
  sm: { w: 26, h: 112, text: "text-[10px]" },
  /** A bookmark beside its card, and in the celebration. */
  md: { w: 40, h: 120, text: "text-xs" },
} as const;

/**
 * A ribbon bookmark with a swallow-tail foot: the reward for reading a book
 * of the Bible (or one arc of a long book). Distinct from cards (key ideas)
 * and medallions (journey stations). Unbegun, it is a cream outline; begun,
 * it fills from the top as chapters are read; earned, it is solid ink. The
 * label runs down the ribbon like a book spine.
 */
export function Bookmark({
  label,
  size = "sm",
  fill = 0,
  earned = false,
  className,
}: {
  label: string;
  size?: keyof typeof SIZES;
  /** Share of chapters read, 0–1 (ignored once earned). */
  fill?: number;
  earned?: boolean;
  className?: string;
}) {
  const clip = useId();
  const { w, h, text } = SIZES[size];
  const notch = Math.round(w * 0.45);
  const shape = `M0.5 0.5 H${w - 0.5} V${h - 0.5} L${w / 2} ${h - notch} L0.5 ${h - 0.5} Z`;
  const level = earned ? 1 : Math.max(0, Math.min(1, fill));
  return (
    <span
      aria-hidden
      className={cn("relative inline-block shrink-0", className)}
      style={{ width: w, height: h }}
    >
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="absolute inset-0 overflow-visible"
      >
        <defs>
          <clipPath id={clip}>
            <path d={shape} />
          </clipPath>
        </defs>
        <path d={shape} fill="var(--surface-raised)" />
        {level > 0 && (
          <rect
            width={w}
            height={earned ? h : (h - notch) * level}
            fill="var(--ink)"
            opacity={earned ? 1 : 0.22}
            clipPath={`url(#${clip})`}
          />
        )}
        <path
          d={shape}
          fill="none"
          stroke={earned ? "var(--ink)" : "var(--rule-strong)"}
          strokeDasharray={earned || level > 0 ? undefined : "3 2"}
        />
        {/* the stitched hem below the top edge */}
        <line
          x1={3}
          x2={w - 3}
          y1={5}
          y2={5}
          stroke={earned ? "var(--on-ink)" : "var(--rule-strong)"}
          strokeOpacity={0.6}
          strokeDasharray="2 1.5"
        />
      </svg>
      {label && (size !== "xs" || label.length <= 6) ? (
        <span
          className={cn(
            "absolute inset-x-0 top-2.5 flex justify-center font-ui leading-none font-medium whitespace-nowrap [writing-mode:vertical-rl]",
            text,
            earned ? "text-on-ink" : "text-ink-muted",
          )}
          style={{ bottom: notch + 4 }}
        >
          <span className="overflow-hidden text-ellipsis">{label}</span>
        </span>
      ) : null}
    </span>
  );
}
