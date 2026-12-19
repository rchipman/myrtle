"use client";
import { useRouter } from "@/components/myrtle/nav-skeleton";
import { useEffect } from "react";
import { useCameFrom } from "./came-from";

/** In focus mode, Escape leaves: it goes where the top bar's X goes. With
 * `back`, that is the page this one was opened from, `href` failing that. */
export function EscapeTo({
  href: given,
  back,
}: {
  href: string;
  back?: boolean;
}) {
  const router = useRouter();
  const from = useCameFrom(given);
  const href = back ? from : given;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // An open popover or dialog takes Escape for itself, a lifted book's
      // modal div too (book-progress-button).
      if (
        document.querySelector(
          ':popover-open, dialog[open], [role="dialog"][aria-modal="true"]',
        )
      )
        return;
      router.push(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [href, router]);
  return null;
}
