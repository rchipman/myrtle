import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { ArrowRight } from "lucide-react";
import { pathHref } from "@/lib/path-href";
import { CARD } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Beyond",
  ...canonical("/beyond"),
  description:
    "What's coming to Myrtle beyond the 66 books: the books left out, where scholars disagree, the original languages, and the world around the Bible.",
};

type Coming = { what: string; more: string };

/** What Beyond will hold (docs/plans/mvp.md item 7), in readers' words. */
const COMING: Coming[] = [
  {
    what: "The books outside the 66",
    more: "The Apocrypha, 1 Enoch, the Gospel of Thomas and others, told as history: what each is, when it was written, who kept it, and why it was left in or out.",
  },
  {
    what: "Where scholars disagree",
    more: "A page for each big debate, with each side at its strongest. We won't name a winner. You decide.",
  },
  {
    what: "The original languages",
    more: "The Hebrew, Aramaic and Greek behind the text, how translators choose their words, and verses where the original changes the reading.",
  },
  {
    what: "More paths through history",
    more: "Guided paths on how the Bible was copied, gathered and translated, and on the people who did it.",
  },
  {
    what: "The world around the Bible",
    more: "The empires, the church after the apostles, and the art and music the Bible inspired.",
  },
];

/** Pages that already reach past the 66 books. */
const OPEN_NOW = [
  {
    // Rob, 2026-12-20: "do we have a link to the deep dives page from
    // somewhere? maybe it belongs in beyond?"
    href: "/deep-dives",
    label: "Deep dives",
    more: "Long illustrated reads on the world of Abraham and of Moses, in sittings.",
  },
  {
    href: pathHref("how-we-got-the-bible"),
    label: "How We Got the Bible",
    more: "A path from clay and scroll to the printed page.",
  },
  {
    href: "/eras/early-church",
    label: "The eras",
    more: "Each era's front door ends with what was happening elsewhere in the world.",
  },
  {
    href: "/sources",
    label: "Sources",
    more: "The books and ancient writings Myrtle draws on.",
  },
];

/**
 * Beyond's front door before it opens: what is coming, in plain words, and
 * what already reaches past the 66 books. The real Beyond is planned with Rob
 * after the books and paths (memory: beyond-plan-later).
 */
export default function Page() {
  return (
    <div className="max-w-3xl space-y-(--space-6) py-10">
      <header className="max-w-2xl">
        <h1 className="font-reading text-4xl font-medium">Beyond</h1>
        <p className="mt-4 font-reading text-xl text-ink-muted">
          The Bible didn&rsquo;t arrive on its own. Beyond will be about the
          world around it: the books that were left out, the questions scholars
          still argue over, and the languages it was first written in.
          It&rsquo;s being built now.
        </p>
      </header>

      <section aria-labelledby="coming">
        <h2 id="coming" className="type-ui-heading text-ink">
          Coming
        </h2>
        <ul className="mt-(--space-3) divide-y divide-rule border-y border-rule">
          {COMING.map((c) => (
            <li key={c.what} className="py-(--space-4)">
              <p className="font-reading text-xl font-medium">{c.what}</p>
              <p className="mt-1 font-reading text-lg text-ink-muted">
                {c.more}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="open-now">
        <h2 id="open-now" className="type-ui-heading text-ink">
          Open now
        </h2>
        <ul className="mt-(--space-3) grid grid-cols-1 gap-(--space-4) sm:grid-cols-2">
          {OPEN_NOW.map((o) => (
            <li key={o.href}>
              <Link
                href={o.href}
                className={`${CARD} group flex h-full flex-col gap-2 transition duration-200 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none`}
              >
                <span className="flex items-center justify-between gap-2 font-reading text-lg font-medium">
                  {o.label}
                  <ArrowRight
                    aria-hidden
                    className="size-4 shrink-0 text-ink-muted transition group-hover:translate-x-0.5"
                  />
                </span>
                <span className="font-ui text-sm text-ink-muted">{o.more}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="font-ui text-sm text-ink-muted">
        See everything that&rsquo;s planned on the{" "}
        <Link href="/roadmap" className="text-ink link-underline">
          roadmap
        </Link>
        .
      </p>
    </div>
  );
}
