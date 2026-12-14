"use client";
import { useSyncExternalStore } from "react";
import { Segmented } from "@/components/myrtle/segmented";

const KEY = "myrtle-echo-reach";
const listeners = new Set<() => void>();

type Reach = "echoes" | "all";

function read(): Reach {
  try {
    return localStorage.getItem(KEY) === "all" ? "all" : "echoes";
  } catch {
    return "echoes";
  }
}

function apply(r: Reach) {
  try {
    localStorage.setItem(KEY, r);
  } catch {}
  document.documentElement.toggleAttribute("data-echo-loose", r === "all");
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  /* the saved choice, put on the page once it is here */
  document.documentElement.toggleAttribute("data-echo-loose", read() === "all");
  return () => {
    listeners.delete(l);
  };
}

/**
 * Which links the echoes page shows (Rob, 2026-12-13): by default only real
 * calls between books (quotes and allusions); "All links" adds those that
 * only share a topic or a word, bare, so the reader can judge them. The
 * choice sits on <html> as data-echo-loose and is kept for next time.
 */
export function EchoReach({ className }: { className?: string }) {
  const value = useSyncExternalStore(subscribe, read, () => "echoes" as Reach);
  return (
    <Segmented
      label="Which links to show"
      size="sm"
      value={value}
      onChange={apply}
      className={className}
      options={[
        {
          value: "echoes",
          label: "Echoes",
          title: "Quotes and allusions: one book calling on the other",
        },
        {
          value: "all",
          label: "All links",
          title: "Also links that only share a topic or a word",
        },
      ]}
    />
  );
}
