import type { ReactNode } from "react";
import { FeedbackBox } from "@/app/tfl/feedback-box";

/**
 * Every /tfl page carries the note box for Rob's async feedback. A plain
 * layout, not layout.dev.tsx, so the build's route types agree with dev's;
 * no /tfl page reaches production, and the box shows only under next dev.
 */
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      {process.env.NODE_ENV === "development" && <FeedbackBox />}
    </>
  );
}
