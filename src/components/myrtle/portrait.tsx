import Image from "next/image";
import { getPortrait, portraitSrc, standIn } from "@/lib/art";
import { PLACEHOLDER_KINDS, type PlaceholderKind } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { ImageIcon } from "lucide-react";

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
  kind,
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
  /** What it stands for, for the placeholder's icon until there is art. */
  kind?: string;
}) {
  const asset = getPortrait(id);
  if (!asset)
    return (
      <PortraitPlaceholder
        size={size}
        kind={kind}
        variant={variant}
        locked={locked}
        readingScale={readingScale}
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

/** A loose kind ("place", "person") to its stand-in painting. */
function standInKind(kind: string | undefined): PlaceholderKind {
  if ((PLACEHOLDER_KINDS as readonly string[]).includes(kind ?? ""))
    return kind as PlaceholderKind;
  if (kind === "place") return "place-israel";
  if (kind === "person") return "man";
  return "concept";
}

/**
 * For an entity without art yet: the stand-in medallion for its kind (an
 * unfinished, faceless painting, content/art/portraits.json `placeholder-*`).
 * Never a letter: the illuminated alphabet is for drop caps only (Rob,
 * 2026-12-07). If no stand-in is showable, the hatched slot every
 * picture-to-come shows (.art-placeholder), with a picture icon.
 */
export function PortraitPlaceholder({
  size,
  kind,
  variant,
  locked,
  readingScale,
  className,
}: {
  size: number;
  /** "place", "person", or a stand-in kind ("woman-patriarchs"). */
  kind?: string;
  variant?: "medallion" | "bust";
  locked?: boolean;
  readingScale?: boolean;
  /** Unused, kept so callers that name the subject still compile. */
  label?: string;
  className?: string;
}) {
  const id = standIn(standInKind(kind));
  if (id)
    return (
      <Portrait
        id={id}
        size={size}
        variant={variant}
        locked={locked}
        readingScale={readingScale}
        alt=""
        className={className}
      />
    );
  return (
    <span
      aria-hidden
      className={cn(
        "art-placeholder inline-grid shrink-0 place-items-center rounded-full",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <ImageIcon
        className="text-ink-muted/70"
        style={{ width: size * 0.36, height: size * 0.36 }}
        strokeWidth={1.5}
      />
    </span>
  );
}
