import Image from "@/components/myrtle/media-image";
import { ArtSwap } from "@/components/myrtle/art-swap";
import Link from "@/components/myrtle/link";
import { Headphones, ImageIcon } from "lucide-react";
import { PictureCredit } from "@/components/myrtle/outside-picture";
import { SceneVignette } from "@/components/myrtle/scene";
import { PathCardPassport } from "@/components/path/path-card-passport";
import { PathChoiceProgress } from "@/components/path/path-choice-progress";
import { pathIndex, type VisiblePath } from "@/lib/content/paths";
import type { Award } from "@/lib/content/schema";
import { getScene } from "@/lib/scenes";
import { pathNarrated } from "@/lib/content/stop-narration";
import { pathHref } from "@/lib/path-href";
import { pathPlain } from "@/lib/path-art";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

/** The kicker of an entity path's card, by what it follows. */
const FOLLOWS = {
  person: "One life",
  place: "One place",
  thing: "One thing",
} as const;

/**
 * One path to walk: its painting (or a slot for one), how long it is, what
 * walking it earns, and the reader's progress. Used on /paths and My Journey.
 */
export function PathChoiceCard({
  path,
  award,
  sizes = "(min-width: 48rem) 30rem, 100vw",
  headingLevel = 2,
}: {
  path: VisiblePath;
  award?: Award;
  sizes?: string;
  headingLevel?: 2 | 3;
}) {
  const info = pathIndex(path.id);
  const minutes = path.sessions.reduce((n, s) => n + s.minutes, 0);
  const H = headingLevel === 2 ? "h2" : "h3";
  const scene = path.scene && getScene(path.scene) ? path.scene : undefined;
  const plain = pathPlain(path.id);
  return (
    // The title's link stretches over the whole card, so the passport can
    // be a button of its own inside it (a button may not sit in a link).
    <div
      className={cn(
        CARD,
        "group relative flex h-full flex-col gap-(--space-3) hover:border-rule-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus",
      )}
    >
      {scene ? (
        <div data-ai-art-main={plain ? "" : undefined}>
          <SceneVignette id={scene} sizes={sizes} caption={false} />
        </div>
      ) : null}
      {plain && (
        <figure data-ai-art-alt={scene ? "" : undefined}>
          <div className="relative aspect-[1376/768] overflow-hidden bg-surface-sunken">
            <ArtSwap img={plain}>
              {(pic, paired) => (
                <Image
                  src={pic.src}
                  alt={pic.alt}
                  fill
                  sizes={sizes}
                  loading={paired ? "lazy" : undefined}
                  className="object-cover"
                  style={{
                    objectPosition: `${(pic.focus?.[0] ?? 0.5) * 100}% ${(pic.focus?.[1] ?? 0.5) * 100}%`,
                  }}
                />
              )}
            </ArtSwap>
          </div>
          {/* Only the source link is raised over the title's stretched
              link, so it takes its own click and the rest of the caption
              still opens the path; no lightbox, since the card is a link. */}
          <figcaption className="mt-(--space-1) type-ui-caption text-ink-muted [&_a]:relative [&_a]:z-2">
            <PictureCredit img={plain} />
          </figcaption>
        </figure>
      )}
      {!scene && !plain && (
        <div
          className="art-placeholder scene-slot grid aspect-[1376/768] place-items-center"
          data-standin="hatched"
          data-standin-for={`path: ${path.id}`}
        >
          <ImageIcon aria-hidden className="size-8 text-ink-muted/60" />
        </div>
      )}
      <p className="type-kicker text-ink">
        {path.id === "whole-story"
          ? "The whole Bible"
          : path.follows
            ? FOLLOWS[path.follows]
            : "One thread"}{" "}
        · about {Math.round(minutes / 5) * 5} minutes in all
        {pathNarrated(path) && (
          <>
            {" "}
            {/* a fact about the path, not a control: the Listen button's
                headphones, muted, kept with its word when the line wraps.
                The icon is the separator, so no dot is left at a line's
                end or start when it wraps at 390 */}
            <span className="inline-flex items-center gap-1 whitespace-nowrap text-ink-muted">
              <Headphones aria-hidden className="size-3.5 flex-none" />
              Narrated
            </span>
          </>
        )}
      </p>
      <H className="font-reading text-2xl font-medium group-hover:underline">
        <Link
          href={pathHref(path.id)}
          className="outline-none after:absolute after:inset-0 after:z-1 after:content-['']"
        >
          {path.title}
        </Link>
      </H>
      <p className="type-ui-body text-ink-muted">{path.summary}</p>
      <div className="mt-auto flex items-end gap-(--space-4)">
        <div className="min-w-0 flex-1 space-y-(--space-3)">
          {award && (
            <p className="type-ui-caption text-ink-muted">
              Walk it all to earn{" "}
              <span className="text-ink">{award.title}</span>
            </p>
          )}
          {info && <PathChoiceProgress path={info} />}
        </div>
        {info && <PathCardPassport path={info} />}
      </div>
    </div>
  );
}

/** The path-complete award for a path, if it has one. */
export function pathAward(awards: Award[], pathId: string) {
  return awards.find(
    (a) => a.rule.type === "path-complete" && a.rule.path === pathId,
  );
}
