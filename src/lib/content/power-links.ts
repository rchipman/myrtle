/**
 * The powers a sheet's map can name, each opening its glossary sheet, else
 * its card on the Atlas (Rob, 2026-12-08: "put the power for the era so the
 * user can link to it"). Server only.
 */
import { atlasPowers } from "@/lib/atlas";
import { glossaryKey } from "@/lib/glossary";
import { isVisible } from "@/lib/content/load";
import { getContent } from "@/lib/content/site-content";

export function atlasPowerLinks(): Record<
  string,
  { href: string; when: string }
> {
  const visible = getContent().entities.filter(isVisible);
  return Object.fromEntries(
    Object.values(atlasPowers()).map((p) => {
      const name = p.name.toLowerCase();
      const own = visible.find((x) =>
        [x.name, ...x.aliases].some((n) => n.toLowerCase() === name),
      );
      return [
        p.name,
        {
          href: own
            ? `/glossary/${glossaryKey(own.kind, own.id)}`
            : `/atlas?power=${encodeURIComponent(p.name)}`,
          when: p.when,
        },
      ];
    }),
  );
}
