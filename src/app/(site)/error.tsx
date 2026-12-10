"use client";

import { Button, ButtonLink } from "@/components/myrtle/button";

/** A page failed while loading. Say so plainly and offer a retry. */
export default function SiteError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error instanceof Error && "digest" in error
      ? String((error as Error & { digest?: string }).digest ?? "")
      : "";
  return (
    <div className="mx-auto max-w-measure-reading py-(--space-7) text-center">
      <p className="type-ui-caption text-ink-muted">Something went wrong</p>
      <h1 className="mt-2 font-reading text-4xl font-medium">
        This page didn&rsquo;t load
      </h1>
      <p className="mt-(--space-4) font-ui leading-relaxed text-ink-muted">
        It may be a passing problem, so try again. If it keeps happening,{" "}
        <a
          href="/report"
          className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          please tell us
        </a>
        .
      </p>
      <div className="mt-(--space-6) flex flex-wrap justify-center gap-(--space-3)">
        <Button onClick={() => retry()}>Try again</Button>
        <ButtonLink href="/" variant="secondary">
          Home
        </ButtonLink>
      </div>
      {digest && (
        <p className="mt-(--space-5) font-ui text-xs text-ink-muted">
          Error code {digest}
        </p>
      )}
    </div>
  );
}
