import type { Metadata } from "next";
import type { LucideIcon } from "lucide-react";
import {
  AudioLines,
  EyeOff,
  Flag,
  Footprints,
  Globe,
  Link as LinkIcon,
  List,
  Share2,
  User,
  Users,
} from "lucide-react";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { SideSketch } from "@/components/myrtle/side-sketch";
import { KofiButton } from "@/components/myrtle/kofi-button";
import { GrowingSprig } from "@/components/myrtle/growing-sprig";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { KICKER, PANEL_HEADING, PANEL_INSET } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { MAIN_PATH } from "@/lib/path-href";
import { visiblePath } from "@/lib/content/paths";
import { ProgressBar } from "@/components/myrtle/progress-bar";
import { FEEDBACK_EMAIL } from "@/lib/feedback";
import {
  LEDGER,
  SAMPLE_LEDGER,
  covered,
  coveredPercent,
  dollars,
  latestMonth,
  monthCost,
  monthName,
  type CostKind,
  type LedgerMonth,
} from "@/lib/support-ledger";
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

const COST_ICON: Record<CostKind, LucideIcon> = {
  hosting: Globe,
  ai: AudioLines,
  address: LinkIcon,
  accounts: Users,
};

/**
 * The latest month's costs beside what came in: two figures, an ink bar
 * (gold is never money) and one ledger row per cost, in the page's own
 * ring rows split by hairlines. `sample` marks the dev server's made-up
 * figures so nobody takes them for Rob's.
 */
