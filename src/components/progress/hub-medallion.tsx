import type { LucideIcon } from "lucide-react";
import Image from "@/components/myrtle/media-image";
import { cn } from "@/lib/cn";

/**
 * A small round sketch leading a row or a panel of My Journey (Cards, Books,
 * Read to a plan), with its icon where the AI sketches are off.
 */
export function HubMedallion({
  sketch,
  icon: Icon,
  large = false,
}: {
  /** The placeholder-hub-<sketch> medallion. */
  sketch: string;
  icon: LucideIcon;
  /** 56px, for a panel's heading; a row's is 44px. */
  large?: boolean;
}) {
  const px = large ? 56 : 44;
  return (
    <span
      aria-hidden
      className={cn(
        "relative shrink-0 rounded-full p-0.5",
        large ? "size-14" : "size-11",
      )}
      style={{ background: "var(--medallion-canvas)" }}
    >
      <Image
        src={`/art/portraits/placeholder-hub-${sketch}-medallion.webp`}
        alt=""
        width={px}
        height={px}
        sizes={`${px}px`}
        className="block size-full rounded-full object-cover"
      />
      <span
        data-ai-art-icon
        className="absolute inset-0 items-center justify-center rounded-full border border-rule-strong bg-surface text-ink-muted"
      >
        <Icon className={large ? "size-6" : "size-5"} strokeWidth={1.5} />
      </span>
    </span>
  );
}
