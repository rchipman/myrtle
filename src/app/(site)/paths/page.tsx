import type { Metadata } from "next";
import Link from "next/link";
import { ImageIcon } from "lucide-react";
import { SceneVignette } from "@/components/myrtle/scene";
import { PathChoiceProgress } from "@/components/path/path-choice-progress";
import { pathIndex, visiblePaths } from "@/lib/content/paths";
import { journeyAwards } from "@/lib/content/site-content";
import { getScene } from "@/lib/scenes";
import { pathHref } from "@/lib/path-href";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Paths",
  description:
    "Guided paths through the Bible: the whole story, and shorter paths on one theme, each with its own award.",
};

/**
 * Every path to walk: The Whole Story first, then the shorter paths on one
 * theme. Each card leads with its painting (or a slot for one), says how long
 * it is and what walking it earns, and shows the reader's progress.
 */
export default function Page() {
  const paths = visiblePaths();
  const awards = journeyAwards();
  return (
    <div className="max-w-5xl space-y-(--space-6) py-6">
      <header className="max-w-2xl">
        <h1 className="font-reading text-4xl font-medium">Paths</h1>
        <p className="mt-4 font-reading text-xl text-ink-muted">
          Guided sessions, a few minutes each. The Whole Story walks the Bible
          from beginning to end; the shorter paths follow one thread through it.
          Everything you read on one counts on every other.
        </p>
      </header>
      {paths.length === 0 ? (
        <p className="type-lead text-ink-muted">
          The first paths open soon. Until then, every book is open to{" "}
          <Link
            href="/read"
            className="text-ink underline decoration-rule-strong underline-offset-4"
          >
            read
          </Link>
          .
        </p>
      ) : (
        <ul className="grid gap-(--space-5) md:grid-cols-2">
          {paths.map((p) => {
            const info = pathIndex(p.id);
            const award = awards.find(
              (a) => a.rule.type === "path-complete" && a.rule.path === p.id,
            );
            const minutes = p.sessions.reduce((n, s) => n + s.minutes, 0);
            return (
              <li key={p.id}>
                <Link
                  href={pathHref(p.id)}
                  className={cn(
                    CARD,
                    "group flex h-full flex-col gap-(--space-3) hover:border-rule-strong focus-visible:outline-2 focus-visible:outline-focus",
                  )}
                >
                  {p.scene && getScene(p.scene) ? (
                    <SceneVignette
                      id={p.scene}
                      sizes="(min-width: 48rem) 30rem, 100vw"
                      caption={false}
                    />
                  ) : (
                    <div className="art-placeholder scene-slot grid aspect-[1376/768] place-items-center">
                      <ImageIcon
                        aria-hidden
                        className="size-8 text-ink-muted/60"
                      />
                    </div>
                  )}
                  <p className="type-ui-overline text-ink-muted">
                    {p.id === "whole-story" ? "The whole Bible" : "One thread"}{" "}
                    · about {Math.round(minutes / 5) * 5} minutes in all
                    {p.status === "draft" && " · Draft"}
                  </p>
                  <h2 className="font-reading text-2xl font-medium group-hover:underline">
                    {p.title}
                  </h2>
                  <p className="type-ui-body text-ink-muted">{p.summary}</p>
                  {award && (
                    <p className="type-ui-caption text-ink-muted">
                      Walk it all to earn{" "}
                      <span className="text-ink">{award.title}</span>
                    </p>
                  )}
                  <div className="mt-auto">
                    {info && <PathChoiceProgress path={info} />}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
