"use client";

import { useId } from "react";
import { Amphora, MapPin, User, Waypoints } from "lucide-react";
import { Portrait } from "./portrait";
import { CertaintyBadge } from "./certainty-badge";
import { SheetClose } from "./then-now-chip";
import type { Certainty, EntityKind } from "@/lib/content/schema";
import { cn } from "@/lib/cn";

export type EntityView = {
  id: string;
  kind: EntityKind;
  name: string;
  summary: string;
  portrait?: string;
  accent?: string;
  dates?: string;
  certainty?: Certainty;
};

const KIND_ICON = {
  person: User,
  place: MapPin,
  object: Amphora,
  theme: Waypoints,
};
const KIND_LABEL = {
  person: "Person",
  place: "Place",
  object: "Object",
  theme: "Theme",
};

/**
 * Person / place / object / theme chip — the same look and behavior everywhere.
 * Hover or focus shows a preview. Click opens the entity: through `onOpen`
 * when given (the side panel, from M3), else a sheet that slides up from the
 * bottom with the same preview, so a tap on a phone shows it too.
 * Color appears only in the subject's own portrait and accent ring.
 */
export function EntityChip({
  entity,
  onOpen,
  size = "md",
}: {
  entity: EntityView;
  onOpen?: (e: EntityView) => void;
  size?: "sm" | "md";
}) {
  const tipId = useId();
  const sheetId = `${useId().replace(/:/g, "")}-sheet`;
  const Icon = KIND_ICON[entity.kind];
  const avatar = size === "sm" ? 20 : 26;
  return (
    <span className="group relative inline-flex align-middle">
      <button
        type="button"
        aria-describedby={tipId}
        onClick={onOpen ? () => onOpen(entity) : undefined}
        popoverTarget={onOpen ? undefined : sheetId}
        className={cn(
          "inline-flex items-center rounded-full border border-rule bg-surface-raised font-ui text-ink transition-colors hover:border-ink-muted hover:bg-surface-raised",
          size === "sm"
            ? "gap-1.5 py-0.5 pr-2.5 pl-0.5 text-[0.8125rem]"
            : "gap-2 py-0.5 pr-3 pl-0.5 text-sm",
        )}
      >
        {entity.portrait ? (
          <Portrait
            id={entity.portrait}
            size={avatar}
            variant="bust"
            ring={false}
            accentRing
          />
        ) : (
          <span
            aria-hidden
            className="inline-flex items-center justify-center rounded-full bg-surface-sunken text-ink-muted"
            style={{ width: avatar, height: avatar }}
          >
            <Icon className="size-3.5" />
          </span>
        )}
        <span className="font-medium">{entity.name}</span>
      </button>
      <span
        id={tipId}
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full group-has-[:popover-open]:hidden left-0 z-30 mb-2 w-72 translate-y-1 rounded-lg border border-rule bg-surface-raised p-3 font-ui text-sm opacity-0 shadow-raised transition duration-150 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none"
      >
        <Preview entity={entity} />
      </span>
      {!onOpen && (
        <span
          id={sheetId}
          popover="auto"
          role="dialog"
          aria-label={entity.name}
          className="context-sheet border-rule bg-surface-raised font-ui text-ink"
        >
          <span className="flex items-start">
            <span className="min-w-0 flex-1">
              <Preview entity={entity} large />
            </span>
            <SheetClose popId={sheetId} />
          </span>
        </span>
      )}
    </span>
  );
}

function Preview({ entity, large }: { entity: EntityView; large?: boolean }) {
  return (
    <>
      <span className="flex items-center gap-3">
        {entity.portrait && (
          <Portrait
            id={entity.portrait}
            size={large ? 64 : 48}
            variant="bust"
          />
        )}
        <span className="min-w-0">
          <span className="block text-[0.6875rem] tracking-[0.12em] text-ink-muted uppercase">
            {KIND_LABEL[entity.kind]}
          </span>
          <span className="block font-reading text-lg leading-tight font-medium">
            {entity.name}
          </span>
        </span>
      </span>
      {(entity.dates || entity.certainty) && (
        <span className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          {entity.dates && <span>{entity.dates}</span>}
          {entity.certainty && (
            <CertaintyBadge level={entity.certainty} compact />
          )}
        </span>
      )}
      <span
        className={cn(
          "mt-1.5 block leading-snug text-ink-muted",
          large && "mt-3 font-reading text-lg leading-relaxed text-ink",
        )}
      >
        {entity.summary}
      </span>
    </>
  );
}
