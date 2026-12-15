import Link from "@/components/myrtle/link";
import { REVIEW_PRESETS, reviewStateHref } from "@/lib/dev/review-presets";

/** Every review preset, each a link that opens its page in that state. */
export function PresetList() {
  return (
    <ul className="space-y-(--space-2) font-ui">
      {REVIEW_PRESETS.map((p) => (
        <li key={p.name}>
          <Link
            href={reviewStateHref([p.name], p.path)}
            className="font-medium hover:underline"
          >
            {p.name}
          </Link>{" "}
          <span className="text-ink-muted">
            {p.shows}
            {p.path && (
              <>
                {" "}
                (opens <code>{p.path}</code>)
              </>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
