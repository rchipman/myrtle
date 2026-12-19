"use client";

import { useLinkStatus } from "next/link";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  ArticleSkeleton,
  ChapterSkeleton,
  FlowSkeleton,
  IndexSkeleton,
  JourneySkeleton,
  MapSkeleton,
} from "./skeletons";

/**
 * The wait after a link is followed before its page has arrived
 * (seo-content-in-html, 2026-12-18). It used to be each route's loading.tsx,
 * but a loading.tsx wraps the page in a Suspense boundary, and React sends any
 * boundary over 12.8 KB after the shell, swapped in by script: every page's
 * first HTML held "Loading the books…" in <main>, with the real content in a
 * hidden block below. Crawlers that run no script read only the skeleton.
 * So the page renders straight into <main>, and the skeleton shows here,
 * on the client, only while a followed link is pending: the same skeleton
 * per page type, the same 150ms grace (the Skeleton's own fade-in).
 */

/** The path of the link being followed, while Next is still fetching it. */
let pending: string | null = null;
const listeners = new Set<() => void>();
function setPending(next: string | null) {
  if (next === pending) return;
  pending = next;
  for (const l of listeners) l();
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function pathOf(href: unknown): string | null {
  if (typeof href === "string") {
    if (!href.startsWith("/")) return null;
    return href.split(/[?#]/)[0] || null;
  }
  if (href && typeof href === "object" && "pathname" in href) {
    const p = (href as { pathname?: unknown }).pathname;
    return typeof p === "string" && p.startsWith("/") ? p : null;
  }
  return null;
}

/**
 * Rendered inside each Myrtle Link: reports the link's pending state, which
 * Next skips when the page was already prefetched.
 */
export function LinkPending({ href }: { href: unknown }) {
  const { pending: isPending } = useLinkStatus();
  const path = pathOf(href);
  useEffect(() => {
    if (!path || !isPending) return;
    setPending(path);
    // Cleared when the link stops pending, or when the page it was on is
    // replaced by the one it led to (the link unmounts in that same commit).
    return () => {
      if (pending === path) setPending(null);
    };
  }, [isPending, path]);
  return null;
}

const FLOW = (label: string) => (
  <div className="mt-16 min-h-dvh">
    <FlowSkeleton label={label} />
  </div>
);
const JOURNEY = (variant: "road" | "shelf" | "deck" | "marks" | "list") => (
  <div className="mt-8 min-h-dvh">
    <JourneySkeleton label="your journey" variant={variant} />
  </div>
);

/** Each page type's skeleton, most specific path first; null draws none. */
const ROUTES: [RegExp, () => ReactNode][] = [
  [
    /^\/atlas\/?$/,
    () => (
      <div className="fixed inset-0 z-50 bg-map-land">
        <MapSkeleton
          label="the atlas"
          className="h-full p-4 [&>div:last-child]:h-[calc(100%-3rem)] [&>div:last-child]:aspect-auto"
        />
      </div>
    ),
  ],
  [
    /^\/bible\/[^/]+\/[^/]+/,
    () => (
      <div className="mx-auto max-w-(--read-measure) pt-20">
        <ChapterSkeleton label="the chapter" />
      </div>
    ),
  ],
  [/^\/bible(\/|$)/, () => <IndexSkeleton label="the Bible" variant="grid" />],
  [/^\/journey\/review/, () => FLOW("your review")],
  [/^\/journey\/(awards|marks)/, () => JOURNEY("marks")],
  [/^\/journey\/books/, () => JOURNEY("shelf")],
  [/^\/journey\/cards/, () => JOURNEY("deck")],
  [/^\/journey\/(due|settings)/, () => JOURNEY("list")],
  [/^\/journey(\/|$)/, () => JOURNEY("road")],
  [/^\/path\/test/, () => FLOW("the test")],
  [/^\/path(\/|$)/, () => FLOW("the path")],
  [/^\/paths\/[^/]+\/test/, () => FLOW("the test")],
  [
    /^\/paths\/[^/]+/,
    () => (
      <div className="mx-auto max-w-3xl pt-16">
        <ArticleSkeleton label="the path" />
      </div>
    ),
  ],
  [/^\/paths\/?$/, () => <IndexSkeleton label="the paths" variant="grid" />],
  [/^\/read\/[^/]+\/open/, () => FLOW("the book")],
  [/^\/read\/[^/]+\/test/, () => FLOW("the test")],
  [/^\/read\/[^/]+/, () => <ArticleSkeleton label="the book" />],
  [/^\/read\/?$/, () => <IndexSkeleton label="the books" variant="grid" />],
  [/^\/deep-dives\/[^/]+/, () => <ArticleSkeleton label="the deep dive" />],
  [
    /^\/deep-dives\/?$/,
    () => <IndexSkeleton label="the deep dives" variant="grid" />,
  ],
  [/^\/eras\/[^/]+/, () => <ArticleSkeleton label="the era" />],
  [/^\/glossary\/[^/]+/, () => <ArticleSkeleton label="the entry" />],
  [
    /^\/glossary\/?$/,
    () => <IndexSkeleton label="the glossary" variant="list" />,
  ],
  [/^\/reference\/[^/]+/, () => <ArticleSkeleton label="the page" />],
  [
    /^\/(about|beyond|four-gospels|how-we-built-this)(\/|$)/,
    () => <ArticleSkeleton label="the page" />,
  ],
  [
    /^\/credits(\/|$)/,
    () => <IndexSkeleton label="the credits" variant="list" />,
  ],
  [
    /^\/generated-art(\/|$)/,
    () => <IndexSkeleton label="the art" variant="grid" />,
  ],
  [
    /^\/narrators(\/|$)/,
    () => <IndexSkeleton label="the narrators" variant="list" />,
  ],
  [
    /^\/scenes(\/|$)/,
    () => <IndexSkeleton label="the scenes" variant="grid" />,
  ],
  [
    /^\/sounds(\/|$)/,
    () => <IndexSkeleton label="the sounds" variant="list" />,
  ],
  [
    /^\/sources(\/|$)/,
    () => <IndexSkeleton label="the sources" variant="list" />,
  ],
];

export function skeletonFor(path: string): ReactNode {
  return ROUTES.find(([re]) => re.test(path))?.[1]() ?? null;
}

/**
 * Wraps <main>'s children in a group layout. While a followed link is pending
 * it draws that page's skeleton and hides the page being left (hidden, not
 * unmounted, so a cancelled click leaves it as it was).
 */
export function NavSkeleton({ children }: { children: ReactNode }) {
  const target = useSyncExternalStore(
    subscribe,
    () => pending,
    () => null,
  );
  const skeleton = target ? skeletonFor(target) : null;
  return (
    <>
      {skeleton}
      <div className={cn(skeleton ? "hidden" : "contents")}>{children}</div>
    </>
  );
}
