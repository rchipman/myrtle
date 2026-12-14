import type { Metadata } from "next";
import {} from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { SideSketch } from "@/components/myrtle/side-sketch";
import { ArrowUpRight } from "lucide-react";
import { FEEDBACK_EMAIL, feedbackMailto, issueUrl } from "@/lib/feedback";
import { buttonClass } from "@/components/myrtle/button";

export const metadata: Metadata = {
  title: "Report a problem",
  robots: { index: false },
};

const BUTTON = buttonClass("secondary");

/**
 * Corrections go to GitHub issues (lib/feedback.ts), through two forms in
 * .github/ISSUE_TEMPLATE. GitHub asks for a free account to post, so
 * there's an email address too.
 */
export default function Page() {
  return (
    <SideSketch
      src="/art/covers/sketch/hill-town.webp"
      alt="A sketch of a traveller on a road winding up to a hill town among olive trees."
    >
      <section className="max-w-2xl space-y-(--space-5) py-6">
        <h1 className="font-reading text-4xl font-medium">Report a problem</h1>
        <p className="font-reading text-xl text-ink-muted">
          Myrtle&rsquo;s writing was drafted with AI models, and no Bible
          scholar has reviewed it yet. If something is wrong, unclear, unfair to
          a view, or missing a source, please tell us. Corrections are made as
          they come in.
        </p>
        <div className="flex flex-wrap gap-(--space-3)">
          <a href={issueUrl("content")} className={BUTTON}>
            A mistake in the content
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
          <a href={issueUrl("problem")} className={BUTTON}>
            Something doesn&rsquo;t work
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </div>
        <p className="max-w-prose font-ui text-sm text-ink-muted">
          Both open a short form on GitHub, where reports are public so others
          can see what has been raised. Posting needs a free GitHub account.
        </p>
        <p className="max-w-prose font-ui text-sm text-ink-muted">
          No GitHub account? Email us at{" "}
          <a href={feedbackMailto()} className="text-ink link-underline">
            {FEEDBACK_EMAIL}
          </a>
          . Emails stay private.
        </p>
        <p className="max-w-prose font-ui text-sm text-ink-muted">
          Either way, it helps to say which page, quote the words, and name a
          source if you have one. See{" "}
          <Link
            href="/about/how-we-built-this"
            className="text-ink link-underline"
          >
            how we built this site
          </Link>
          .
        </p>
      </section>
    </SideSketch>
  );
}
