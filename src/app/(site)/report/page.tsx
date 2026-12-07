import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FEEDBACK_EMAIL, feedbackMailto, issueUrl } from "@/lib/feedback";

export const metadata: Metadata = { title: "Report a problem" };

const BUTTON =
  "inline-flex min-h-11 items-center gap-2 rounded-pill border border-rule-strong px-5 type-ui-label text-ink hover:border-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * Corrections go to GitHub issues (lib/feedback.ts), through two forms in
 * .github/ISSUE_TEMPLATE. GitHub asks for a free account to post, so
 * there's an email address too.
 */
export default function Page() {
  return (
    <section className="max-w-2xl space-y-(--space-5) py-10">
      <h1 className="font-reading text-4xl font-medium">Report a problem</h1>
      <p className="font-reading text-xl text-ink-muted">
        Myrtle&rsquo;s writing was drafted with AI models, and no Bible scholar
        has reviewed it yet. If something is wrong, unclear, unfair to a view,
        or missing a source, please tell us. Corrections are made as they come
        in.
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
        Both open a short form on GitHub, where reports are public so others can
        see what has been raised. Posting needs a free GitHub account.
      </p>
      <p className="max-w-prose font-ui text-sm text-ink-muted">
        No GitHub account? Email us at{" "}
        <a
          href={feedbackMailto()}
          className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          {FEEDBACK_EMAIL}
        </a>
        . Emails stay private.
      </p>
      <p className="max-w-prose font-ui text-sm text-ink-muted">
        Either way, it helps to say which page, quote the words, and name a
        source if you have one. See{" "}
        <Link
          href="/about/how-we-built-this"
          className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          how we built this site
        </Link>
        .
      </p>
    </section>
  );
}
