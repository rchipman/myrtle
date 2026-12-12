"use client";
/**
 * What opens from the My Journey badge (Rob, 2026-12-06): where you stand,
 * the way back to what you were doing, and the page's settings (theme,
 * BSB or KJV, reading settings), in one place instead of separate buttons
 * on every top bar.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import {
  BookOpen,
  ChevronRight,
  Footprints,
  Headphones,
  Image as ImageIcon,
  ScrollText,
  Plus,
} from "lucide-react";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { levelStanding } from "@/lib/progress/levels";
import { usePortrait } from "@/lib/progress/use-portrait";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import { usePath, usePathProgress } from "@/components/path/path-context";
import { useLastChapter } from "@/lib/last-chapter";
import { listenTo } from "@/lib/mini-reader";
import { useProgress, type useJourney } from "@/lib/progress/hooks";
import { readerMode } from "@/lib/progress/rules";
import { setMode } from "@/lib/progress/store";
import { READER_MODES } from "@/lib/progress/model";
import { JOURNEY } from "@/lib/story";
import { NAME_MAX, setName, useReaderName } from "@/lib/prefs";
import { cn } from "@/lib/cn";

type Journey = ReturnType<typeof useJourney>;

const ROW =
  "flex min-h-11 items-center gap-3 rounded-lg px-2 text-left hover:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";

export function JourneyMenuPanel({
  journey: j,
  onNavigate,
  onReadingSettings,
  onArtSettings,
}: {
  journey: Journey;
  /** Closes the menu when a link inside is followed. */
  onNavigate: () => void;
  onReadingSettings: () => void;
  onArtSettings: () => void;
}) {
  const lv = j ? levelStanding(j.xp.total) : null;
  const portrait = usePortrait(lv?.level ?? 1);
  const s = lv && { traveler: lv.here.title, order: lv.level, portrait };
  const next = lv?.next;
  return (
    <div className="flex flex-col gap-1 p-2 font-ui text-sm text-ink">
      <Link
        href={JOURNEY.href}
        onClick={onNavigate}
        className={cn(ROW, "py-2")}
      >
        <span className="flex shrink-0 rounded-full">
          {s?.portrait ? (
            <Portrait id={s.portrait} size={48} variant="medallion" alt="" />
          ) : (
            <PortraitPlaceholder size={48} kind="place" variant="medallion" />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="type-ui-label">
            {s ? s.traveler : JOURNEY.label}
          </span>
          {s && j ? (
            <span className="text-xs text-ink-muted tabular-nums">
              Level {s.order} · {j.xp.total} XP
              {next ? ` · ${lv!.toNext} to level ${s.order + 1}` : ""}
            </span>
          ) : null}
          <span className="text-xs text-ink-muted underline decoration-rule-strong underline-offset-4">
            Open {JOURNEY.label}
          </span>
        </span>
      </Link>
      {s && j && j.canReview && j.pending.length > 0 ? (
        <Link
          href="/journey/review"
          onClick={onNavigate}
          className={cn(ROW, "border border-gilt/60 py-2")}
        >
          <span className="grid size-6 shrink-0 place-items-center">
            <ReviewPip size="md" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span>A review is ready</span>
            <span className="text-xs text-ink-muted">
              Questions you&apos;ve answered, asked again.
            </span>
          </span>
          <ChevronRight
            aria-hidden
            className="size-4 shrink-0 text-ink-muted"
          />
        </Link>
      ) : null}
      <PickUp onNavigate={onNavigate} />
      <div className="mt-1 border-t border-rule pt-2">
        <Setting label="Theme">
          <ThemeToggle />
        </Setting>
        <Setting label="Mode">
          <ModeToggle />
        </Setting>
        <NameSetting />
        <Drill
          label="Reading settings"
          icon={
            <span className="font-serif text-lg leading-none">
              A<span className="text-xs">a</span>
            </span>
          }
          onClick={onReadingSettings}
        />
        <Drill
          label="Art settings"
          icon={<ImageIcon className="size-4.5" strokeWidth={1.75} />}
          onClick={onArtSettings}
        />
      </div>
    </div>
  );
}

/** A row that opens a settings sheet: icon, label, chevron. */
function Drill({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className={cn(ROW, "w-full")}
    >
      <span
        aria-hidden
        className="grid w-6 shrink-0 place-items-center text-ink"
      >
        {icon}
      </span>
      <span className="flex-1">{label}</span>
      <ChevronRight aria-hidden className="size-4 text-ink-muted" />
    </button>
  );
}

function Setting({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 px-2">
      <span className="min-w-0">{label}</span>
      {children}
    </div>
  );
}

/**
 * The way back: the Path step you're on, the key idea or book you read last,
 * the Bible chapter you opened last. Each only when there is one and you're
 * not on it now.
 */
function PickUp({ onNavigate }: { onNavigate: () => void }) {
  const here = usePathname();
  const progress = useProgress();
  const path = usePath();
  const along = usePathProgress();
  const chapter = useLastChapter();

  const rows: Array<{
    kind: string;
    title: string;
    href: string;
    icon: ReactNode;
    /** A Bible chapter: it can be read aloud in the mini player from here. */
    listen?: { book: string; n: number };
  }> = [];
  const session =
    along?.started && along.current
      ? path?.sessions[along.current.n - 1]
      : undefined;
  if (session)
    rows.push({
      kind: path!.title,
      title: `Step ${along!.current!.n} · ${session.title}`,
      href: `/path/${session.id}`,
      icon: <Footprints aria-hidden className="size-4" />,
    });
  const last = progress?.lastViewed;
  if (last && !last.id.startsWith("path/"))
    rows.push({
      kind: last.kind === "idea" ? "Key idea" : "Reading",
      title: last.title,
      href: last.href,
      icon: <ScrollText aria-hidden className="size-4" />,
    });
  if (chapter) {
    const m = /^\/bible\/([^/#?]+)\/(\d+)/.exec(chapter.href);
    rows.push({
      kind: "Bible",
      title: chapter.title,
      href: chapter.href,
      icon: <BookOpen aria-hidden className="size-4" />,
      ...(m ? { listen: { book: m[1], n: Number(m[2]) } } : {}),
    });
  }
  const shown = rows.filter((r) => r.href !== here);
  if (!shown.length) return null;

  return (
    <nav
      aria-label="Pick up where you left off"
      className="mt-1 border-t border-rule pt-2"
    >
      <p className="px-2 pb-1 type-ui-caption text-ink-muted">
        Pick up where you left off
      </p>
      <ul>
        {shown.map((r) => (
          <li key={r.href} className="flex items-center gap-1">
            <Link
              href={r.href}
              onClick={onNavigate}
              className={cn(ROW, "min-w-0 flex-1")}
            >
              <span className="grid size-6 shrink-0 place-items-center text-ink-muted">
                {r.icon}
              </span>
              <span className="flex min-w-0 flex-1 flex-col py-1.5">
                <span className="text-xs text-ink-muted">{r.kind}</span>
                <span className="truncate">{r.title}</span>
              </span>
              <ChevronRight
                aria-hidden
                className="size-4 shrink-0 text-ink-muted"
              />
            </Link>
            {r.listen && (
              // Rob, 2026-12-08: "have the mini player be triggerable from
              // the journey badge"
              <button
                type="button"
                onClick={() => {
                  listenTo(r.listen!.book, r.listen!.n);
                  onNavigate();
                }}
                aria-label={`Listen to ${r.title}`}
                title="Listen in the mini player"
                className="grid size-9 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
              >
                <Headphones aria-hidden className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** BSB or KJV for every Bible text that has both (src/lib/translation.ts). */
/**
 * What Myrtle calls the reader (optional, kept on this device; prefs.ts).
 * Saved when the field loses focus or on Enter; empty clears it.
 */
function NameSetting() {
  const saved = useReaderName();
  const [draft, setDraft] = useState<string | null>(null);
  const id = useId();
  const save = () => {
    if (draft !== null) setName(draft);
    setDraft(null);
  };
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 px-2">
      <label htmlFor={id}>Your name</label>
      <input
        id={id}
        type="text"
        value={draft ?? saved ?? ""}
        placeholder="Optional"
        maxLength={NAME_MAX}
        autoComplete="given-name"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className="h-8 w-36 rounded-pill border border-rule bg-surface-raised px-3 text-base text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-focus sm:text-xs"
      />
    </div>
  );
}

/** Explorer (questions optional) or Scholar (questions pass a chapter). */

function ModeToggle() {
  const progress = useProgress();
  const mode = progress ? readerMode(progress) : "explorer";
  return (
    <div
      role="radiogroup"
      aria-label="Mode"
      className="inline-flex rounded-pill border border-rule bg-surface-raised p-0.5"
    >
      {READER_MODES.map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          title={
            m === "explorer"
              ? "Explorer: read and listen freely; questions are optional"
              : "Scholar: answer a chapter's questions to pass it"
          }
          onClick={() => setMode(m)}
          className={cn(
            "inline-flex h-8 items-center rounded-pill px-3 font-ui text-xs capitalize transition-colors",
            mode === m
              ? "bg-surface-sunken text-ink"
              : "text-ink-muted hover:text-ink",
          )}
        >
          {m}
        </button>
      ))}
    </div>
  );
}

/**
 * The "something to spend" mark from role-playing games, a gold circle with a
 * plus (Rob, 2026-12-07): on the My Journey badge's medallion and its menu
 * row whenever a review is ready.
 */
export function ReviewPip({
  size = "sm",
  className,
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid place-items-center rounded-full bg-gilt text-surface-raised shadow-[0_1px_3px_rgb(40_25_10_/_0.45)] ring-2 ring-surface-raised",
        { sm: "size-3.5", md: "size-5", lg: "size-6" }[size],
        className,
      )}
    >
      <Plus
        strokeWidth={3.5}
        className={{ sm: "size-2", md: "size-3", lg: "size-3.5" }[size]}
      />
    </span>
  );
}
