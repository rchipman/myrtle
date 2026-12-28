"use client";

import { useLinkStatus } from "next/link";
import { usePathname, useRouter as useNextRouter } from "next/navigation";
import {
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { JourneyDataProvider } from "@/components/shell/journey-badge";
import { cn } from "@/lib/cn";
import { inertOutside } from "@/lib/inert-outside";
import {
  ArticleSkeleton,
  BoardSkeleton,
  ChapterSkeleton,
  FlowSkeleton,
  IdeaSkeleton,
  IndexSkeleton,
  JourneySkeleton,
  MapSkeleton,
  StopSkeleton,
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

/**
 * The page being fetched and the page the reader was on when it was asked
 * for. The skeleton shows only while the reader is still on `from`: the
 * render that commits the new page has a new pathname, so the page arrives
 * visible in that same commit, measurable for Next's scroll to a #hash
 * (Codex, fe3873c7), and a stale entry (a router.push nobody clears) draws
 * nothing once the reader has moved.
 */
type Pending = { path: string; from: string };
let pending: Pending | null = null;
const listeners = new Set<() => void>();
function setPending(next: Pending | null) {
  if (next?.path === pending?.path && next?.from === pending?.from) return;
  pending = next;
  for (const l of listeners) l();
}
function startPending(path: string) {
  const from = window.location.pathname;
  if (path !== from) setPending({ path, from });
}
/** The reader turned back from a page still loading (a skeleton's way
 * out): the page they are on shows again at once, with no pathname change
 * or link left to clear the wait (Codex, 52f0d9c1). */
export function cancelPending() {
  setPending(null);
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
    startPending(path);
    // Cleared when the link stops pending, or when the page it was on is
    // replaced by the one it led to (the link unmounts in that same commit).
    return () => {
      if (pending?.path === path) setPending(null);
    };
  }, [isPending, path]);
  return null;
}

/**
 * next/navigation's useRouter, with push and replace drawing the same
 * skeleton a followed link does: the shelf, the deck's Go on and the map's
 * pins navigate by script, past Link (Codex, fe3873c7). Use it in place of
 * Next's wherever a page navigates by script.
 */
export function useRouter() {
  const router = useNextRouter();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => {
        const path = pathOf(href);
        if (path) startPending(path);
        router.push(href, options);
      },
      replace: (
        href: string,
        options?: Parameters<typeof router.replace>[1],
      ) => {
        const path = pathOf(href);
        if (path) startPending(path);
        router.replace(href, options);
      },
    }),
    [router],
  );
}

/** A full-screen page (app/(focus)): its skeleton covers the site's header
 * too, as the page will, coming in with the skeleton's own 150ms grace. The
 * page being left stays drawn under it (NavSkeleton), so a fast load never
 * flashes an empty screen (Codex, a03722d3, 52f0d9c1). */
function FullScreen({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 animate-[sk-in_0s_150ms_forwards] overflow-hidden bg-page px-6 opacity-0 md:px-12">
      {/* the journey badge in its bar, as the focus layout gives it */}
      <JourneyDataProvider>{children}</JourneyDataProvider>
    </div>
  );
}
const FULL = (node: ReactNode) => <FullScreen>{node}</FullScreen>;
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
const ROUTES: [
  RegExp,
  (m: RegExpExecArray, from: string | undefined) => ReactNode,
][] = [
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
  [/^\/path\/[^/]+/, (_, from) => FULL(<StopSkeleton from={from} />)],
  [/^\/path\/?$/, () => FULL(<BoardSkeleton />)],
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
  [
    /^\/read\/([^/]+)\/open\/[^/]+/,
    (m, from) => FULL(<IdeaSkeleton book={m[1]} from={from} />),
  ],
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
  [/^\/eras\/?$/, () => <IndexSkeleton label="the timeline" variant="list" />],
  [
    /^\/glossary\/[b-z]\/?$/,
    () => <IndexSkeleton label="the glossary" variant="list" />,
  ],
  [/^\/glossary\/[^/]+/, () => <ArticleSkeleton label="the entry" />],
  [
    /^\/glossary\/?$/,
    () => <IndexSkeleton label="the glossary" variant="list" />,
  ],
  [/^\/reference\/[^/]+/, () => <ArticleSkeleton label="the page" />],
  [
    /^\/reference\/?$/,
    () => <IndexSkeleton label="Then & Now" variant="list" />,
  ],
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

/** The skeleton for a page being fetched; `from`, the page being left, is
 * where a skeleton's way out turns back to. */
export function skeletonFor(path: string, from?: string): ReactNode {
  for (const [re, draw] of ROUTES) {
    const m = re.exec(path);
    if (m) return draw(m, from);
  }
  return null;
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
  const pathname = usePathname();
  const waiting = target && target.from === pathname ? target.path : null;
  // A wait that began on a page the reader has left is over.
  useEffect(() => {
    if (pending && pending.from !== pathname) setPending(null);
  }, [pathname]);
  const skeleton = waiting ? skeletonFor(waiting, target?.from) : null;
  // a full-screen skeleton covers the page it leaves, so that page stays
  // drawn until the skeleton has faded in over it, but out of reach: no
  // tabbing into it, nothing read out from under it (Codex, abb70928)
  const covered = isValidElement(skeleton) && skeleton.type === FullScreen;
  // and so is the rest of the layout it covers: the site header, the footer,
  // the Continue and sound pills (Codex, 80ef668a)
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (covered && layer.current) return inertOutside(layer.current);
  }, [covered]);
  return (
    <>
      {covered ? (
        <div ref={layer} className="contents">
          {skeleton}
        </div>
      ) : (
        skeleton
      )}
      <div
        className={cn(skeleton && !covered ? "hidden" : "contents")}
        inert={covered || undefined}
      >
        {children}
      </div>
    </>
  );
}
