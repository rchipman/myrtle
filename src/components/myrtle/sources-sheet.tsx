"use client";
import Link from "next/link";
import { Library, X } from "lucide-react";
import { useId, useRef } from "react";
import type { Source } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { SourcesList } from "./sources-list";

/**
 * A quiet way to an idea's sources where the reading has no room for them
 * (Rob, 2026-12-11: "find a place that is unobtrusive to add sources on the
 * path and key idea deck pages"): a small link that opens a sheet listing
 * them. The sources are the idea's, not the page's: the pages don't yet say
 * which fact sits on which page. A bottom sheet on a phone, a small window
 * on a wider screen; Escape, the close button or a click outside closes it.
 */
export function SourcesSheet({
  sources,
  count = false,
  className,
}: {
  sources: Source[];
  /** Say how many ("8 sources") rather than just "Sources". */
  count?: boolean;
  className?: string;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  if (sources.length === 0) return null;
  const n = sources.length;
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => box.current?.showModal()}
        className={cn(
          "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 type-ui-caption text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          className,
        )}
      >
        <Library
          aria-hidden
          className={cn("size-3.5", count && "max-sm:size-4")}
        />
        <span className="underline decoration-rule-strong underline-offset-4">
          {count ? (
            // A phone footer has room for the icon only.
            <span className="max-sm:sr-only">
              {n} {n === 1 ? "source" : "sources"}
            </span>
          ) : (
            "Sources"
          )}
        </span>
      </button>
      <dialog
        ref={box}
        aria-labelledby={titleId}
        onClick={(e) => {
          // A click on the dialog element itself is a click on the backdrop.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className={cn(
          "fixed inset-x-0 top-auto bottom-0 m-0 max-h-[80dvh] w-full max-w-none flex-col overflow-hidden rounded-t-2xl border border-rule bg-surface-raised p-0 text-left whitespace-normal text-ink shadow-card open:flex backdrop:bg-black/25",
          "sm:inset-0 sm:m-auto sm:h-fit sm:w-[34rem] sm:max-w-[calc(100vw-2rem)] sm:rounded-2xl",
        )}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-rule py-1 pr-2 pl-5">
          <Library aria-hidden className="size-4 text-ink-muted" />
          <h2 id={titleId} className="flex-1 type-ui-heading text-ink">
            Where this idea’s outside facts come from
          </h2>
          <button
            type="button"
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
            aria-label="Close the sources"
            className="grid size-11 place-items-center rounded-full text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pt-3 pb-5">
          <SourcesList sources={sources} heading={null} />
          <p className="mt-4 font-ui text-xs text-ink-muted">
            How we choose and weigh them:{" "}
            <Link
              href="/sources"
              className="underline decoration-rule-strong underline-offset-2 hover:text-ink"
            >
              Our sources
            </Link>
          </p>
        </div>
      </dialog>
    </>
  );
}
