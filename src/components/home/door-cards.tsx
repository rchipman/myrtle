import Link from "next/link";
import { NAV } from "@/lib/story";
import { CARD_LINK } from "@/lib/ui";
import { cn } from "@/lib/cn";
import {
  DOOR_SCENES,
  ScenePreview,
  doorPlain,
  sceneNote,
} from "./door-previews";

/** The four doors, each with a preview of what is behind it. */
export function DoorCards() {
  return (
    <ul className="grid gap-(--space-5) sm:grid-cols-2 lg:grid-cols-4">
      {NAV.map((n) => {
        const scene = DOOR_SCENES[n.href];
        const note = scene && sceneNote(scene);
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              className={cn(CARD_LINK, "group flex h-full flex-col")}
            >
              {scene && <ScenePreview scene={scene} href={n.href} />}
              {note && (
                <span
                  data-ai-art-main={doorPlain(n.href) ? "" : undefined}
                  className="mt-(--space-1) type-ui-caption text-ink-muted"
                >
                  {note}
                </span>
              )}
              <span className="mt-(--space-4) type-headline-s">{n.label}</span>
              <span className="mt-(--space-1) type-ui-caption text-ink-muted">
                {n.blurb}
              </span>
              <span className="mt-auto pt-(--space-4) type-ui-label">
                Open{" "}
                <span
                  aria-hidden
                  className="inline-block transition-transform motion-safe:group-hover:translate-x-1"
                >
                  →
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
