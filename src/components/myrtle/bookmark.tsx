import { useId } from "react";
import { artBg } from "@/lib/art-bg";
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
 * it fills from the top as chapters are read; earned, it is solid. With a
 * painting, the ribbon is a tall slice of it: faded until begun, coming into
 * full colour from the top as chapters are read. The label runs down the
 * ribbon like a book spine.
 */
export function Bookmark({
  label,
  size = "sm",
  fill = 0,
  earned = false,
  art,
  className,
}: {
  label: string;
  /** The bookmark's painting and where across it the slice is centred (0–100). */
  art?: { src: string; focus: number };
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
  const painted = art && {
    clipPath: `polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - ${notch}px), 0 100%)`,
    // a slice of the painting, at most 150px tall
    backgroundImage: artBg(art.src, 160),
    backgroundSize: "auto 125%",
    backgroundPosition: `${art.focus}% 50%`,
  };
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
        {!art && level > 0 && (
          <rect
            width={w}
            height={earned ? h : (h - notch) * level}
            fill="var(--ink)"
            opacity={earned ? 1 : 0.22}
            clipPath={`url(#${clip})`}
          />
        )}
      </svg>
      {painted && (
        <>
          {!earned && (
            <span
              className="absolute inset-0 opacity-40 grayscale"
              style={painted}
            />
          )}
          {level > 0 && (
            // Full colour down to the share read; the ribbon's foot counts as
            // the last stretch, so it only colours once every chapter is read.
            <span
              className="absolute inset-0"
              style={{
                clipPath: `inset(0 0 ${earned ? 0 : (1 - level) * 100}% 0)`,
              }}
            >
              <span className="absolute inset-0" style={painted} />
            </span>
          )}
        </>
      )}
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="absolute inset-0 overflow-visible"
      >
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
          stroke={
            art
              ? "var(--surface-raised)"
              : earned
                ? "var(--on-ink)"
                : "var(--rule-strong)"
          }
          strokeOpacity={art ? 0.9 : 0.6}
          strokeDasharray="2 1.5"
        />
      </svg>
      {label && (size !== "xs" || label.length <= 6) ? (
        <span
          className={cn(
            "absolute inset-x-0 top-2.5 flex justify-center font-ui leading-none font-medium whitespace-nowrap [writing-mode:vertical-rl]",
            text,
            art ? "items-start" : earned ? "text-on-ink" : "text-ink-muted",
          )}
          style={{ bottom: notch + 4 }}
        >
          <span
            className={cn(
              "overflow-hidden text-ellipsis",
              // On a painting the name sits on a cream tab so it stays legible.
              art && "rounded-sm bg-surface-raised/90 px-px py-1 text-ink",
            )}
          >
            {label}
          </span>
        </span>
      ) : null}
    </span>
  );
}
