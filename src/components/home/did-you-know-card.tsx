"use client";

import Link from "next/link";
import { ArrowRight, Lightbulb, X } from "lucide-react";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import type { Certainty } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { dismissFact, useDismissedFacts } from "@/lib/dyk-dismissed";
import { CARD } from "@/lib/ui";

export type DidYouKnowView = {
  id: string;
  title: string;
  text: string;
  certainty: Certainty;
  /** Already formatted for display. */
  refs: string[];
  /** The Then & Now entry the card links to, if it has one. */
  reference?: { href: string; term: string };
};

/**
 * One sourced, certainty-labelled fact: the first of `facts` the reader has not
 * hidden. Hiding is remembered in this browser. Never more than one per screen.
 *
 * Until the browser's list of hidden cards is known (server render, first paint)
 * the card keeps its space but stays invisible, so a hidden card never flashes.
 */
export function DidYouKnowCard({
  facts,
  className,
}: {
  facts: DidYouKnowView[];
  className?: string;
}) {
  const dismissed = useDismissedFacts();
  const fact = facts.find((f) => !dismissed?.has(f.id));
  if (!fact) return null;
  const pending = dismissed === null;
  return (
    <aside
      aria-labelledby={`dyk-${fact.id}`}
      aria-hidden={pending || undefined}
      inert={pending || undefined}
      className={cn(
        CARD,
        "relative flex flex-col",
        pending && "invisible",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => dismissFact(fact.id)}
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
      {fact.reference && (
        <Link
          href={fact.reference.href}
          className="mt-(--space-3) inline-flex items-center gap-1 self-start type-ui-caption font-medium text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          Then &amp; Now: {fact.reference.term}
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </aside>
  );
}
