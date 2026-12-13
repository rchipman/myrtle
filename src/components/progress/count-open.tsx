"use client";

import { useEffect } from "react";
import type { OpenUse } from "@/lib/progress/model";
import { recordOpen } from "@/lib/progress/store";

/** Notes a page's opening for the usage awards (a glossary entry's own page). */
export function CountOpen({ kind, id }: { kind: OpenUse; id: string }) {
  useEffect(() => recordOpen(kind, id), [kind, id]);
  return null;
}
