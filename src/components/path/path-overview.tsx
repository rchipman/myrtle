"use client";
/**
 * The path's sessions grouped by era, each marked done, current or upcoming
 * from the reader's own records. Every session opens, whatever its mark.
 */
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { usePath, usePathProgress } from "./path-context";
import type { CardImage } from "@/lib/idea-cards";
import { CARD_LINK } from "@/lib/ui";
import { cn } from "@/lib/cn";

export function PathSummaryLine() {
  const path = usePath();
  const p = usePathProgress();
  if (!path || !p) return null;
  const text = p.finished
    ? `All ${p.total} sessions done.`
    : p.started
      ? `Session ${p.current!.n} of ${p.total} · ${p.percent}% of the path`
      : `${p.total} sessions · start whenever you like`;
  return (
    <p className="mt-(--space-3) type-ui-label text-ink" role="status">
      {text}
    </p>
  );
}

/** What a session card shows besides its title: portraits and idea titles. */
export type SessionArt = { images: CardImage[]; ideas: string[] };

/** Up to three portrait medallions, overlapping like cards in a hand. */
function Medallions({ images }: { images: CardImage[] }) {
  if (images.length === 0) return null;
  return (
    <span aria-hidden className="flex shrink-0 -space-x-5">
      {images.map((img, i) => (
        <span
          key={img.src}
          className="relative size-12 overflow-hidden rounded-full border-2 border-surface-raised bg-surface shadow-raised sm:size-20"
          style={{ zIndex: images.length - i }}
        >
          <Image
            src={img.src}
            alt=""
            fill
            sizes="80px"
            className="object-cover transition duration-300 motion-safe:group-hover:scale-105"
          />
        </span>
      ))}
    </span>
  );
}

export function PathOverview({
  eras,
  art = {},
}: {
  /** Era labels by id, in story order, each with an optional scene band. */
  eras: Array<{ id: string; label: string; scene?: ReactNode }>;
  art?: Record<string, SessionArt>;
}) {
  const path = usePath();
  const p = usePathProgress();
  if (!path) return null;
  const groups = eras
    .map((e) => ({
      ...e,
      sessions: path.sessions
        .map((s, i) => ({ ...s, n: i + 1 }))
        .filter((s) => s.era === e.id),
    }))
    .filter((g) => g.sessions.length > 0);

  return (
    <div className="space-y-(--space-7)">
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`era-${g.id}`}>
          {g.scene ? (
            <div className="relative">
              {g.scene}
              <h2
                id={`era-${g.id}`}
                className="absolute bottom-(--space-3) left-(--space-4) rounded-sm bg-surface-raised/90 px-(--space-3) py-1 type-ui-overline text-ink"
              >
                {g.label}
              </h2>
            </div>
          ) : (
            <h2 id={`era-${g.id}`} className="type-ui-overline text-ink-muted">
              {g.label}
            </h2>
          )}
          <ol className="mt-(--space-3) grid gap-(--space-3) md:grid-cols-2">
            {g.sessions.map((s) => {
              const sp = p?.sessions[s.n - 1];
              const a = art[s.id];
              const current = p?.current?.id === s.id;
              const mark = !sp
                ? null
                : sp.complete
                  ? "Done"
                  : current
                    ? sp.started
                      ? "You are here"
                      : "Start here"
                    : sp.started
                      ? "Begun"
                      : null;
              return (
                <li key={s.id}>
                  <Link
                    href={`/path/${s.id}`}
                    aria-current={current ? "step" : undefined}
                    className={cn(
                      CARD_LINK,
                      "group flex h-full items-center gap-(--space-4) py-(--space-4)",
                      current && "border-ink",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-full border type-ui-label tabular-nums",
                        sp?.complete
                          ? "border-ink bg-ink text-on-ink"
                          : current
                            ? "border-ink text-ink"
                            : "border-rule-strong text-ink-muted",
                      )}
                    >
                      {sp?.complete ? <Check className="size-4" /> : s.n}
                    </span>
                    <span className="min-w-0">
                      <span className="block type-ui-caption text-ink-muted">
                        Session {s.n} · about {s.minutes} minutes
                      </span>
                      <span className="mt-0.5 block font-reading text-xl leading-snug text-ink">
                        {s.title}
                      </span>
                      {a && a.ideas.length > 0 && (
                        <span className="mt-1 block type-ui-caption text-ink-muted">
                          {a.ideas.join(" · ")}
                        </span>
                      )}
                      {mark && (
                        <span className="mt-1 block type-ui-caption font-medium text-ink">
                          {mark}
                        </span>
                      )}
                    </span>
                    {a && (
                      <span className="ml-auto">
                        <Medallions images={a.images} />
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
