"use client";

import NextLink from "next/link";
import { useState, type ComponentProps } from "react";
import { LinkPending } from "./nav-skeleton";

/**
 * Myrtle's link: next/link that prefetches on intent, not on sight
 * (Rob, 2026-12-13, MVP row 19). A plain next/link prefetches as soon as
 * it scrolls into view, so a page of 66 books or 50 chapters fired dozens
 * of requests nobody used: about 81,000 requests for 291 page views on
 * Dec 12. This one waits for a hover, a touch or keyboard focus, then
 * hands back to Next's own prefetch, so the tap still lands on a warm
 * page.
 *
 * Pass `prefetch` to keep Next's behaviour for a link that is the obvious
 * next step (next chapter, next path session, the header nav).
 */
export default function Link({
  prefetch,
  children,
  onMouseEnter,
  onTouchStart,
  onFocus,
  ...rest
}: ComponentProps<typeof NextLink>) {
  const [intent, setIntent] = useState(false);
  if (prefetch !== undefined) {
    return (
      <NextLink
        {...rest}
        prefetch={prefetch}
        onMouseEnter={onMouseEnter}
        onTouchStart={onTouchStart}
        onFocus={onFocus}
      >
        {children}
        <LinkPending href={rest.href} />
      </NextLink>
    );
  }
  return (
    <NextLink
      {...rest}
      prefetch={intent ? "auto" : false}
      onMouseEnter={(e) => {
        setIntent(true);
        onMouseEnter?.(e);
      }}
      onTouchStart={(e) => {
        setIntent(true);
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        setIntent(true);
        onFocus?.(e);
      }}
    >
      {children}
      <LinkPending href={rest.href} />
    </NextLink>
  );
}
