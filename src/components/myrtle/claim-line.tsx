import { CertaintyBadge } from "./certainty-badge";
import type { Claim } from "@/lib/content/schema";

/** A single labeled claim: badge inline, debated positions listed beneath. */
export function ClaimLine({ claim }: { claim: Claim }) {
  return (
    <div className="font-sans text-sm leading-relaxed">
      <p>
        <CertaintyBadge
          level={claim.certainty}
          compact
          className="mr-1.5 -translate-y-px"
        />
        {claim.text}
        {claim.refs.length > 0 && (
          <span className="text-fg-muted"> ({claim.refs.join("; ")})</span>
        )}
      </p>
      {claim.positions.length > 0 && (
        <ul className="mt-1.5 space-y-1 border-l border-dashed border-rule-strong pl-3 text-fg-muted">
          {claim.positions.map((p) => (
            <li key={p.label}>
              <span className="font-medium text-fg">{p.label}:</span> {p.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
