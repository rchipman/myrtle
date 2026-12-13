import Link from "@/components/myrtle/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Pill, focus ring in `focus`. Size sets height, padding and type. */
const BASE =
  "inline-flex items-center justify-center gap-1.5 rounded-pill border text-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

const VARIANTS = {
  /** `ink` fill, `on-ink` text. One per view: the lone or leading action. */
  primary: "border-ink bg-ink text-on-ink hover:bg-ink/85",
  /** Transparent, `rule-strong` border. Only beside a primary. */
  secondary: "border-rule-strong text-ink hover:border-ink hover:bg-ink/5",
  /** No border, muted text: previous, contents, skip. */
  quiet: "border-transparent text-ink-muted hover:bg-ink/5 hover:text-ink",
} as const;

const SIZES = {
  /** 32px, inside readers, panels and small bars. */
  sm: "min-h-8 px-3 type-ui-label-s",
  /** 44px, the default. */
  md: "min-h-11 px-6 type-ui-label",
  /** 56px, the one start on a page (Begin a path, Start this idea). */
  lg: "min-h-14 px-8 font-ui text-lg",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

/**
 * The button recipe as a class string, for an element that is not a
 * <button> or <Link> (a span inside a card link, a summary). Quiet md is
 * px-3, since it has no border to pad.
 */
export function buttonClass(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
) {
  return cn(
    BASE,
    VARIANTS[variant],
    SIZES[size],
    variant === "quiet" && size === "md" && "px-3",
  );
}

type Look = { variant?: ButtonVariant; size?: ButtonSize };

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & Look) {
  return (
    <Link className={cn(buttonClass(variant, size), className)} {...props} />
  );
}

/** The same pill as a <button>, for actions that don't navigate. */
export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & Look) {
  return (
    <button
      type={type}
      className={cn(
        buttonClass(variant, size),
        "cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
