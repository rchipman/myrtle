import { MapPin } from "lucide-react";
import { GodMark } from "@/components/myrtle/god-mark";
import Link from "@/components/myrtle/link";
import { OpenCue } from "@/components/myrtle/open-cue";
import { Portrait } from "@/components/myrtle/portrait";
import { ThemeMedallion } from "@/components/myrtle/theme-medallion";
import { Disclosure } from "@/components/myrtle/disclosure";
import type { ChapterLead } from "@/lib/content/chapter-lead";
import type { ChapterRefresher as Refresher } from "@/lib/content/chapter-refresher";
import { cn } from "@/lib/cn";
import { CARD_LINK } from "@/lib/ui";

/**
 * One closed line above the Bible text: what happened just before, for a
 * reader who wants it, and nothing about the chapter being opened
 * (chapter-refresher, Rob 2026-12-28). Which chapters have one:
 * src/lib/content/chapter-refresher.ts.
 */
export function ChapterRefresher({ from, summary }: Refresher) {
  return (
    <Disclosure title="Need a refresher?" flat className="mb-8">
      <p className="font-read text-read-0 leading-read">
        In {from}: {summary}
      </p>
    </Disclosure>
  );
}

const CHIP =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-rule bg-surface-raised py-1 pr-3.5 pl-1 type-ui-label text-ink hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-focus";

/**
 * Below the text: the chapter's own two sentences as a recap (In short), who
 * and where it names that Myrtle has written about, and the key ideas that
 * read it. Each part shows only when it has something to show.
 */
export function ChapterAround({
  summary,
  names,
  ideas,
}: ChapterLead & { summary?: string }) {
  if (!summary && !names.length && !ideas.length) return null;
  return (
    <section aria-label="More on this chapter" className="mt-10">
      {summary && (
        <>
          <h2 className="type-ui-heading text-ink">In short</h2>
          <p className="mt-2 font-read text-read-0 leading-read">{summary}</p>
        </>
      )}
      {names.length > 0 && (
        <>
          <h2 className={cn("type-ui-heading text-ink", summary && "mt-8")}>
            Who and where
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {names.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className={CHIP}>
                  {n.god ? (
                    <GodMark size={32} className="m-0.5" />
                  ) : n.portrait ? (
                    <Portrait id={n.portrait} size={36} alt="" />
                  ) : n.place ? (
                    <span
                      aria-hidden
                      className="grid size-9 place-items-center rounded-full bg-surface-sunken text-ink-muted"
                    >
                      <MapPin className="size-4" />
                    </span>
                  ) : (
                    <span aria-hidden className="w-1.5" />
                  )}
                  {n.name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {ideas.length > 0 && (
        <>
          <h2
            className={cn(
              "type-ui-heading text-ink",
              (summary || names.length > 0) && "mt-8",
            )}
          >
            {ideas.length === 1 ? "Key idea" : "Key ideas"}
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-3">
            {ideas.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  className={cn(
                    CARD_LINK,
                    "group flex items-start gap-4 p-(--space-4) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                  )}
                >
                  {i.theme && <ThemeMedallion id={i.theme} size={56} />}
                  <span className="min-w-0 flex-1">
                    <span className="block font-read text-read-1 leading-read-tight font-medium text-ink">
                      {i.title}
                    </span>
                    {i.text && (
                      <span className="mt-1 block type-ui-body text-ink-muted">
                        {i.text}
                      </span>
                    )}
                    <OpenCue className="mt-2" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
