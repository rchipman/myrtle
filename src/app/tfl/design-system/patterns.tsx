import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseJobs } from "./patterns-doc";

/** Backticked names as code, the rest as plain text. */
function Inline({ text }: { text: string }) {
  return (
    <>
      {text
        .replace(/\*\*/g, "")
        .split("`")
        .map((part, i) =>
          i % 2 ? (
            <code key={i} className="font-mono text-ink">
              {part}
            </code>
          ) : (
            part
          ),
        )}
    </>
  );
}

/**
 * The Patterns section (patterns-catalogue, Rob 2026-12-16): each job a
 * builder meets, the component that does it and where it already shows,
 * read from docs/design-system/PATTERNS.md at render, so the page and the
 * doc are one list. Each job links to its live specimen on this page.
 */
export function Patterns() {
  const { groups } = parseJobs(
    readFileSync(join(process.cwd(), "docs/design-system/PATTERNS.md"), "utf8"),
  );
  return (
    <div className="grid grid-cols-1 gap-10">
      {groups.map((g) => (
        <div key={g.title}>
          <h3 className="mb-3 type-ui-heading">{g.title}</h3>
          <dl className="divide-y divide-rule border-y border-rule">
            {g.jobs.map((j) => (
              <div
                key={j.job}
                className="grid grid-cols-1 gap-x-6 gap-y-1 py-3 md:grid-cols-[14rem_minmax(0,1fr)]"
              >
                <dt className="type-ui-label text-ink">{j.job}</dt>
                <dd className="font-ui text-sm text-ink-muted">
                  <p className="max-w-3xl">
                    <Inline text={j.body} />
                  </p>
                  <p className="mt-1 text-xs">
                    Pages: <Inline text={j.pages} /> ·{" "}
                    <a
                      href={`#${j.specimen}`}
                      className="text-ink underline underline-offset-4 hover:no-underline"
                    >
                      See it live →
                    </a>
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
