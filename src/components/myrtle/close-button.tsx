"use client";

import type { MouseEvent, Ref } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The one X that closes, dismisses or clears something on a parchment
 * surface: a round, quiet ghost button. sm (32px) sits in a header row or a
 * field; md (44px, the touch size) sits in the corner of a toast, a sheet or
 * a card. Modals on the ink dim keep ModalClose; the picture lightbox keeps
 * its own white X on black.
 */
export const CLOSE_BUTTON =
  "grid shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function CloseButton({
  label,
  onClick,
  size = "sm",
  className,
  ref,
}: {
  label: string;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  size?: "sm" | "md";
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        CLOSE_BUTTON,
        size === "sm" ? "size-8" : "size-11",
        className,
      )}
    >
      <X aria-hidden className={size === "sm" ? "size-4" : "size-5"} />
    </button>
  );
}
