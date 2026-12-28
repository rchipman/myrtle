import type { Metadata } from "next";
import type { LucideIcon } from "lucide-react";
import { BookOpen, Footprints, Users } from "lucide-react";
import Image from "@/components/myrtle/media-image";
import { notFound } from "next/navigation";
import { canonical } from "@/lib/seo";
import { QR_SIZE, qrPath } from "@/lib/qr";
import { SITE_URL } from "@/lib/site";
import { MAIN_PATH } from "@/lib/path-href";
import { visiblePath } from "@/lib/content/paths";
import { lentDates, lentPlan, dayMonth } from "@/lib/group-plan";
import Link from "@/components/myrtle/link";
import { ButtonLink } from "@/components/myrtle/button";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { SideSketch } from "@/components/myrtle/side-sketch";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { KICKER, PANEL_HEADING, PANEL_INSET } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { LEGAL_LINK } from "../legal-page";
import { PrintButton, PrintInParchment } from "@/components/myrtle/print-page";
import { CopyLink } from "./copy-link";

const YEAR = 2027;
const HREF = "/groups";

export const metadata: Metadata = {
  title: "Use Myrtle with a group",
  ...canonical(HREF),
  description: `Seven weeks through The Whole Story for Lent ${YEAR}: everyone reads a few short steps each week, and the group meets once to talk about them. Free, with no sign-up.`,
};

function Ring({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-rule-strong text-ink">
      <Icon aria-hidden className="size-5" strokeWidth={1.5} />
    </span>
  );
}

/** A stop's sketch in a plain ring: Myrtle's own art as a medallion. */
function Medallion({
  src,
  focus,
  className,
}: {
  src?: string;
  focus?: number[];
  className?: string;
}) {
  // no sketch: no empty ring (idea-page-no-empty-slot)
  if (!src) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-full border border-rule-strong bg-(--medallion-canvas) p-0.5",
        className,
      )}
    >
      {src && (
        <Image
          src={src}
          alt=""
          width={160}
          loading="eager"
          height={160}
          className="size-full rounded-full object-cover"
          style={
            focus && {
              objectPosition: `${focus[0] * 100}% ${focus[1] * 100}%`,
            }
          }
        />
      )}
    </span>
  );
}

/**
 * Use Myrtle with a group (group-page, Release 3: Ready for Lent; Rob's
 * church network is its first audience): one page a leader can forward, with
 * a seven-week Lent plan through The Whole Story. Built to mock A, from the
 * Keep Myrtle free page's parts: the side sketch, the start panel, the ringed
 * icon list and section headings; each week a hairline row with its stop's
 * sketch, its stops as links and one Reflect question to talk about. The
 * weeks follow the path's arcs (src/lib/group-plan.ts) and slow near the end
 * so the cross falls in Holy Week. A draft, like the path itself.
 *
 * Printed, it is a one-page handout for groups that meet in a room
 * (groups-print-handout, Rob's pick: a print stylesheet): the title, the
 * weeks with their dates, stops and question, and Myrtle's name and link at
 * the foot, with a QR code that opens this page on a phone
 * (group-handout-qr); no nav, buttons, pictures, Draft badge or the
 * how-it-works notes.
 */
