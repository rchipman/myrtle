"use client";

import { ButtonLink } from "@/components/myrtle/button";
import { SceneVignette } from "@/components/myrtle/scene";
import { usePathProgress } from "@/lib/path-progress";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

/**
 * Where the guided path starts, or where the reader left it. Progress lives in
 * this browser; the M2 Path engine writes it.
 */
export function PathCard() {
  const p = usePathProgress();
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
        The path · {p.started ? "Continue" : "Begin"}
      </p>
      <h2 id="path-title" className="mt-(--space-1) type-headline-s">
        {p.started ? `Continue: Session ${p.session}` : "Start the story"}
      </h2>
      <p className="mt-(--space-1) type-ui-caption text-ink-muted">
        Session {p.session} · {p.title}
      </p>
      <div className="mt-auto flex flex-wrap items-center gap-x-(--space-4) gap-y-(--space-2) pt-(--space-5)">
        <ButtonLink href="/read" variant="secondary">
          {p.started ? "Continue" : "Begin"} <span aria-hidden>→</span>
        </ButtonLink>
        <span className="type-ui-caption text-ink-muted">
          Guided sessions arrive in M2; for now this opens the books.
        </span>
      </div>
    </section>
  );
}
