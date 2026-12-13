import Link from "next/link";
import { BookOpen } from "lucide-react";
import { PANEL_INSET } from "@/lib/ui";
import { cn } from "@/lib/cn";

/** Where every note links: why the Bible tells hard stories. */
export const HARD_STORIES_HREF = "/about/hard-stories";

/**
 * The note above a hard chapter (MVP goal 13, Rob 2026-12-09: "address it
 * for today's audience, but let the reader decide"): what happens and why
 * the Bible tells it, from content/hard-chapters.json. No warning label and
 * no advice to skip. The reader's "Notes on hard chapters" switch hides it
 * (`.hard-note`, globals.css).
 */
export function HardNote({ note }: { note: string }) {
  return (
    <aside
      aria-label="About this chapter"
      className={cn(
        PANEL_INSET,
        "hard-note mb-6 flex max-w-prose items-start gap-2.5 px-3 py-2.5 font-ui type-ui-caption text-ink",
      )}
    >
      <BookOpen aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-muted" />
      <p>
        {note}{" "}
        <Link
          href={HARD_STORIES_HREF}
          className="whitespace-nowrap text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          Why the Bible tells hard stories
        </Link>
      </p>
    </aside>
  );
}
