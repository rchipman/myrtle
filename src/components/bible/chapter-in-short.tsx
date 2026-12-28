import { MapPin } from "lucide-react";
import { GodMark } from "@/components/myrtle/god-mark";
import Link from "@/components/myrtle/link";
import { OpenCue } from "@/components/myrtle/open-cue";
import { Portrait } from "@/components/myrtle/portrait";
import { ThemeMedallion } from "@/components/myrtle/theme-medallion";
import type { ChapterLead } from "@/lib/content/chapter-lead";
import { cn } from "@/lib/cn";
import { CARD_LINK } from "@/lib/ui";

/**
 * Myrtle's own two sentences above a chapter's Bible text (seo-landing-pages,
 * Rob 2026-12-28: "only the two-sentence summary goes above the Bible text").
 * A chapter with no summary written has no block.
 */
export function ChapterInShort({
  kicker,
  summary,
}: {
  /** "Genesis 1 · Creation and the Flood" */
  kicker: string;
  summary: string;
}) {
  return (
    <section aria-labelledby="in-short" className="mb-8">
      <p className="type-kicker text-ink-muted">{kicker}</p>
      <h2 id="in-short" className="mt-1 type-ui-heading text-ink">
        In short
      </h2>
      <p className="mt-2 font-read text-read-1 leading-read">{summary}</p>
    </section>
  );
}

const CHIP =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-rule bg-surface-raised py-1 pr-3.5 pl-1 type-ui-label text-ink hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-focus";

/**
 * Below the text: who and where the chapter names that Myrtle has written
 * about, and the key ideas that read it (the same decision: "people and key
 * idea go below it"). Each part shows only when it has something to show.
 */
export function ChapterAround({ names, ideas }: ChapterLead) {
  if (!names.length && !ideas.length) return null;
  return (
    <section aria-label="More on this chapter" className="mt-10">
      {names.length > 0 && (
        <>
          <h2 className="type-ui-heading text-ink">Who and where</h2>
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
              names.length > 0 && "mt-8",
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
