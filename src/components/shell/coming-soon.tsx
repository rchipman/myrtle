import Link from "next/link";

/** Placeholder for a door that opens in a later milestone. */
export function ComingSoon({
  title,
  blurb,
  milestone,
}: {
  title: string;
  blurb: string;
  milestone: string;
}) {
  return (
    <section className="max-w-2xl py-10">
      <h1 className="font-reading text-4xl font-medium">{title}</h1>
      <p className="mt-3 font-reading text-xl text-ink-muted">{blurb}</p>
      <p className="mt-8 inline-block rounded-full border border-dashed border-rule-strong px-3 py-1 font-ui text-sm text-ink-muted">
        Arrives in {milestone}
      </p>
      <p className="mt-8 font-ui text-sm">
        <Link href="/" className="underline underline-offset-4">
          Back to the start
        </Link>
      </p>
    </section>
  );
}
