import { CertaintyBadge } from "./certainty-badge";
import { DatedText } from "./date-chip";
import { Footnotes } from "./footnote";
import { CERTAINTY } from "@/lib/content/certainty";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import type { Notes } from "@/lib/content/footnotes";
import type { Claim } from "@/lib/content/schema";

/**
 * A single labeled claim. The badge and the passage sit on their own line,
 * so the claim reads as one clean paragraph beneath them; debated positions
 * follow as a ruled list, each name above its view. Given `notes`, each
 * ends with superscripts for its sources (a one-sheet's footnotes).
 */
export function ClaimLine({ claim, notes }: { claim: Claim; notes?: Notes }) {
  const refs = claim.refs.map((r) => (isValidRef(r) ? formatRef(r) : r));
  return (
    <div className="handout:text-[9.5pt] handout:leading-[1.3]">
      {/* on paper the badge is words, run into the claim */}
      <strong className="hidden font-ui text-[7pt] font-semibold handout:inline">
        {[CERTAINTY[claim.certainty].short, refs.join("; ")]
          .filter(Boolean)
          .join(", ")}
        .{" "}
      </strong>
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 handout:hidden">
        <CertaintyBadge level={claim.certainty} compact />
        {refs.length > 0 && (
          <span className="type-ui-caption text-ink-muted">
            {refs.join("; ")}
          </span>
        )}
      </p>
      <p className="mt-2 font-reading text-[1.0625rem] leading-relaxed text-ink handout:inline handout:text-[9.5pt] handout:leading-[1.3]">
        <DatedText text={claim.text} />
        {notes && <Footnotes ids={claim.sources} notes={notes} />}
      </p>
      {claim.positions.length > 0 && (
        <dl className="mt-3 space-y-3 border-l-2 border-rule pl-4 handout:mt-[2pt] handout:space-y-[2pt] handout:border-l handout:pl-[8pt] handout:text-[9.5pt] handout:leading-[1.3]">
          {claim.positions.map((p) => (
            <div key={p.label}>
              <dt className="font-ui text-[0.8125rem] font-semibold text-ink handout:text-[7pt]">
                {p.label}
              </dt>
              <dd className="mt-0.5 font-reading text-base leading-relaxed text-ink-muted handout:mt-0 handout:text-[9.5pt] handout:leading-[1.3]">
                <DatedText text={p.text} />
                {notes && <Footnotes ids={p.sources} notes={notes} />}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
