import { cn } from "@/lib/cn";

/**
 * A page's section title: the reading face, with a rule out to the edge
 * (book and era pages). Inside a card or panel use PANEL_HEADING instead;
 * RuledHeading stays for the three ceremonial places.
 */
export function SectionHeading({
  id,
  title,
  as: Tag = "h2",
  className,
}: {
  id?: string;
  title: React.ReactNode;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <div className={cn("flex items-end gap-(--space-4)", className)}>
      <Tag
        id={id}
        className="font-read text-read-2 leading-read-tight font-medium text-balance text-ink"
      >
        {title}
      </Tag>
      <span aria-hidden className="mb-2.5 h-px flex-1 bg-rule" />
    </div>
  );
}
