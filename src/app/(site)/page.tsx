import Link from "next/link";
import { Wordmark } from "@/components/myrtle/brand";
import { DropCapParagraph } from "@/components/myrtle/drop-cap";
import { OpeningScenes } from "@/components/myrtle/opening-scenes";
import { Portrait } from "@/components/myrtle/portrait";
import { openingScenes, SCENE_SIZE, sceneSrc } from "@/lib/scenes";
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
      <OpeningScreen />

      <section className="max-w-3xl">
        <div className="prose-myrtle">
          <DropCapParagraph level="illuminated">
            Myrtle walks through the Bible book by book: who the people were,
            where things happened, what the big ideas are, and how we know what
            we know. Everything is labelled — what scripture says, what
            historians agree on, what is still debated, and what comes from
            tradition.
          </DropCapParagraph>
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

/** First visit: painted scenes, the wordmark, and the first choice (no login in v1). */
function OpeningScreen() {
  const scenes = openingScenes();
  const calm = scenes[0]?.calm === "top-right" ? "top-right" : "top-left";
  return (
    <OpeningScenes
      calm={calm}
      slides={scenes.map((s) => ({
        id: s.id,
        src: sceneSrc(s.id),
        alt: s.alt,
        title: s.title,
        ...SCENE_SIZE,
      }))}
    >
      <Wordmark tagline={false} className="text-2xl" />
      <h1 className="mt-3 font-serif text-xl leading-snug font-medium text-balance">
        The whole story, told clearly, with the evidence shown.
      </h1>
      <div className="mt-4 flex flex-wrap gap-2.5 font-sans text-sm">
        <span
          aria-disabled
          className="cursor-not-allowed rounded-full bg-fill-strong px-4 py-2 font-medium text-fg-inverse opacity-60"
        >
          Guide me <span className="sr-only">(coming in M2)</span>
        </span>
        <Link
          href="/read"
          className="rounded-full border border-fg bg-bg px-4 py-2 font-medium hover:bg-surface-sunken"
        >
          Let me explore
        </Link>
      </div>
    </OpeningScenes>
  );
}
