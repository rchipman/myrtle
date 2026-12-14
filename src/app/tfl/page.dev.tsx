import { notFound, redirect } from "next/navigation";

/**
 * /tfl's overview, status, checks and requests moved to the studio hub
 * (~/Projects/tfl/studio/hub, always up at studio.localhost:4400), which
 * keeps the work pipeline out of this open-source repo (Rob, 2026-12-14).
 * The design system, mocks and ideas stay here: they render Myrtle's own
 * components.
 */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  redirect("http://studio.localhost:4400/p/myrtle");
}
