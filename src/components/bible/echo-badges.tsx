import {
  isLoose,
  STRENGTH_LABEL,
  type EchoStrength,
  type LinkTags,
} from "@/lib/content/echo-notes";

const PILL =
  "inline-flex items-center rounded-full border px-1.5 py-px font-sans text-[10px] font-semibold tracking-[0.08em] uppercase";

/** What kind of link this is, beside its reference. */
export function StrengthBadge({ strength }: { strength?: EchoStrength }) {
  if (!strength) return null;
  return (
    <span
      className={`${PILL} ${
        isLoose(strength)
          ? "border-dashed border-rule text-ink-muted"
          : "border-gilt/70 text-ink"
      }`}
    >
      {STRENGTH_LABEL[strength]}
    </span>
  );
}

/** What a link's tags say on hover (Rob, 2026-12-13): named, not argued. */
const TAG_TIP = {
  prophecy: "Read as a prophecy of Jesus",
  blessing: "God keeps a promise",
  judgment: "God carries out a warning",
  kept: "A law of Moses kept",
  broken: "A law of Moses broken",
  foreshadow: "Read as a picture of Jesus",
  same: "The same event, told twice",
  reversal: "The later passage turns the earlier around",
} as const;

function Tag({
  label,
  tip,
}: {
  label: string;
  tip: (typeof TAG_TIP)[keyof typeof TAG_TIP];
}) {
  return (
    <span data-tip={tip} className={`${PILL} border-gilt bg-gilt/15 text-ink`}>
      {label}
    </span>
  );
}

/**
 * A link's tags, gold beside its strength: Prophecy, Promise, Law,
 * Foreshadowing, Same story, Reversal. On the echoes pages and in the
 * chapter panel's links to the rest of Scripture.
 */
export function TagBadges({ tags }: { tags: LinkTags }) {
  return (
    <>
      {tags.prophecy && <Tag label="Prophecy" tip={TAG_TIP.prophecy} />}
      {tags.promise && <Tag label="Promise" tip={TAG_TIP[tags.promise]} />}
      {tags.law && <Tag label="Law" tip={TAG_TIP[tags.law]} />}
      {tags.foreshadow && (
        <Tag label="Foreshadowing" tip={TAG_TIP.foreshadow} />
      )}
      {tags.same && <Tag label="Same story" tip={TAG_TIP.same} />}
      {tags.reversal && <Tag label="Reversal" tip={TAG_TIP.reversal} />}
    </>
  );
}
