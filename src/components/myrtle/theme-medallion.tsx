import type { LucideIcon } from "lucide-react";
import { getPortrait } from "@/lib/art";
import { cn } from "@/lib/cn";
import { themeEmblem } from "@/lib/theme-emblems";
import { Portrait } from "./portrait";

/**
 * A theme's medallion, the size of a person's portrait beside it (Rob,
 * 2026-12-08): its sketch (content/art/portraits.json placeholder-theme-*),
 * or else a gilt ring around its emblem.
 */
export function ThemeMedallion({
  id,
  size = 44,
  className,
}: {
  id: string;
  size?: number;
  className?: string;
}) {
  const sketch = `placeholder-theme-${id}`;
  if (getPortrait(sketch))
    return (
      <Portrait
        id={sketch}
        size={size}
        variant="medallion"
        alt=""
        className={className}
      />
    );
  return (
    <Medallion
      icon={themeEmblem(id)}
      size={size}
      className={className}
      standin={`theme: ${id}`}
    />
  );
}

/** A gilt-ringed round emblem around any icon. */
export function Medallion({
  icon: Icon,
  size = 44,
  className,
  standin,
}: {
  icon: LucideIcon;
  size?: number;
  className?: string;
  /** What picture the icon stands in for, when it is one (the stand-in sweep counts these). */
  standin?: string;
}) {
  return (
    <span
      aria-hidden
      data-standin={standin ? "icon" : undefined}
      data-standin-for={standin}
      className={cn(
        "grid shrink-0 place-items-center rounded-full border-2 border-gilt bg-surface-sunken text-ink shadow-[inset_0_0_0_3px_var(--surface-raised)]",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Icon
        style={{ width: size * 0.45, height: size * 0.45 }}
        strokeWidth={1.5}
      />
    </span>
  );
}
