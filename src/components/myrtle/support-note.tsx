"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { localDay } from "@/lib/progress/dates";
import type { ProgressState } from "@/lib/progress/model";
import {
  NOT_NOW_DAYS,
  TIPPED_DAYS,
  hideSupport,
  markSupportShown,
  readSupport,
  supportDue,
  supportQuietNow,
  type SupportFrom,
} from "@/lib/support-note";

/** The reader's first day of use: the earliest day on anything they have done. */
export function firstUseDay(p: ProgressState): string | null {
  const days = [p.reads, p.answers, p.chapters, p.takes]
    .flatMap((list) => list.map((r) => r.day))
    .sort();
  return days[0] ?? null;
}

/**
 * The one quiet line that asks for a tip (support-mention, Rob 2026-12-15),
 * set under the caption of a finished book's stamp or a walked path. Never a
 * popup; support-note.ts holds when it may show. It counts nothing itself:
 * the link carries `from` to /support, whose Ko-fi click names it.
 */
export function SupportNote({
  from,
  progress,
}: {
  from: SupportFrom;
  progress: ProgressState;
}) {
  const path = usePathname();
  const [show, setShow] = useState(
    () =>
      supportDue(readSupport(), firstUseDay(progress), localDay(Date.now())) &&
      !supportQuietNow(path, document),
  );
  useEffect(() => {
    if (show) markSupportShown();
    // once, when it first shows
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!show) return null;
  const hide = (days: number) => {
    hideSupport(days);
    setShow(false);
  };
  return (
    <SupportLine
      from={from}
      onNotNow={() => hide(NOT_NOW_DAYS)}
      onTipped={() => hide(TIPPED_DAYS)}
    />
  );
}

/** The line itself, on ink under a celebration's caption. */
export function SupportLine({
  from,
  onNotNow,
  onTipped,
}: {
  from: SupportFrom;
  onNotNow?: () => void;
  onTipped?: () => void;
}) {
  const quiet =
    "ui-label inline-block min-h-11 py-3 underline underline-offset-4 hover:no-underline focus-visible:outline-2";
  return (
    <p className="mt-6 font-reading text-sm text-on-ink/75">
      Enjoying Myrtle? It is free, and readers’ tips keep it that way.{" "}
      <Link href={`/support?from=${from}`} className={quiet}>
        Keep Myrtle free
      </Link>
      <span aria-hidden> · </span>
      <button type="button" onClick={onNotNow} className={quiet}>
        Not now
      </button>
      <span aria-hidden> · </span>
      <button type="button" onClick={onTipped} className={quiet}>
        I have tipped
      </button>
    </p>
  );
}
