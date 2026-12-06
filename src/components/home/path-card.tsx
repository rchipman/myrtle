"use client";

import Link from "next/link";
import { ButtonLink } from "@/components/myrtle/button";
import { SceneVignette } from "@/components/myrtle/scene";
import { usePath, usePathProgress } from "@/components/path/path-context";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

/**
 * Where the guided path starts, or where the reader is on it, worked out from
 * their reading and collected cards (so exploring counts too). Before the
 * browser's progress is in, it shows the start.
 */
export function PathCard() {
  const path = usePath();
  const p = usePathProgress();
  const sessions = path?.sessions ?? [];
  const total = sessions.length;
  const current = p?.current ?? (p?.finished ? null : { n: 1 });
  const session = current ? sessions[current.n - 1] : undefined;
  const started = !!p?.started;

  const overline = !path
    ? "The path"
    : p?.finished
      ? "The path · Walked"
      : `The path · ${started ? "Continue" : "Begin"}`;
  const title = !path
    ? "Start the story"
    : p?.finished
      ? "The whole story, walked"
      : started && current
        ? `Continue: Session ${current.n}`
        : "Start the story";
  const caption = !path
    ? "Guided sessions open soon; for now, begin with the books."
    : p?.finished
      ? `All ${total} sessions done. Every one stays open to read again.`
      : session &&
        [
          `Session ${current!.n} of ${total}`,
          session.title,
          started
            ? `${p!.percent}% of the path`
            : `about ${session.minutes} minutes`,
        ].join(" · ");
  const href = !path ? "/read" : session ? `/path/${session.id}` : "/path";

  return (
    <section
      id="path"
      aria-labelledby="path-title"
      className={cn(CARD, "flex scroll-mt-6 flex-col")}
    >
      <SceneVignette
        id="scene-creation"
        variant="band"
        sizes="(min-width: 64rem) 36rem, 100vw"
        className="-mx-2 -mt-2"
      />
      <p className="mt-(--space-3) type-ui-overline text-ink-muted">
        {overline}
      </p>
      <h2 id="path-title" className="mt-(--space-1) type-headline-s">
        {title}
      </h2>
      {caption && (
        <p className="mt-(--space-1) type-ui-caption text-ink-muted">
          {caption}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-(--space-4) gap-y-(--space-2) pt-(--space-5)">
        <ButtonLink href={href} variant="secondary">
          {p?.finished ? "See the path" : started ? "Continue" : "Begin"}{" "}
          <span aria-hidden>→</span>
        </ButtonLink>
        {path && !p?.finished && (
          <Link
            href="/path"
            className="type-ui-caption text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink"
          >
            All {total} sessions
          </Link>
        )}
      </div>
    </section>
  );
}
