"use client";
/**
 * One small pill at the bottom left of site pages, offering the way on:
 *
 *  1. "Return to Session N" after the reader followed a link out of a session
 *     (back to the exact step; see lib/path-return.ts);
 *  2. otherwise, "Continue" to what they were reading last: if that was a
 *     step of The Whole Story, its first unfinished step (they may have
 *     finished the one they last opened); else the page itself. Nothing is
 *     stored for this: the retired "guided or explore" setting used to pick
 *     between the two (Rob, 2026-12-08).
 *
 * Hidden on the Path's own pages and on a book's page when what was read last
 * is in that book (they carry their own way on), when there is
 * nothing to continue, and for the rest of the tab once closed.
 */
import { toDeck } from "@/lib/idea-href";
import Link from "@/components/myrtle/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { usePath, usePathProgress } from "./path-context";
import { useProgress } from "@/lib/progress/hooks";
import { lastViewedOnSite } from "@/lib/progress/store";
import { cn } from "@/lib/cn";
import {
  clearReturn,
  returnHref,
  returnLabel,
  useReturn,
} from "@/lib/path-return";

const HIDDEN_KEY = "myrtle-pill-hidden";
const HIDDEN_EVENT = "myrtle-pill-hidden-change";

/**
 * Whether the page has been scrolled. Until it is, the pill rests in its own
 * gutter at the page's end instead of floating at the foot of the screen, so
 * on arrival it covers nothing the reader might tap (WCAG 2.2, 2.5.8; Rob,
 * 2026-12-14). It floats again from the first scroll.
 */
function subscribeScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}
const getScrolled = () => window.scrollY > 0;

function subscribeHidden(onChange: () => void) {
  window.addEventListener(HIDDEN_EVENT, onChange);
  return () => window.removeEventListener(HIDDEN_EVENT, onChange);
}
function getHidden() {
  try {
    return sessionStorage.getItem(HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}
function hideForThisTab() {
  try {
    sessionStorage.setItem(HIDDEN_KEY, "1");
  } catch {
    // can't remember it: it hides until the next page instead
  }
  window.dispatchEvent(new Event(HIDDEN_EVENT));
}

const PILL =
  "flex w-fit max-w-[calc(100vw-2*var(--space-4))] items-center rounded-pill border border-rule-strong bg-surface-raised shadow-lift print:hidden";
const LINK =
  "flex min-h-11 min-w-0 items-center gap-2 rounded-pill py-2 pr-2 pl-4 type-ui-label text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const CLOSE =
  "mr-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function ContinuePill() {
  const pathname = usePathname();
  const back = useReturn();
  const progress = useProgress();
  const path = usePath();
  const along = usePathProgress();
  const hidden = useSyncExternalStore(subscribeHidden, getHidden, () => false);
  const scrolled = useSyncExternalStore(
    subscribeScroll,
    getScrolled,
    () => false,
  );
  const resting = scrolled ? undefined : true;

  if (back && pathname !== returnHref(back).split("#")[0])
    return (
      <nav
        aria-label={returnLabel(back)}
        className={PILL}
        data-resting={resting}
      >
        <Link href={returnHref(back)} className={LINK}>
          <ArrowLeft aria-hidden className="size-4 shrink-0" />
          <span className="truncate">
            {"page" in back
              ? `Return to ${back.title}`
              : `Return to Step ${back.n}`}
          </span>
        </Link>
        <button
          type="button"
          onClick={clearReturn}
          className={CLOSE}
          aria-label="Close"
        >
          <X aria-hidden className="size-4" />
        </button>
      </nav>
    );

  if (hidden || !progress || pathname.startsWith("/path")) return null;

  let label: string | null = null;
  let href: string | null = null;
  const last = lastViewedOnSite(progress);
  const onStory =
    last?.href.startsWith("/path/") &&
    path?.sessions.some((s) => last.href === `/path/${s.id}`);
  const current = along?.current;
  const session = current && path?.sessions[current.n - 1];
  if (onStory && session) {
    label = `Continue: Step ${current.n} · ${session.title}`;
    href = `/path/${session.id}`;
  } else if (
    last &&
    // an idea on one page is the idea they last opened, so no pill there either
    last.href !== toDeck(pathname) &&
    // a book's page offers its own way on into that book (its cover's
    // Continue), so the pill doesn't name a second place in the same book
    !(pathname.startsWith("/read/") && last.href.startsWith(`${pathname}/`))
  ) {
    label = `Continue: ${last.title}`;
    href = last.href;
  }
  if (!label || !href) return null;

  return (
    <nav aria-label="Continue" className={PILL} data-resting={resting}>
      {/* The close sits on the left here, away from the arrow (Rob). */}
      <button
        type="button"
        onClick={hideForThisTab}
        className={cn(CLOSE, "mr-0 ml-1")}
        aria-label="Hide for now"
      >
        <X aria-hidden className="size-4" />
      </button>
      <Link href={href} prefetch="auto" className={cn(LINK, "pr-4 pl-2")}>
        <span className="truncate">{label}</span>
        <ArrowRight aria-hidden className="size-4 shrink-0" />
      </Link>
    </nav>
  );
}
