"use client";
/**
 * A painted scene's paintings on /scenes, each one a button that opens it
 * whole (Rob, 2026-12-08: "be cool for a user to be able to click to preview
 * them on that page"). The page crops each painting to its strip along the
 * foot; the preview shows all of it on the page's paper, in a native modal
 * <dialog>. A scene painted three times steps between them with the arrows
 * or the arrow keys. Escape, the close button or a click on the paper
 * closes it.
 */
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/cn";

export function ScenePreview({
  name,
  bands,
}: {
  name: string;
  /** The paintings, as public/art/atlas/band-{band}.webp. */
  bands: string[];
}) {
  const box = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  const many = bands.length > 1;
  const src = (b: string) => `/art/atlas/band-${b}.webp`;
  const step = (by: number) =>
    setAt((i) => (i + by + bands.length) % bands.length);
  const label = (i: number) =>
    many ? `${name}, painting ${i + 1} of ${bands.length}` : name;

  return (
    <>
      <div className={many ? "grid grid-cols-3 gap-1" : undefined}>
        {bands.map((b, i) => (
          <button
            key={b}
            type="button"
            onClick={() => {
              setAt(i);
              box.current?.showModal();
            }}
            aria-label={`See ${label(i)} whole`}
            className="block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src(b)}
              alt=""
              loading="lazy"
              width={1584}
              height={672}
              // the painted strip along the foot, not the bare paper above it
              className={cn(
                "w-full object-cover object-bottom mix-blend-multiply transition-opacity hover:opacity-85",
                many ? "aspect-[3/2]" : "aspect-[3/1]",
              )}
            />
          </button>
        ))}
      </div>
      <dialog
        ref={box}
        aria-label={label(at)}
        onClick={(e) => {
          if (!(e.target as Element).closest("button")) box.current?.close();
        }}
        onKeyDown={(e) => {
          if (!many) return;
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none flex-col bg-page p-0 text-ink open:flex backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <div className="relative flex min-h-0 flex-1 cursor-zoom-out items-center justify-center p-4 sm:p-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src(bands[at])}
            alt={label(at)}
            width={1584}
            height={672}
            className="max-h-full w-auto max-w-full object-contain mix-blend-multiply"
          />
        </div>
        <div className="flex shrink-0 items-center justify-center gap-4 px-6 pb-6 font-ui text-sm text-ink-muted">
          {many && (
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous painting"
              className="grid size-9 place-items-center rounded-full hover:bg-surface-sunken"
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
          )}
          <p className="font-reading text-lg text-ink">
            {name}
            {many && (
              <span className="ml-2 font-ui text-sm text-ink-muted">
                {at + 1} of {bands.length}
              </span>
            )}
          </p>
          {many && (
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next painting"
              className="grid size-9 place-items-center rounded-full hover:bg-surface-sunken"
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => box.current?.close()}
          aria-label="Close"
          className="absolute top-3 right-3 grid size-9 place-items-center rounded-full hover:bg-surface-sunken"
        >
          <X aria-hidden className="size-5" />
        </button>
      </dialog>
    </>
  );
}
