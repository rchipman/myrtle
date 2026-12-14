import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A page beside a tall sketch (Rob, 2026-12-14: "instead of a top image do a
 * side column image, ideally the tip button is above the fold"). The page
 * keeps its own column on the left, so its first action stays high; the
 * sketch (848 by 1264, from public/art/covers/sketch) sits in a right column
 * on wide screens and stays in view as the page scrolls. Phones skip it.
 * Used by the quieter footer pages: Keep Myrtle free, How we built this,
 * Our sources, Roadmap, Report a problem.
 */
export function SideSketch({
  src,
  alt,
  children,
  className,
}: {
  src: string;
  alt: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_21rem]",
        className,
      )}
    >
      <div className="min-w-0">{children}</div>
      <Image
        src={src}
        alt={alt}
        width={848}
        height={1264}
        priority
        sizes="(min-width: 1280px) 21rem, 18rem"
        className="mt-6 hidden h-auto w-full rounded-md mix-blend-multiply lg:sticky lg:top-32 lg:block dark:opacity-80 dark:mix-blend-normal"
      />
    </div>
  );
}
