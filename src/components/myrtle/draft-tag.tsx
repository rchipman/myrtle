/** Marks content that is still a draft. Drafts only render in development. */
export function DraftTag() {
  return (
    <span className="rounded-sm border border-dashed border-ink-muted px-1 font-sans text-xs font-medium tracking-normal text-ink-muted normal-case">
      draft
    </span>
  );
}
