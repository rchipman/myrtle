"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { X } from "lucide-react";
import { Flower } from "@/components/myrtle/brand";
import { FlipPassport } from "../passport/flip-passport";

const LEATHER = "#2f4a35";
const FOIL = "#d4b56a";

/**
 * Mock (Rob, 2026-12-12): a small, plain passport cover on the home card, the
 * flower, the path's name and one foil line for the stamps so far. Clicking it
 * opens the whole passport in a modal to flip through.
 */
export function MiniPassport({
  name,
  got,
  of,
  openAt,
}: {
  name: string;
  got: number;
  of: number;
  /** The spread the modal opens at: the reader's arc. */
  openAt: number;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open your ${name} passport: ${got} of ${of} stamps`}
        className="group shrink-0 rounded-[3px_7px_7px_3px] transition-transform hover:-translate-y-0.5 hover:-rotate-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <span
          className="relative flex h-[7.5rem] w-[5.25rem] flex-col items-center rounded-[3px_7px_7px_3px] px-2 pt-3 text-center shadow-raised"
          style={{
            color: FOIL,
            background: `radial-gradient(120% 90% at 30% 20%, #3b5b42 0%, ${LEATHER} 55%, #233a29 100%)`,
            boxShadow:
              "inset 0 0 0 1px rgba(0,0,0,.25), inset 0 0 14px rgba(0,0,0,.35), 0 3px 8px rgba(40,30,10,.25)",
          }}
        >
          <span
            aria-hidden
            className="absolute inset-[5px] rounded-[2px] border"
            style={{ borderColor: `${FOIL}55` }}
          />
          <svg viewBox="-24 -24 48 48" width={22} height={22} aria-hidden>
            <g
              style={
                {
                  "--gilt": "transparent",
                  "--flower-line": FOIL,
                  "--flower-heart": FOIL,
                } as CSSProperties
              }
            >
              <Flower detail={false} />
            </g>
          </svg>
          <span
            className="mt-1.5 text-[0.62rem] uppercase leading-tight tracking-[0.1em]"
            style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
          >
            {name}
          </span>
          <span className="mt-auto mb-3 block h-[3px] w-[3.25rem] overflow-hidden rounded-full bg-[#d4b56a33]">
            <span
              className="block h-full rounded-full"
              style={{ width: `${(got / of) * 100}%`, background: FOIL }}
            />
          </span>
        </span>
      </button>

      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === dialog.current) setOpen(false);
        }}
        aria-label={`Your ${name} passport`}
        className="m-auto max-h-[92vh] max-w-[min(92vw,44rem)] overflow-auto rounded-lg border border-rule bg-surface p-5 pt-12 shadow-raised backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-ink-muted hover:bg-surface-raised hover:text-ink"
        >
          <X aria-hidden className="size-5" />
        </button>
        {open && <FlipPassport bare openAt={openAt} />}
      </dialog>
    </>
  );
}
