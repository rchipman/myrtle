import { qrPath } from "@/lib/qr";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/cn";

/**
 * The QR code at a printed page's foot, which opens that page on a phone
 * (group-handout-qr, idea-one-page-print): black on white, 0.9 inch, on paper
 * only, so its holder is `hidden print:flex`. The gap beside it is the clear
 * space a code needs.
 */
export function PageCode({
  href,
  className,
}: {
  /** The page's own path on the site. */
  href: string;
  className?: string;
}) {
  const { size, path } = qrPath(`${SITE_URL}${href}`);
  return (
    <svg
      data-qr
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR code that opens this page"
      className={cn("size-[0.9in] shrink-0", className)}
    >
      <rect width={size} height={size} fill="white" />
      <path d={path} fill="black" />
    </svg>
  );
}
