import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { bibleHref } from "@/lib/bible/bible-href";
import { formatRef } from "@/lib/bible/reference";
import {
  hardStoriesPage,
  visibleHardChapters,
} from "@/lib/content/site-content";
import { SectionHeading } from "@/components/myrtle/section-heading";

export const metadata: Metadata = {
  title: "Why the Bible tells hard stories",
  ...canonical("/about/hard-stories"),
  description:
    "Some chapters of the Bible tell of war, abuse and grief. Why the Bible tells them, and how Myrtle's notes on these chapters work.",
};

const P = "max-w-prose font-ui text-ink-muted";
const LINK = "text-ink link-underline";

/**
 * Why the Bible tells hard stories (MVP goal 13, Rob 2026-12-09): the page
 * every hard chapter's note links to, and the chapters that carry one. Its
 * words are in content/hard-chapters.json, beside the notes.
 */
export default function Page() {
  const page = hardStoriesPage();
  if (!page) notFound();
  const chapters = visibleHardChapters();
  return (
    <article className="max-w-3xl space-y-12 py-6">
      <header>
        <h1 className="font-reading text-4xl font-medium">{page.title}</h1>
        <p className="mt-4 max-w-prose font-reading text-xl text-ink-muted">
          {page.intro}
        </p>
        {page.status === "draft" && (
          <p className="mt-3 font-ui text-xs text-ink-muted">Draft</p>
        )}
      </header>
      {page.sections.map((s, i) => (
        <section
          key={s.heading}
          aria-labelledby={`s${i}`}
          className="space-y-4"
        >
          <SectionHeading id={`s${i}`} title={s.heading} />
          {s.paragraphs.map((t) => (
            <p key={t.slice(0, 40)} className={P}>
              {t}
            </p>
          ))}
        </section>
      ))}
      {chapters.length > 0 && (
        <section aria-labelledby="chapters" className="space-y-4">
          <SectionHeading id="chapters" title="The chapters with a note" />
          <p className={P}>
            {chapters.length} chapters, in Bible order. Turn the notes on or off
            in Reading settings, under the Aa button.
          </p>
          <ul className="grid max-w-prose grid-cols-2 gap-x-6 gap-y-1.5 font-ui text-sm sm:grid-cols-3">
            {chapters.map((c) => (
              <li key={c.ref}>
                <Link href={bibleHref(c.book, c.chapter)} className={LINK}>
                  {formatRef(c.ref).replace(/^Psalms /, "Psalm ")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
