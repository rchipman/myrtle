"use client";

import type { MarkKind } from "@/lib/marks";
import { useId } from "react";
import { Amphora, MapPin, User, Waypoints } from "lucide-react";
import { Portrait } from "./portrait";
import { OriginalName, SayName, SpeakButton } from "./say-name";
import { CertaintyBadge } from "./certainty-badge";
import { SheetClose } from "./then-now-chip";
import type {
  Certainty,
  EntityKind,
  OriginalName as Original,
  Say,
} from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { KIND_LABEL } from "@/lib/entity-kind";
import { PANEL_FLOATING } from "@/lib/ui";

export type EntityView = {
  id: string;
  kind: EntityKind;
  name: string;
  summary: string;
  portrait?: string;
  accent?: string;
  dates?: string;
  certainty?: Certainty;
  say?: Say;
  original?: Original;
  /** Its deep dive's id, if it has one. */
  dive?: string;
  /** Two or three facts from its one sheet, for the hover card. */
  facts?: { label: string; text: string }[];
  /** Its glyph when marked in the text (lib/marks.ts); none for God. */
  mark?: MarkKind;
};

const KIND_ICON = {
  person: User,
  place: MapPin,
  object: Amphora,
  theme: Waypoints,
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
            data-standin="icon"
            data-standin-for={`${entity.kind}: ${entity.id}`}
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
        className={cn(
          PANEL_FLOATING,
          "pointer-events-none invisible absolute bottom-full group-has-[:popover-open]:hidden left-0 z-30 mb-2 w-72 translate-y-1 p-3 font-ui text-sm opacity-0 transition duration-150 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none",
        )}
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
        <Portrait
          id={entity.portrait ?? ""}
          alt={entity.portrait ? "" : entity.name}
          size={large ? 64 : 48}
          kind={entity.kind}
          variant="bust"
        />
        <span className="min-w-0">
          <span className="sr-only">{KIND_LABEL[entity.kind]}: </span>
          <span className="block font-reading text-lg leading-tight font-medium">
            {entity.name}
          </span>
          {entity.say && (
            <span className="block">
              {large ? (
                <SayName name={entity.name} say={entity.say} />
              ) : (
                <span className="font-ui text-xs text-ink-muted">
                  {entity.say.respell}
                </span>
              )}
            </span>
          )}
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
      {large && entity.original && (
        <OriginalName original={entity.original} className="mt-3" />
      )}
    </>
  );
}

/**
 * An entity as a row, in the style of the opened book's key players: a round
 * Myrtle medallion (the painting, or its kind's stand-in until there is
 * one), the name and
 * a two-line summary. Click opens the same sheet as a chip, with the whole
 * entry.
 */
export function EntityRow({ entity }: { entity: EntityView }) {
  const sheetId = `${useId().replace(/:/g, "")}-sheet`;
  return (
    <div className="relative">
      <button
        type="button"
        popoverTarget={sheetId}
        className="-mx-2 flex w-full items-start gap-(--space-3) rounded-sm p-2 pr-9 text-left hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <Portrait
          id={entity.portrait ?? ""}
          alt={entity.portrait ? "" : entity.name}
          size={48}
          kind={entity.kind}
        />
        <span className="min-w-0">
          <span className="block font-reading text-[1.1875rem] leading-snug text-ink">
            {entity.name}
            {entity.say && (
              <span className="ml-2 font-ui text-xs text-ink-muted">
                {entity.say.respell}
              </span>
            )}
          </span>
          <span className="mt-0.5 line-clamp-2 block font-reading text-[0.9375rem] leading-snug text-ink-muted">
            {entity.summary}
          </span>
        </span>
      </button>
      {/* beside the row, not in it: a button can't hold a button */}
      {entity.say && (
        <SpeakButton
          name={entity.name}
          say={entity.say}
          className="absolute top-2.5 right-0"
        />
      )}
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
    </div>
  );
}
