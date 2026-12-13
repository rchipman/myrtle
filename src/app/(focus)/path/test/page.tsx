import type { Metadata } from "next";
import { PathTestPage } from "@/components/path/path-test-page";
import { MAIN_PATH } from "@/lib/path-href";

export const metadata: Metadata = {
  title: "The Whole Story test",
  robots: { index: false },
};

/** Lets `notFound()` return a real 404 status (see /read/[book]). */
export const instant = false;

/** The Whole Story's path test (every other path's is /paths/<id>/test). */
export default function Page() {
  return <PathTestPage id={MAIN_PATH} />;
}
