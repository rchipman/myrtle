import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { SideSketch } from "@/components/myrtle/side-sketch";
import { Check } from "lucide-react";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { DraftBadge } from "@/components/myrtle/draft-badge";

export const metadata: Metadata = {
  title: "Roadmap",
  ...canonical("/roadmap"),
  description: "What Myrtle is working on, and what comes after.",
};

/** done: ticked. underWay: started, not finished; one line saying how far,
 * in counts, never a date (roadmap-page-release-2). */
type Item = { what: string; more?: string; done?: boolean; underWay?: string };

/** The first full release: docs/plans/mvp.md, in readers' words. */
const FIRST: Item[] = [
  {
    what: "Key ideas for all 66 books",
    more: "Each book opened up in a deck of its big ideas, with quotes and questions.",
    done: true,
  },
  {
    what: "Questions for every chapter",
    more: "Three for each of the 1,189 chapters, a test for each book, and stamps and seals to earn.",
    done: true,
  },
  {
    what: "Every chapter read aloud, word by word",
    more: "The words light up as the narrator reads them, in two translations.",
    done: true,
  },
  {
    what: "Choose your narrator",
    more: "Seven voices across the two translations, two human and five AI, each labelled.",
    done: true,
  },
  {
    what: "Music and scene sound for every book",
    more: "Music under every chapter, chosen for its mood, with the sound of the scene where there is one.",
    done: true,
  },
  {
    what: "Paths",
    more: "The Whole Story from Genesis to Revelation, and 10 to 15 more, plus short paths that follow one person, place, idea or object through the Bible.",
    underWay:
      "the Whole Story and 9 more, plus 8 short paths, all read aloud. One more to reach 10.",
  },
  {
    what: "Where and why the Gospels differ",
    more: "The four accounts side by side, with what scholars say about why.",
    done: true,
  },
  {
    what: "A note before the hardest chapters",
    more: "One line saying what happens and why the Bible tells it. You decide whether to read on.",
    done: true,
  },
  {
    what: "The Atlas and the glossary filled out",
    more: "Every place, person and idea the site mentions, with a summary and a source.",
    underWay: "835 entries, 420 with a full page, 277 places on the Atlas.",
  },
  {
    what: "Deep dives",
    more: "The 10 most important people, events and ideas, in depth.",
    underWay: "2 of 10, Moses and Abraham, both read aloud.",
  },
  {
    what: "Fast pages",
    more: "Every page opens quickly, even on a phone with a weak signal.",
    done: true,
  },
  {
    what: "Explorer and Scholar modes, and a Journal",
    more: "Read freely, or earn your way through. Keep your notes and highlights in one place.",
    done: true,
  },
  {
    what: "Worlds",
    more: "Daily life in three eras: food, work, clothing, music, government.",
  },
  {
    what: "Beyond the 66 books",
    more: "The books outside the Bible as history, where scholars disagree, and the languages it was written in.",
  },
];

/** After the first release, in no fixed order and with no dates. */
const AFTER: Item[] = [
  {
    what: "Keep your place on every device",
    more: "An optional account, so your progress, notes and highlights follow you. Reading will never need one.",
  },
  {
    what: "Myrtle on your home screen",
    more: "Install it from the browser, and read without a connection.",
  },
  {
    what: "iPhone and Android apps",
  },
  {
    what: "Tell us what helped",
    more: "Rate a page, so the best of Myrtle rises and the rest gets fixed.",
  },
  {
    what: "Better for everyone",
    more: "More work for screen readers, keyboards and larger text.",
  },
  {
    what: "Reading together",
    more: "Ways for friends, small groups and churches to read and talk together. We are still thinking this one through.",
  },
];

/**
 * What's coming (Rob, 2026-12-10: "a roadmap page ... supabase, ios/android
 * apps, community features"; "lets leave timing out of it other than MVP").
 * Only the first full release gets a date; everything after it comes when
 * it is ready. Keep the first list in step with docs/plans/mvp.md.
 */
export default function RoadmapPage() {
  const done = FIRST.filter((i) => i.done).length;
  const underWay = FIRST.filter((i) => i.underWay).length;
  return (
    <SideSketch
      src="/art/covers/sketch/wilderness.webp"
      alt="A sketch of black tents pitched in a desert valley below a great rock mountain."
    >
      <article className="max-w-3xl space-y-14 py-6">
        <header>
          <DraftBadge />
          <h1 className="mt-1 font-reading text-4xl font-medium">Roadmap</h1>
          <p className="mt-4 font-reading text-xl text-ink-muted">
            Myrtle is free, and it will stay free. Here is what we are working
            on now, and what comes after. Only the first full release has a
            target date. Everything after it comes when it is ready.
          </p>
        </header>

        <section aria-labelledby="first" className="space-y-4">
          <SectionHeading id="first" title="The first full release" />
          <p className="font-ui text-ink-muted">
            Target: early 2027. {done} of {FIRST.length} done, {underWay} under
            way.
          </p>
          <List items={FIRST} />
        </section>

        <section aria-labelledby="after" className="space-y-4">
          <SectionHeading id="after" title="After that" />
          <p className="font-ui text-ink-muted">In no fixed order.</p>
          <List items={AFTER} />
        </section>

        <p className="font-ui text-sm text-ink-muted">
          This page is a draft, like much of Myrtle: we would rather share it
          now and hear from you. Something missing, or something you would like
          to see first?{" "}
          <Link href="/report" className="underline underline-offset-2">
            Tell us
          </Link>
          .
        </p>
      </article>
    </SideSketch>
  );
}

function List({ items }: { items: Item[] }) {
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {items.map((i) => (
        <li key={i.what} className="flex gap-3 py-4">
          <span
            aria-hidden
            className={
              i.done
                ? "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ink text-on-ink"
                : "mt-0.5 size-6 shrink-0 rounded-full border border-rule-strong"
            }
          >
            {i.done && <Check className="size-3.5" strokeWidth={3} />}
          </span>
          <div className="min-w-0">
            <p className="font-ui font-medium">
              {i.what}
              {i.done && <span className="sr-only"> (done)</span>}
            </p>
            {i.more && (
              <p className="mt-1 font-ui text-sm text-ink-muted">{i.more}</p>
            )}
            {i.underWay && (
              <p className="mt-1 font-ui text-sm text-ink">
                <span className="font-medium">Under way:</span> {i.underWay}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
