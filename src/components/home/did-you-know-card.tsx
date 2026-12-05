"use client";

import { Lightbulb, X } from "lucide-react";
import { useState } from "react";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import type { Certainty } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { CARD } from "@/lib/ui";

export type DidYouKnowView = {
  id: string;
  title: string;
  text: string;
  certainty: Certainty;
  /** Already formatted for display. */
  refs: string[];
};

/** One sourced, certainty-labelled fact. Dismissible; never more than one per screen. */
export function DidYouKnowCard({ fact }: { fact: DidYouKnowView }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <aside
      aria-labelledby={`dyk-${fact.id}`}
      className={cn(CARD, "relative flex flex-col")}
    >
      <button
        type="button"
        onClick={() => setHidden(true)}
        aria-label="Hide this fact"
        className="absolute top-2 right-2 inline-flex size-11 items-center justify-center rounded-pill text-ink-muted hover:bg-surface-sunken hover:text-ink"
      >
        <X aria-hidden className="size-4" />
      </button>
      <p className="flex items-center gap-(--space-1) type-ui-overline text-ink-muted">
        <Lightbulb aria-hidden className="size-3.5" />
        Did you know?
      </p>
      <h2
        id={`dyk-${fact.id}`}
        className="mt-(--space-2) pr-10 type-headline-s"
      >
        {fact.title}
      </h2>
      <p className="mt-(--space-3) type-body-reading">{fact.text}</p>
      <p className="mt-auto flex flex-wrap items-center gap-(--space-2) pt-(--space-5) type-ui-caption text-ink-muted">
        <CertaintyBadge level={fact.certainty} />
        {fact.refs.join("; ")}
      </p>
    </aside>
  );
}
