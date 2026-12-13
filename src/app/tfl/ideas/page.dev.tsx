import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { TrialDirectory } from "../directory";

export const metadata: Metadata = { title: "Ideas", robots: { index: false } };

/** Reads the clock and git on every visit: never prerendered. */
export const instant = false;

export default async function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  await io();
  return <TrialDirectory kind="ideas" />;
}
