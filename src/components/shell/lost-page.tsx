import { ButtonLink } from "@/components/myrtle/button";
import { SprigDivider } from "@/components/myrtle/ornament";

/**
 * The body of the 404 page: what happened in one line, and the three ways
 * back in. Shared by the site's own 404 and the root one for unmatched URLs.
 */
export function LostPage() {
  return (
    <div className="mx-auto max-w-measure-reading py-(--space-7) text-center">
      <p className="type-ui-caption text-ink-muted">Page not found</p>
      <h1 className="mt-2 font-reading text-4xl font-medium">
        This page isn&rsquo;t here
      </h1>
      <p className="mt-(--space-4) font-ui leading-relaxed text-ink-muted">
        The link may be old, or the address may have a typo. These will get you
        back on your way.
      </p>
      <SprigDivider className="my-(--space-6)" />
      <div className="flex flex-wrap justify-center gap-(--space-3)">
        <ButtonLink href="/">Home</ButtonLink>
        <ButtonLink href="/bible" variant="secondary">
          The books
        </ButtonLink>
        <ButtonLink href="/paths" variant="secondary">
          Paths
        </ButtonLink>
      </div>
    </div>
  );
}
