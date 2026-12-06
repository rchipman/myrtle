import { CertaintyBadge } from "./certainty-badge";
import { DatedText } from "./date-chip";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import type { Claim } from "@/lib/content/schema";

/**
 * A single labeled claim. The badge and the passage sit on their own line,
 * so the claim reads as one clean paragraph beneath them; debated positions
 * follow as a ruled list, each name above its view.
 */
export function ClaimLine({ claim }: { claim: Claim }) {
  const refs = claim.refs.map((r) => (isValidRef(r) ? formatRef(r) : r));
  return (
    <div>
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <CertaintyBadge level={claim.certainty} compact />
        {refs.length > 0 && (
          <span className="type-ui-caption text-ink-muted">
            {refs.join("; ")}
          </span>
        )}
      </p>
      <p className="mt-2 font-reading text-[1.0625rem] leading-relaxed text-ink">
        <DatedText text={claim.text} />
      </p>
      {claim.positions.length > 0 && (
        <dl className="mt-3 space-y-3 border-l-2 border-rule pl-4">
          {claim.positions.map((p) => (
            <div key={p.label}>
              <dt className="font-ui text-[0.8125rem] font-semibold text-ink">
                {p.label}
              </dt>
              <dd className="mt-0.5 font-reading text-base leading-relaxed text-ink-muted">
                <DatedText text={p.text} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
