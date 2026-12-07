import Link from "next/link";
import { MyrtleMarkSmall } from "@/components/myrtle/brand";
import { cn } from "@/lib/cn";
import { CONTAINER } from "@/lib/ui";

const LINKS = [
  { href: "/glossary", label: "Glossary" },
  { href: "/deep-dives", label: "Deep dives" },
  { href: "/about/sources", label: "About our sources" },
  { href: "/about/how-we-built-this", label: "How we built this" },
  { href: "/credits", label: "Credits" },
  { href: "/report", label: "Report a problem" },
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
        {/* We launch with drafts showing (lib/drafts.ts): say so on every page. */}
        <p className="w-full max-w-prose">
          Myrtle is an experiment in making a Bible guide with AI. Its writing
          was drafted with AI models, and every claim names its sources, but no
          Bible scholar has reviewed it yet. If something is wrong or unclear,{" "}
          <Link
            href="/report"
            className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            please tell us
          </Link>
          .
        </p>
        <div className="flex items-center gap-3">
          <MyrtleMarkSmall size={24} />
          <span>
            Myrtle, a Tiny Forest Labs project. Code MIT; original writing{" "}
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
