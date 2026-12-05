import Link from "next/link";
import { DidYouKnowCard } from "@/components/home/did-you-know-card";
import { DoorCards } from "@/components/home/door-cards";
import { Hero } from "@/components/home/hero";
import { PathCard } from "@/components/home/path-card";
import { DropCapParagraph } from "@/components/myrtle/drop-cap";
import { RuledHeading, SprigDivider } from "@/components/myrtle/ornament";
import { formatRef } from "@/lib/bible/reference";
import { isVisible, loadContentOrThrow } from "@/lib/content/load";
import { JOURNEY } from "@/lib/story";
import { cn } from "@/lib/cn";

/** Never more than one Did-you-know per screen: the first visible one. */
function homeFact() {
  const f = loadContentOrThrow().facts.find(isVisible);
  return (
    f && {
      id: f.id,
      title: f.title,
      text: f.claim.text,
      certainty: f.claim.certainty,
      refs: f.claim.refs.map(formatRef),
    }
  );
}

export default function Home() {
  const fact = homeFact();
  return (
    <div className="space-y-(--space-7) lg:space-y-(--space-8)">
      <Hero />

      <div className={cn("grid gap-(--space-5)", fact && "lg:grid-cols-2")}>
        <PathCard />
        {fact && <DidYouKnowCard fact={fact} />}
      </div>

      <section
        aria-label="About Myrtle"
        className="mx-auto max-w-measure-reading"
      >
        <SprigDivider className="mb-(--space-6)" />
        <div className="prose-myrtle">
          <DropCapParagraph>
            Myrtle walks through the Bible book by book: who the people were,
            where things happened, what the big ideas are, and how we know what
            we know. Everything is labelled — what scripture says, what
            historians agree on, what is still debated, and what comes from
            tradition.
          </DropCapParagraph>
        </div>
      </section>

      <section aria-labelledby="doors" className="space-y-(--space-5)">
        <RuledHeading id="doors">Four ways in</RuledHeading>
        <DoorCards />
        <p className="type-ui-caption text-ink-muted">
          <Link
            href={JOURNEY.href}
            className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            {JOURNEY.label}
          </Link>{" "}
          · {JOURNEY.blurb}
        </p>
      </section>
    </div>
  );
}
