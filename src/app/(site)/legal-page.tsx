import type { ReactNode } from "react";
import { SectionHeading } from "@/components/myrtle/section-heading";

export type LegalSection = { heading: string; body: ReactNode[] };

const P = "max-w-prose font-ui text-ink-muted";
export const LEGAL_LINK = "text-ink link-underline";

/**
 * The privacy and terms pages (Rob, 2026-12-14: "add the terms and privacy
 * pages to the footer"): a title, a plain intro and short sections, marked
 * draft until Rob has read them, ideally with a lawyer or a checked template.
 */
export function LegalPage({
  title,
  intro,
  updated,
  sections,
}: {
  title: string;
  intro: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <article className="max-w-3xl space-y-12 py-6">
      <header>
        <h1 className="font-reading text-4xl font-medium">{title}</h1>
        <p className="mt-4 max-w-prose font-reading text-xl text-ink-muted">
          {intro}
        </p>
        <p className="mt-3 font-ui text-xs text-ink-muted">
          Draft · last updated {updated}
        </p>
      </header>
      {sections.map((s, i) => (
        <section
          key={s.heading}
          aria-labelledby={`s${i}`}
          className="space-y-4"
        >
          <SectionHeading id={`s${i}`} title={s.heading} />
          {s.body.map((t, j) => (
            <p key={j} className={P}>
              {t}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
