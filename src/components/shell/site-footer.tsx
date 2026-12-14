import Link from "@/components/myrtle/link";
import { MyrtleMarkSmall } from "@/components/myrtle/brand";
import { cn } from "@/lib/cn";
import { CONTAINER } from "@/lib/ui";

const LINKS = [
  { href: "/glossary", label: "Glossary" },
  { href: "/sources", label: "Our sources" },
  { href: "/sounds", label: "Sounds and music" },
  { href: "/generated-art", label: "Generated art" },
  { href: "/about/how-we-built-this", label: "How we built this" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/report", label: "Report a problem" },
  { href: "/support", label: "Keep Myrtle free" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function SiteFooter() {
  return (
    <footer className="mt-(--space-7) border-t border-rule lg:mt-(--space-8)">
      <div
        className={cn(
          CONTAINER,
          "flex flex-wrap items-center justify-between gap-6 py-8 type-ui-caption text-ink-muted",
        )}
      >
        <div className="flex items-center gap-3">
          <MyrtleMarkSmall size={24} />
          <span>
            Myrtle, free for everyone. Code MIT; original writing{" "}
            <a
              className="underline underline-offset-2 hover:text-ink"
              href="https://creativecommons.org/licenses/by/4.0/"
              rel="license"
            >
              CC BY 4.0
            </a>
            . Scripture: Berean Standard Bible (public domain).
          </span>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="underline-offset-4 hover:text-ink hover:underline"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
