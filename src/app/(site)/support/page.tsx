import type { Metadata } from "next";
import type { LucideIcon } from "lucide-react";
import {
  AudioLines,
  Flag,
  Footprints,
  Globe,
  Share2,
  Users,
} from "lucide-react";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { SideSketch } from "@/components/myrtle/side-sketch";
import { KofiButton } from "@/components/myrtle/kofi-button";
import { GrowingSprig } from "@/components/myrtle/growing-sprig";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { PANEL_HEADING, PANEL_INSET } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { MAIN_PATH } from "@/lib/path-href";
import { visiblePath } from "@/lib/content/paths";
import { LEGAL_LINK } from "../legal-page";

export const metadata: Metadata = {
  title: "Keep Myrtle free",
  ...canonical("/support"),
  description:
    "Myrtle is free, with no ads and no paywall. If it helps you, a tip on Ko-fi helps pay for hosting and for new paths.",
};

const P = "max-w-prose font-ui text-ink-muted";

const GOES: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: Globe,
    title: "Every page, for every reader",
    body: "The hosting that serves all 1,189 chapters, the Atlas and the paths, quickly, wherever you read.",
  },
  {
    icon: AudioLines,
    title: "Voices and pictures",
    body: "The AI models that help write, draw and read Myrtle aloud, each checked before anything is kept.",
  },
  {
    icon: Footprints,
    title: "New paths",
    body: "Time to make more ways through the story: new paths, people and places, and the art to go with them.",
  },
];

const HELP: Array<{ icon: LucideIcon; body: React.ReactNode }> = [
  { icon: Share2, body: "Tell a friend who wants to read the Bible." },
  {
    icon: Users,
    body: "Share it with your church, small group or homeschool group.",
  },
  {
    icon: Flag,
    body: (
      <>
        <Link href="/report" className={LEGAL_LINK}>
          Report a problem
        </Link>{" "}
        when you find one.
      </>
    ),
  },
];

/** The group row, linked to /groups while The Whole Story (its plan) shows. */
const GROUP_ROW = (
  <>
    Share it with your church, small group or homeschool group;{" "}
    <Link href="/groups" className={LEGAL_LINK}>
      Use Myrtle with a group
    </Link>{" "}
    has a plan for Lent.
  </>
);

function Ring({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-rule-strong text-ink">
      <Icon aria-hidden className="size-5" strokeWidth={1.5} />
    </span>
  );
}

/**
 * Keep Myrtle free (Rob, 2026-12-14, keep-free-page; brief in
 * docs/plans/mvp.md; "lets make it a bit more visual", then "a side column
 * image, ideally the tip button is above the fold"): the note and the one
 * Ko-fi button beside a sprig, with the tall Creation sketch in a side
 * column on wide screens (hidden on phones, so the button stays high), then
 * where a tip goes beside it, then other ways to help. No popups,
 * banners or nags in the reader. Not signed: Myrtle keeps Rob's name to the
 * byline on How we built this. The monthly cost beside what came in, and
 * sponsors, come later.
 */
export default function Page() {
  const groups = visiblePath(MAIN_PATH) !== null;
  return (
    <article className="space-y-14 py-6">
      <SideSketch
        src="/art/covers/sketch/creation.webp"
        alt="A sketch of a river winding between orchards toward a lake and hills, birds in the evening sky."
      >
        <div className="space-y-8">
          <header>
            <h1 className="font-reading text-4xl font-medium">
              Keep Myrtle free
            </h1>
            <p className="mt-4 max-w-prose font-reading text-xl text-ink-muted">
              Myrtle is free for everyone, with no ads and no paywall, and it
              will stay that way. If it has helped you read the Bible, a tip
              helps keep it growing.
            </p>
          </header>
          <section
            aria-label="Leave a tip"
            className={cn(
              PANEL_INSET,
              "flex max-w-2xl items-center gap-6 p-(--space-5)",
            )}
          >
            <GrowingSprig
              grown={1}
              bloom
              size={88}
              className="hidden sm:block"
            />
            <div className="space-y-4">
              <KofiButton />
              <p className="font-ui text-sm text-ink-muted">
                Tips are optional: every part of Myrtle stays free whether you
                leave one or not. Ko-fi handles the payment; Myrtle never sees
                your card details.
              </p>
            </div>
          </section>
          <section aria-labelledby="goes" className="space-y-5">
            <SectionHeading id="goes" title="Where a tip goes" />
            <ul className="max-w-2xl space-y-5">
              {GOES.map((g) => (
                <li key={g.title} className="flex gap-4">
                  <Ring icon={g.icon} />
                  <div>
                    <h3 className={PANEL_HEADING}>{g.title}</h3>
                    <p className="mt-1 font-ui text-sm text-ink-muted">
                      {g.body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </SideSketch>

      <section aria-labelledby="help" className="space-y-6">
        <SectionHeading id="help" title="Other ways to help" />
        <ul className="space-y-4">
          {HELP.map((h, i) => (
            <li key={i} className="flex items-center gap-4">
              <Ring icon={h.icon} />
              <p className="font-ui text-ink-muted">
                {groups && h.icon === Users ? GROUP_ROW : h.body}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <p className={cn(P, "border-t border-rule pt-6 text-sm")}>
        Myrtle is made by one person, not a charity or a church, so tips are
        gifts to a person and are not tax-deductible. It is made with AI models;{" "}
        <Link href="/how-we-built-this" className={LEGAL_LINK}>
          How we built this
        </Link>{" "}
        says who does what and how every page is checked.
      </p>
    </article>
  );
}
