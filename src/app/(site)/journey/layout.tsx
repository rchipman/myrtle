import type { Metadata } from "next";
import type { ReactNode } from "react";

/** My Journey is one reader's own progress: nothing here for search. */
export const metadata: Metadata = { robots: { index: false } };

export default function JourneyLayout({ children }: { children: ReactNode }) {
  return children;
}
