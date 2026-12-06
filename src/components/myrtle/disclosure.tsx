import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A native <details>/<summary> disclosure: keyboard operable and working without
 * JavaScript. The chevron turns when open. Used for the depth layers ("Go deeper",
 * "Evidence") and the full-passage expander.
 */
export function Disclosure({
  title,
  hint,
  children,
  className,
  defaultOpen = false,
}: {
  title: ReactNode;
  /** Small muted text after the title, e.g. "3 claims". */
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className={cn(
        "group rounded-xl border border-rule bg-surface font-sans",
        className,
      )}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-xl px-4 py-3 text-[0.9375rem] font-medium marker:hidden hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
        <span>{title}</span>
        {hint && (
          <span className="ml-auto text-sm font-normal text-fg-muted">
            {hint}
          </span>
        )}
      </summary>
      <div className="border-t border-rule px-4 py-4">{children}</div>
    </details>
  );
}
