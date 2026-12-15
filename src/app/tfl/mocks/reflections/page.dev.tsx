import { notFound } from "next/navigation";
import { bookReflectionSets } from "@/lib/content/reflection-sets";
import { ReflectionStates } from "./reflection-states";

/**
 * Mock (2026-12-13): the guided reflection at the end of an arc, Ruth 2, in
 * each state: fresh, answered today, answered on an earlier read, and the
 * blank page. Dev only.
 */
export default function ReflectionsMock() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const sets = bookReflectionSets("ruth", "Ruth");
  const arc = sets.arcs.find((a) => a.from === 2);
  if (!arc) notFound();
  return <ReflectionStates set={arc.set} />;
}
