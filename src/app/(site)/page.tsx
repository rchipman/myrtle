import Link from "next/link";
import { DropCapParagraph } from "@/components/myrtle/drop-cap";
import { Portrait } from "@/components/myrtle/portrait";
import { JOURNEY, NAV } from "@/lib/story";

const DOOR_ART: Record<string, string> = {
  "/read": "ruth",
  "/atlas": "jerusalem",
  "/threads": "moses",
  "/beyond": "paul",
};

export default function Home() {
  return (
    <div className="space-y-16">
      <section className="max-w-3xl">
        <h1 className="font-serif text-4xl leading-tight font-medium text-balance sm:text-5xl">
          The whole story, told clearly, with the evidence shown.
        </h1>
        <div className="prose-myrtle mt-8">
          <DropCapParagraph level="illuminated">
            Myrtle walks through the Bible book by book: who the people were,
            where things happened, what the big ideas are, and how we know what
            we know. Everything is labelled — what scripture says, what
            historians agree on, what is still debated, and what comes from
            tradition.
          </DropCapParagraph>
        </div>
        <div className="mt-8 flex flex-wrap gap-3 font-sans text-sm">
          <span
            aria-disabled
            className="cursor-not-allowed rounded-full bg-fill-strong px-5 py-2.5 font-medium text-fg-inverse opacity-60"
          >
            Start the path <span className="sr-only">(coming in M2)</span>
          </span>
          <Link
            href="/read"
            className="rounded-full border border-fg px-5 py-2.5 font-medium hover:bg-surface-sunken"
          >
            Explore freely
          </Link>
        </div>
      </section>

      <section aria-labelledby="doors">
        <h2 id="doors" className="sr-only">
          Ways in
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                className="group flex h-full flex-col rounded-2xl border border-rule bg-surface-raised p-5 shadow-card transition-colors hover:border-rule-strong"
              >
                <Portrait id={DOOR_ART[n.href]} size={64} variant="medallion" />
                <span className="mt-4 font-serif text-2xl">{n.label}</span>
                <span className="mt-1 font-sans text-sm text-fg-muted">
                  {n.blurb}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 font-sans text-sm text-fg-muted">
          <Link
            href={JOURNEY.href}
            className="underline underline-offset-4 hover:text-fg"
          >
            {JOURNEY.label}
          </Link>{" "}
          — {JOURNEY.blurb.toLowerCase()}
        </p>
      </section>
    </div>
  );
}
