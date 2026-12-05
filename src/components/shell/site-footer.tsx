import Link from "next/link";
import { MyrtleMarkSmall } from "@/components/myrtle/brand";

const LINKS = [
  { href: "/about/sources", label: "About our sources" },
  { href: "/credits", label: "Credits" },
  { href: "/report", label: "Report a problem" },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rule">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-8 font-sans text-sm text-fg-muted sm:px-8">
        <div className="flex items-center gap-3">
          <MyrtleMarkSmall size={24} />
          <span>
            Myrtle, a Tiny Forest Labs project. Code MIT; original writing{" "}
            <a
              className="underline underline-offset-2 hover:text-fg"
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
                className="underline-offset-4 hover:text-fg hover:underline"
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
