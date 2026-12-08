"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Claim, Source } from "@/lib/content/schema";
import { DropCapParagraph, splitDropCap } from "./drop-cap";
import { EntityChip, type EntityView } from "./entity-chip";
import { Portrait } from "./portrait";
import { emphasise, markDialogue } from "@/lib/emphasis";
import type { Segment } from "@/lib/then-now";
import { QuoteBlock, type QuoteView } from "./quote-block";
import { ClaimLine } from "./claim-line";
import { SourcesList } from "./sources-list";
import { cn } from "@/lib/cn";

export type IdeaCardView = {
  id: string;
  eyebrow: string; // e.g. "Ruth · Loyalty in a foreign land"
  title: string;
  body: string[];
  deeper: string[];
  quotes: Array<{ quote: QuoteView; alternate?: QuoteView }>;
  whereToRead: string[];
  claims: Claim[];
  sources: Source[];
  entities: EntityView[];
  hero?: { portrait: string; name: string };
  draft?: boolean;
};

const LAYERS = [
  { key: "short", label: "2-minute version" },
  { key: "deeper", label: "Go deeper" },
  { key: "evidence", label: "The evidence" },
] as const;
type Layer = (typeof LAYERS)[number]["key"];

/**
 * The Idea Card: one big idea, boiled down, with depth on demand.
 * Opening paragraph takes a plain drop cap; quotes never do.
 */
export function IdeaCard({
  idea,
  onOpenEntity,
}: {
  idea: IdeaCardView;
  onOpenEntity?: (e: EntityView) => void;
}) {
  const [layer, setLayer] = useState<Layer>("short");
  const tabsId = useId();
  return (
    <article className="relative overflow-visible rounded-2xl border border-rule bg-surface-raised shadow-raised">
      <header className="flex items-start gap-5 px-7 pt-7">
        <div className="min-w-0 flex-1">
          <p className="font-ui text-xs font-medium tracking-[0.14em] text-ink-muted uppercase">
            {idea.eyebrow}
            {idea.draft && (
              <span className="ml-2 rounded-sm border border-dashed border-ink-muted px-1 tracking-normal normal-case">
                draft
              </span>
            )}
          </p>
          <h2 className="mt-2 font-read text-read-3 leading-read-tight font-medium text-balance">
            {idea.title}
          </h2>
        </div>
        {idea.hero && (
          <figure
            className="flex shrink-0 flex-col items-center gap-1"
            title="AI-assisted illustration — not a historical likeness"
          >
            <Portrait
              id={idea.hero.portrait}
              size={88}
              readingScale
              alt={`Illustrated portrait of ${idea.hero.name}`}
            />
            <figcaption className="font-ui text-[0.625rem] tracking-[0.12em] text-ink-faint uppercase">
              Illustration
            </figcaption>
          </figure>
        )}
      </header>

      <div
        role="tablist"
        aria-label="Depth"
        className="mt-5 flex gap-1 border-b border-rule px-6 font-ui text-sm"
      >
        {LAYERS.map((l) => (
          <button
            key={l.key}
            role="tab"
            id={`${tabsId}-${l.key}-tab`}
            aria-selected={layer === l.key}
            aria-controls={`${tabsId}-${l.key}`}
            onClick={() => setLayer(l.key)}
            className={cn(
              "-mb-px border-b-2 px-2 py-2 transition-colors",
              layer === l.key
                ? "border-ink font-medium text-ink"
                : "border-transparent text-ink-muted hover:text-ink",
            )}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${tabsId}-${layer}`}
        aria-labelledby={`${tabsId}-${layer}-tab`}
        className="px-7 pt-6 pb-7"
      >
        {layer === "short" && (
          <div className="space-y-6">
            <div className="prose-myrtle">
              {idea.body.map((p, i) =>
                i === 0 ? (
                  <DropCapParagraph
                    key={i}
                    rest={<ProseText segments={splitDropCap(p).rest} />}
                  >
                    {p}
                  </DropCapParagraph>
                ) : (
                  <p key={i}>
                    <ProseText segments={p} />
                  </p>
                ),
              )}
            </div>
            {idea.quotes.map((q) => (
              <QuoteBlock
                key={q.quote.ref}
                quote={q.quote}
                alternate={q.alternate}
              />
            ))}
          </div>
        )}
        {layer === "deeper" && (
          <div className="space-y-5">
            <div className="prose-myrtle">
              {idea.deeper.map((p, i) => (
                <p key={i}>
                  <ProseText segments={p} />
                </p>
              ))}
            </div>
            <p className="font-ui text-sm">
              <span className="font-semibold">Where to read: </span>
              <span className="text-ink-muted">
                {idea.whereToRead.join(" · ")}
              </span>
            </p>
          </div>
        )}
        {layer === "evidence" && (
          <div className="space-y-4">
            {idea.claims.map((c) => (
              <ClaimLine key={c.text} claim={c} />
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2 border-t border-rule pt-5">
          {idea.entities.map((e) => (
            <EntityChip
              key={`${e.kind}:${e.id}`}
              entity={e}
              onOpen={onOpenEntity}
              size="sm"
            />
          ))}
        </div>

        {idea.sources.length > 0 && (
          <details className="group mt-5 rounded-lg border border-rule bg-surface-raised px-4 py-3 font-ui text-sm">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
              <ChevronDown
                aria-hidden
                className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
              How do we know?
            </summary>
            <div className="mt-3">
              <SourcesList sources={idea.sources} heading={null} />
            </div>
          </details>
        )}
      </div>
    </article>
  );
}

/**
 * ProseText's bold key phrase and dialogue, as plain text. ProseText itself
 * can draw a place's map (server only), and this card is a client component
 * with no mentions to show.
 */
function ProseText({ segments }: { segments: Segment[] | string }) {
  const list = typeof segments === "string" ? [segments] : segments;
  const runs = markDialogue(emphasise(list), (s) => s.text);
  const text = (s: Segment) => (typeof s === "string" ? s : s.text);
  return runs.map((r, i) =>
    r.strong || r.dialogue ? (
      <strong key={i} className={r.strong ? "key-phrase" : "dialogue"}>
        {text(r.part)}
      </strong>
    ) : (
      text(r.part)
    ),
  );
}
