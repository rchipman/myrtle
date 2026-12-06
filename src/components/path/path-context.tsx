"use client";
/**
 * The Path's shape, handed down once from the site layout, and the reader's
 * progress along it, derived from their records (lib/progress/path.ts). This
 * replaces the old hand-set `myrtle-path` value: nothing about the path is
 * stored, so reading and collecting cards anywhere on the site counts here.
 */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useProgress } from "@/lib/progress/hooks";
import { pathProgress, type PathInfo } from "@/lib/progress/path";

const PathContext = createContext<PathInfo | null>(null);

export function PathProvider({
  path,
  children,
}: {
  path: PathInfo | null;
  children: ReactNode;
}) {
  return <PathContext.Provider value={path}>{children}</PathContext.Provider>;
}

/** The path's sessions, or null when no path is published. */
export function usePath(): PathInfo | null {
  return useContext(PathContext);
}

/** The reader's progress along the path, or null before hydration (or with no path). */
export function usePathProgress() {
  const path = usePath();
  const progress = useProgress();
  return useMemo(
    () => (path && progress ? pathProgress(progress, path) : null),
    [path, progress],
  );
}