export default function Page() {
  const path = visiblePath(MAIN_PATH);
  if (!path) notFound();
  const byId = new Map(path.sessions.map((s) => [s.id, s]));
  const weeks = lentPlan(YEAR).map((w) => ({
    ...w,
    stops: w.stops.flatMap((s) => {
      const session = byId.get(s.id);
      return session ? [{ ...s, session }] : [];
    }),
    asked: byId.get(w.ask),
  }));
  const { ashWednesday, easter } = lentDates(YEAR);
  const throughEaster = weeks
    .filter((w) => !w.after)
    .reduce((n, w) => n + w.stops.length, 0);
  const sideStops = path.sideStops.map((s) => s.title);
  const opener = byId.get("in-the-beginning")?.sketch;
  const stops = weeks.flatMap((w) => w.stops);
  const perStop = Math.round(
    stops.reduce((n, s) => n + s.session.minutes, 0) / (stops.length || 1),
  );

  return (
    <article
      data-handout
      className="space-y-14 py-6 print:space-y-3 print:py-0"
    >
      <SideSketch
        src="/art/covers/sketch/creation.webp"
        alt="A sketch of a river winding between orchards toward a lake and hills, birds in the evening sky."
      >
        <div className="space-y-10 print:space-y-0">
          <header>
            <div className="flex items-center gap-3">
              <p className={KICKER}>For Lent {YEAR}</p>
              <DraftBadge className="print:hidden" />
            </div>
            <h1 className="mt-3 font-reading text-4xl font-medium print:mt-1 print:text-2xl">
              Use Myrtle with a group
            </h1>
            <p className="mt-4 max-w-prose font-reading text-xl text-ink-muted print:hidden">
              Seven weeks through The Whole Story, from creation to the empty
              tomb, ending on Easter Sunday. Everyone reads a few short steps on
              their own each week, and the group meets once to talk about them.
            </p>
          </header>

          <section
            aria-label="Start"
            className={cn(
              PANEL_INSET,
              "flex max-w-2xl flex-col items-start gap-5 p-(--space-5) sm:flex-row sm:items-center sm:gap-6 print:hidden",
            )}
          >
            <Medallion
              src={opener?.src}
              focus={opener?.focus}
              className="size-16 sm:size-22"
            />
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <ButtonLink href="/path" size="lg">
                  Start The Whole Story
                </ButtonLink>
                <CopyLink url={`${SITE_URL}${HREF}`} />
              </div>
              <p className="font-ui text-sm text-ink-muted">
                Send your group this page:{" "}
                <span className="font-semibold whitespace-nowrap text-ink">
                  {SITE_URL.replace(/^https:\/\//, "")}
                  {HREF}
                </span>
                . Free for everyone, with no sign-up; each reader&rsquo;s place
                is kept on their own phone or computer.
              </p>
            </div>
          </section>

          <section aria-labelledby="how" className="space-y-5 print:hidden">
            <SectionHeading id="how" title="How it works" />
            <ul className="max-w-2xl space-y-5">
              <li className="flex gap-4">
                <Ring icon={Footprints} />
                <div>
                  <h3 className={PANEL_HEADING}>
                    {throughEaster} steps, through Easter Sunday
                  </h3>
                  <p className="mt-1 font-ui text-sm text-ink-muted">
                    The Whole Story walks the Bible in order. A step takes about
                    10 minutes: a short read, a picture, a question or two, and
                    a moment to reflect.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <Ring icon={Users} />
                <div>
                  <h3 className={PANEL_HEADING}>Read alone, talk together</h3>
                  <p className="mt-1 font-ui text-sm text-ink-muted">
                    Each person reads the week&rsquo;s steps in their own time.
                    When you meet, start with the week&rsquo;s question below;
                    it is the one the path asks at that step&rsquo;s Reflect.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <Ring icon={BookOpen} />
                <div>
                  <h3 className={PANEL_HEADING}>The hard parts are named</h3>
                  <p className="mt-1 font-ui text-sm text-ink-muted">
                    The flood, the conquest and the exile are in the story, and
                    the path says so plainly. Every step shows its sources and
                    how sure we are.
                  </p>
                </div>
              </li>
            </ul>
          </section>
        </div>
      </SideSketch>

      <section aria-labelledby="weeks" className="space-y-6 print:space-y-2">
        <SectionHeading
          id="weeks"
          title="Seven weeks to Easter"
          className="print:[&>h2]:text-xl"
        />
        <p className="max-w-prose font-ui text-ink-muted print:max-w-none print:text-xs">
          Lent {YEAR} runs from Ash Wednesday, {dayMonth(ashWednesday)}, to
          Easter Sunday, {dayMonth(easter)}. Each week is one part of the path;
          it slows down near the end so the cross falls in Holy Week.
        </p>
        {/* a quiet action under the weeks' heading, so the share panel keeps
            its one row */}
        <PrintButton variant="quiet" className="-ml-3 print:hidden">
          Print this plan as a one-page handout
        </PrintButton>
        <ol className="border-b border-rule">
          {weeks.map((w) => {
            const minutes = w.stops.reduce((n, s) => n + s.session.minutes, 0);
            return (
              <li
                key={w.label}
                className={cn(
                  "grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-(--space-4) gap-y-(--space-3) border-t py-(--space-5) break-inside-avoid md:grid-cols-[4.5rem_minmax(0,1fr)_15rem] md:gap-x-(--space-5) print:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] print:gap-x-(--space-4) print:gap-y-0 print:py-1.5",
                  w.holy ? "border-rule-strong" : "border-rule",
                )}
              >
                <Medallion
                  src={w.asked?.sketch?.src}
                  focus={w.asked?.sketch?.focus}
                  className="size-14 md:size-18 print:hidden"
                />
                <div className="min-w-0">
                  <p className={KICKER}>{w.label}</p>
                  <h3 className="mt-1 font-reading text-xl text-ink print:mt-0 print:text-base">
                    {w.title}
                  </h3>
                  <ul className="mt-2 flex flex-wrap gap-x-2 gap-y-1 font-ui text-sm text-ink-muted print:mt-0.5 print:gap-y-0 print:text-xs">
                    {w.stops.map((s, i) => (
                      <li key={s.id} className="flex gap-2">
                        <span>
                          <Link href={`/path/${s.id}`} className={LEGAL_LINK}>
                            {s.session.title}
                          </Link>
                          {s.on && ` on ${s.on}`}
                        </span>
                        {i < w.stops.length - 1 && <span aria-hidden>·</span>}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 type-ui-caption text-ink-muted print:hidden">
                    {w.after
                      ? `${w.stops.length} steps to finish the path, for one more meeting or on your own`
                      : `${w.stops.length} steps · about ${minutes} minutes`}
                  </p>
                </div>
                {w.asked && (
                  <div className="col-start-2 md:col-start-3 md:border-l md:border-rule md:pl-(--space-5) print:col-start-2 print:border-l print:border-rule print:pl-(--space-4) print:leading-snug">
                    <p className="font-ui text-sm font-semibold text-ink-muted print:inline print:text-xs">
                      To talk about
                    </p>
                    <p className="mt-1 font-reading text-lg leading-snug text-ink print:ml-1 print:inline print:text-sm">
                      {w.asked.reflect}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {sideStops.length > 0 && (
          <p className="max-w-prose font-ui text-sm text-ink-muted print:hidden">
            {sideStops.length} side stops wait along the way for anyone who
            wants more: {sideStops.slice(0, -1).join(", ")} and{" "}
            {sideStops.at(-1)}.
          </p>
        )}
      </section>

      {path.lesson && (
        <section aria-labelledby="shows" className="space-y-5 print:hidden">
          <SectionHeading id="shows" title="What the story shows" />
          <p className="max-w-prose font-reading text-xl text-ink">
            {path.lesson}
          </p>
        </section>
      )}

      <p className="max-w-prose border-t border-rule pt-6 font-ui text-sm text-ink-muted print:hidden">
        The Whole Story is a draft, checked by review agents and open to
        correction; if something reads wrong,{" "}
        <Link href="/report" className={LEGAL_LINK}>
          report a problem
        </Link>
        . Myrtle is made by one person, not a church, and holds no one
        tradition&rsquo;s view;{" "}
        <Link href="/how-we-built-this" className={LEGAL_LINK}>
          How we built this
        </Link>{" "}
        says how every page is checked.
      </p>
      <PrintInParchment />
      {/* the handout's foot: who made it and where the path is; the gap keeps
          the clear space a QR code needs beside it */}
      <div className="hidden break-inside-avoid items-center gap-(--space-5) print:flex">
        <svg
          data-qr
          viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
          shapeRendering="crispEdges"
          role="img"
          aria-label="QR code that opens this page"
          className="size-[0.9in] shrink-0"
        >
          <rect width={QR_SIZE} height={QR_SIZE} fill="white" />
          <path d={qrPath(`${SITE_URL}${HREF}`)} fill="black" />
        </svg>
        <p className="font-ui text-xs text-ink-muted">
          Myrtle, free with no sign-up:{" "}
          <span className="font-semibold text-ink">
            {SITE_URL.replace(/^https:\/\//, "")}
            {HREF}
          </span>
          . Each step is about {perStop} minutes; your place is kept on your own
          phone or computer.
        </p>
      </div>
    </article>
  );
}
