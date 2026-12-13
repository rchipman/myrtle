"use client";

import Link from "next/link";
import type { PathInfo } from "@/lib/progress/path";
import { pathTestHref } from "@/lib/path-href";
import { useProgress } from "@/lib/progress/hooks";
import { pathTestStanding } from "@/lib/progress/path-test";
import { buttonClass } from "@/components/myrtle/button";

const TIER = { bronze: "Bronze", silver: "Silver", gold: "Gold" } as const;

/**
 * On a path's board, once a Scholar has every step stamped: the way to the
 * path test, or the seal it gave and a way to sit it again.
 */
export function PathTestLink({ path }: { path: PathInfo }) {
  const state = useProgress();
  if (!state) return null;
  const t = pathTestStanding(state, path);
  if (!t.open) return null;
  return (
    <Link
      href={pathTestHref(path.id)}
      className={
        t.tier
          ? "shrink-0 type-ui-caption text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink"
          : `shrink-0 ${buttonClass("primary", "sm")}`
      }
    >
      {t.tier ? `${TIER[t.tier]} seal · Test again` : "Take the path test"}
    </Link>
  );
}