function Costs({ month, sample }: { month: LedgerMonth; sample: boolean }) {
  const cost = monthCost(month);
  const pct = coveredPercent(month);
  return (
    <section aria-labelledby="costs" className="space-y-5">
      <SectionHeading id="costs" title="What Myrtle costs" />
      <div className="max-w-2xl space-y-5">
        <p className="font-ui text-sm text-ink-muted">
          {monthName(month.month)}
          {month.partial ? " so far" : ""}, updated by hand at the end of each
          month.
          {sample && (
            <strong className="font-medium text-ink">
              {" "}
              Sample figures on the dev server only, not real ones.
            </strong>
          )}
        </p>
        <div className="space-y-3">
          <dl className="grid grid-cols-2 gap-(--space-5)">
            <div>
              <dt className="font-ui text-sm text-ink-muted">
                Costs this month
              </dt>
              <dd className="font-reading text-4xl font-medium text-ink tabular-nums">
                {dollars(cost)}
              </dd>
            </div>
            <div>
              <dt className="font-ui text-sm text-ink-muted">
                Came in from tips
              </dt>
              <dd className="font-reading text-4xl font-medium text-ink tabular-nums">
                {dollars(month.cameInCents)}
              </dd>
            </div>
          </dl>
          {cost > 0 && (
            <ProgressBar
              value={Math.min(month.cameInCents, cost)}
              max={cost}
              label="Tips against this month's costs"
              valueText={`${dollars(month.cameInCents)} of ${dollars(cost)}`}
            />
          )}
          <p className="font-ui text-sm text-ink-muted">
            {covered(month)
              ? "Tips covered this month's costs."
              : `Tips covered about ${pct}% of this month's costs.`}{" "}
            Whatever comes in beyond the costs pays for building what is on the{" "}
            <Link href="/roadmap" className={LEGAL_LINK}>
              Roadmap
            </Link>
            .
          </p>
        </div>
        <ul>
          {month.costs.map((c) => (
            <li
              key={c.kind}
              className="flex items-center gap-4 border-t border-rule py-(--space-3) last:border-b"
            >
              <Ring icon={COST_ICON[c.kind]} />
              <div className="min-w-0 flex-1">
                <h3 className={PANEL_HEADING}>{c.title}</h3>
                <p className="font-ui text-sm text-ink-muted">{c.note}</p>
              </div>
              <span
                className={cn(
                  "font-ui whitespace-nowrap tabular-nums",
                  c.cents === 0 ? "text-ink-muted" : "text-ink",
                )}
              >
                {dollars(c.cents)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const SPONSOR_TERMS: Array<{ icon: LucideIcon; body: string }> = [
  { icon: User, body: "One sponsor at a time, chosen by hand." },
  { icon: List, body: "One plain credit line, and nothing else on the page." },
  {
    icon: EyeOff,
    body: "No tracking, no ads, and no say over what Myrtle says.",
  },
];

const SPONSOR_MAILTO = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
  "Sponsoring Myrtle",
)}`;

/**
 * Want to sponsor Myrtle? (Rob, 2026-12-10; DECISIONS): one sponsor at a
 * time, a plain credit line, no tracking, no say over content, no ad
 * network. The ask is a text link to the support address, so the Ko-fi
 * button stays the page's one filled button.
 */
function Sponsor() {
  return (
    <section aria-labelledby="sponsor" className="space-y-6">
      <SectionHeading id="sponsor" title="Want to sponsor Myrtle?" />
      <div className="grid items-start gap-(--space-6) lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="space-y-5">
          <p className="max-w-prose font-ui text-ink-muted">
            A Bible society, publisher or church can cover a year of what Myrtle
            costs. Myrtle takes one sponsor at a time, and there is none yet.
          </p>
          <ul className="space-y-4">
            {SPONSOR_TERMS.map((t) => (
              <li key={t.body} className="flex items-center gap-4">
                <Ring icon={t.icon} />
                <p className="font-ui text-ink-muted">{t.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className={cn(PANEL_INSET, "flex gap-5 p-(--space-5)")}>
          <GrowingSprig
            grown={1}
            bloom={false}
            size={56}
            className="shrink-0"
          />
          <div className="min-w-0 space-y-3">
            <p className={KICKER}>How the credit reads</p>
            <p className="font-reading text-xl text-ink italic">
              Narration this year supported by your society&rsquo;s name.
            </p>
            <p className="font-ui text-sm text-ink-muted">
              Set once, at the foot of the pages it pays for, with no logo and
              no link that tracks.
            </p>
            <p className="font-ui">
              <a href={SPONSOR_MAILTO} className={LEGAL_LINK}>
                Ask about sponsoring
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Keep Myrtle free (Rob, 2026-12-14, keep-free-page; brief in
 * docs/plans/mvp.md; "lets make it a bit more visual", then "a side column
 * image, ideally the tip button is above the fold"): the note and the one
 * Ko-fi button beside a sprig, with the tall Creation sketch in a side
 * column on wide screens (hidden on phones, so the button stays high), then
 * where a tip goes beside it and what Myrtle costs beside what came in
 * (src/lib/support-ledger.ts, kept by hand), then other ways to help and
 * Want to sponsor Myrtle?. No popups, banners or nags in the reader. Not
 * signed: Myrtle keeps Rob's name to the byline on How we built this.
 */
export default function Page() {
  const groups = visiblePath(MAIN_PATH) !== null;
  const sample = LEDGER.length === 0 && process.env.NODE_ENV !== "production";
  const month = latestMonth(sample ? SAMPLE_LEDGER : LEDGER);
  return (
    <article className="space-y-14 py-6">
      <SideSketch
        src="/art/covers/sketch/creation.webp"
        alt="A sketch of a river winding between orchards toward a lake and hills, birds in the evening sky."
      >
        <div className="space-y-8">
          <header>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h1 className="font-reading text-4xl font-medium">
                Keep Myrtle free
              </h1>
              <DraftBadge />
            </div>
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
                Tip once, or every month if you like: Ko-fi does both. Tips are
                optional: every part of Myrtle stays free whether you leave one
                or not. Ko-fi handles the payment; Myrtle never sees your card
                details.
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
          {month && <Costs month={month} sample={sample} />}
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

      <Sponsor />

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
