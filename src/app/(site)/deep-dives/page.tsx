import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { DiveArtFigure } from "@/components/deep-dive/dive-art";
import { Portrait } from "@/components/myrtle/portrait";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { getPortrait } from "@/lib/art";
import {
  getContent,
  journeyAwards,
  visibleDives,
} from "@/lib/content/site-content";
import { PANEL_RAISED } from "@/lib/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Bible deep dives: long reads on people and places",
  ...canonical("/deep-dives"),
  description:
    "Long looks at the Bible's main people, places, objects and ideas: in Scripture, in history, on the map and in the world since.",
};

export default function Page() {
  const entities = getContent().entities;
  const awards = journeyAwards();
  const dives = visibleDives().flatMap((d) => {
    const [kind, id] = d.entity.split(":");
    const subject = entities.find((e) => e.kind === kind && e.id === id);
    if (!subject) return [];
    const award = awards.find(
      (a) => a.rule.type === "deep-dive-complete" && a.rule.dive === d.id,
    );
    return [{ dive: d, subject, award }];
  });

  return (
    <div className="pb-16">
      <Breadcrumb items={[{ label: "Deep dives" }]} />
      <header className="mt-6 max-w-3xl">
        <h1 className="font-read text-read-3 leading-read-tight font-medium">
          Deep dives
        </h1>
        <p className="mt-3 font-sans text-base text-ink-muted">
          One subject, all the way down: what the Bible says, what history can
          and cannot tell us, where it happened, and what it has meant since.
          Short checks run all the way through. Get every one right to earn the
          dive&rsquo;s award.
        </p>
      </header>

      {dives.length === 0 && (
        <p className="mt-8 max-w-3xl font-ui text-base text-ink-muted">
          The first deep dives are still being written and checked. They will
          appear here once they are ready.
        </p>
      )}
      <ul className="mt-8 grid max-w-3xl gap-4">
        {dives.map(({ dive, subject, award }) => (
          <li key={dive.id}>
            <Link
              href={`/deep-dives/${dive.id}`}
              className={cn(
                PANEL_RAISED,
                "block transition-colors hover:border-ink-muted",
              )}
            >
              <DiveArtFigure art={dive.hero} shape="card" />
              <span className="flex items-start gap-4 p-5">
                {getPortrait(subject.portrait) && (
                  <Portrait id={subject.portrait!} size={56} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-read text-xl font-medium">
                      {subject.name}
                    </span>
                  </span>
                  <span className="mt-1 block font-sans text-[0.9375rem] text-ink-muted">
                    {dive.dek}
                  </span>
                  <span className="mt-2 block font-ui text-sm text-ink-muted">
                    {dive.sections.length} sections ·{" "}
                    {dive.sections.reduce((n, s) => n + s.questions.length, 0)}{" "}
                    questions
                    {award && <> · Award: {award.title}</>}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
