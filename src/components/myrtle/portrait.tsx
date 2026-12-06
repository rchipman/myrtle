import Image from "next/image";
import { getPortrait, portraitSrc } from "@/lib/art";
import { cn } from "@/lib/cn";
import { SprigPaths } from "./brand";

/**
 * A circular portrait token. Medallion = the full painted circle (cards, stations);
 * bust = face-centred crop (chips, pins); at 40px and under it becomes the
 * tighter face crop, so the subject stays in frame. The cream medallion canvas shows as a
 * thin ring in both themes, so on Ink it reads as a small parchment card.
 * `locked` renders it in the theme's monochrome (sepia / grey); unlocking reveals color.
 * `readingScale` makes it grow with the Reading Settings text size (--read-scale),
 * for medallions that sit inside reading surfaces.
 */
export function Portrait({
  id,
  size,
  variant = size >= 72 ? "medallion" : "bust",
  locked = false,
  ring = true,
  accentRing = false,
  alt,
  className,
  preload,
  readingScale = false,
}: {
  id: string;
  size: number;
  variant?: "medallion" | "bust";
  locked?: boolean;
  ring?: boolean;
  accentRing?: boolean;
  alt?: string;
  className?: string;
  preload?: boolean;
  readingScale?: boolean;
}) {
  const asset = getPortrait(id);
  if (!asset)
    return (
      <PortraitPlaceholder
        size={size}
        label={alt ?? id}
        className={className}
      />
    );
  const ringWidth = !ring ? 0 : Math.max(1.5, Math.round(size * 0.035));
  return (
    <span
      className={cn("relative inline-block shrink-0 rounded-full", className)}
      style={{
        width: readingScale
          ? `calc(${size / 16}rem * var(--read-scale, 1))`
          : size,
        height: readingScale
          ? `calc(${size / 16}rem * var(--read-scale, 1))`
          : size,
        padding: ringWidth,
        background: "var(--medallion-canvas)",
        boxShadow:
          accentRing && !locked
            ? `0 0 0 ${Math.max(1.5, size * 0.03)}px ${asset.accent}`
            : undefined,
      }}
    >
      <Image
        // at 40px and under a bust leaves the face too small: the face crop
        src={portraitSrc(
          id,
          variant === "bust" && size <= 40 ? "face" : variant,
        )}
        alt={alt ?? ""}
        width={size}
        height={size}
        preload={preload}
        data-locked={locked}
        className="reveal block size-full rounded-full object-cover"
        sizes={`${readingScale ? Math.round(size * 1.5) : size}px`}
      />
    </span>
  );
}

/**
 * For an entity without art yet. From 40px up it is a Myrtle medallion: the
 * cream canvas and ring of a painted portrait, with the illuminated initial
 * (the drop caps' letter crossed by a myrtle sprig, laid to suit the letter).
 * Smaller, the sprig would be a smudge: a plain letter in a circle.
 */
export function PortraitPlaceholder({
  size,
  label,
  className,
}: {
  size: number;
  label: string;
  className?: string;
}) {
  const letter = label.slice(0, 1).toUpperCase();
  if (size >= 40)
    return (
      <span
        aria-hidden
        className={cn(
          "portrait-medallion inline-flex shrink-0 items-center justify-center rounded-full",
          className,
        )}
        style={{
          width: size,
          height: size,
          padding: Math.max(1.5, Math.round(size * 0.035)),
        }}
      >
        <span className="relative flex size-full items-center justify-center overflow-hidden rounded-full border border-rule">
          {/* The sprig rises in the open left of the circle, the same for
              every letter, so no letter's strokes swallow it. */}
          <svg
            className="absolute"
            style={{
              left: "15%",
              top: "16%",
              width: "28%",
              height: "62%",
              transform: "rotate(-14deg)",
            }}
            viewBox="40 40 170 320"
            preserveAspectRatio="xMidYMid meet"
          >
            <SprigPaths />
          </svg>
          <span
            className="relative leading-none text-ink"
            style={{
              fontFamily: "var(--font-display-canon)",
              fontSize: size * 0.46,
              paddingTop: size * 0.03,
              marginLeft: size * 0.16,
            }}
          >
            {letter}
          </span>
        </span>
      </span>
    );
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-rule-strong bg-surface-sunken font-display text-ink-muted",
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.48 }}
    >
      {letter}
    </span>
  );
}
