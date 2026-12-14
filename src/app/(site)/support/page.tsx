import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { KofiButton } from "@/components/myrtle/kofi-button";
import { LEGAL_LINK } from "../legal-page";

export const metadata: Metadata = {
  title: "Keep Myrtle free",
  ...canonical("/support"),
  description:
    "Myrtle is free, with no ads and no paywall. If it helps you, a tip on Ko-fi helps pay for hosting and for new paths.",
};

const P = "max-w-prose font-ui text-ink-muted";

/**
 * Keep Myrtle free (Rob, 2026-12-14, keep-free-page; brief in
 * docs/plans/mvp.md): a short note and one Ko-fi button, reached from the
 * footer. No popups, banners or nags anywhere in the reader. Not signed:
 * Myrtle keeps Rob's name to the byline on How we built this. The monthly
 * cost beside what came in, and sponsors, come later.
 */
export default function Page() {
  return (
    <article className="max-w-3xl space-y-10 py-6">
      <header>
        <h1 className="font-reading text-4xl font-medium">Keep Myrtle free</h1>
        <p className="mt-4 max-w-prose font-reading text-xl text-ink-muted">
          Myrtle is free for everyone, with no ads and no paywall, and it will
          stay that way.
        </p>
        <p className="mt-3 font-ui text-xs text-ink-muted">Draft</p>
      </header>

      <section className="space-y-4">
        <p className={P}>
          It still costs a little each month to run: the hosting that serves
          every page, and the AI models that help write, draw and voice it. If
          Myrtle has helped you read the Bible, a tip helps pay for those, and
          buys time for new paths through the story.
        </p>
        <p className={P}>
          Tips are optional. Every part of Myrtle stays free whether you leave
          one or not, and nothing is locked behind them.
        </p>
      </section>

      <div className="space-y-3">
        <KofiButton />
        <p className="font-ui text-sm text-ink-muted">
          Ko-fi handles the payment; Myrtle never sees your card details.
        </p>
      </div>

      <section className="space-y-4">
        <p className={P}>
          Myrtle is made by one person, not a charity or a church, so tips are
          gifts to a person and are not tax-deductible. It is made with AI
          models, and{" "}
          <Link href="/about/how-we-built-this" className={LEGAL_LINK}>
            How we built this
          </Link>{" "}
          says who does what and how every page is checked.
        </p>
        <p className={P}>
          Can&rsquo;t tip? Telling a friend, your church or your homeschool
          group about Myrtle helps just as much, and so does{" "}
          <Link href="/report" className={LEGAL_LINK}>
            reporting a problem
          </Link>{" "}
          when you find one.
        </p>
      </section>
    </article>
  );
}
