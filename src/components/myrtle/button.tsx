import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Pill, at least 44px tall, ui-label type, focus ring in `focus`. */
const BASE =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-pill border px-6 type-ui-label transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

const VARIANTS = {
  /** `ink` fill, `on-ink` text. One per view. */
  primary: "border-ink bg-ink text-on-ink hover:bg-ink/85",
  /** Transparent, `rule-strong` border, `ink` text. */
  secondary: "border-rule-strong text-ink hover:border-ink hover:bg-ink/5",
} as const;

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof VARIANTS }) {
  return <Link className={cn(BASE, VARIANTS[variant], className)} {...props} />;
}

/** The same pill as a <button>, for actions that don't navigate. */
export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type={type}
      className={cn(
        BASE,
        VARIANTS[variant],
        "cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
