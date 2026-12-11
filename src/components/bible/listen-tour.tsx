"use client";
/**
 * The tour of listening (lib/listen-tour.ts): five short cards on what a
 * reading aloud can do across the site, shown the first time a reader
 * presses play and again from the mini player. It sits in a corner and
 * leaves the reading playing.
 */
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { LISTEN_TOUR } from "@/lib/listen-tour";

const STEPS: { title: string; text: string }[] = [
  {
    title: "Listening",
    text: "Any chapter can be read aloud to you, with music and the sound of the scene underneath. Here is a quick look at what listening can do.",
  },
  {
    title: "Read along",
    text: "On a chapter’s page each word lights up as it is read, and the page keeps up with the voice. To start partway, tap a verse number. The sound button sets how loud the voice, the music and the scene are.",
  },
  {
    title: "Keep listening anywhere",
    text: "Leave the chapter and the reading goes on in a small player at the bottom of every page. When a chapter ends, the next one begins. Open the player to read the text as you listen.",
  },
  {
    title: "In this chapter",
    text: "In the open player, In this chapter shows the era, the places and the people the chapter names, and the deep dives about them. The ones in the verse being read are marked. Tap any of them to go there.",
  },
  {
    title: "On the Atlas",
    text: "Listen on the Atlas and the map follows the reading. It turns to the chapter’s era, goes to each place as it is named, and brings up notes and pictures as you go. You can turn this off under In this chapter.",
  },
];

export function ListenTour() {
  const [step, setStep] = useState<number | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    const open = () => setStep(0);
    window.addEventListener(LISTEN_TOUR, open);
    return () => window.removeEventListener(LISTEN_TOUR, open);
  }, []);
  useEffect(() => {
    if (step === null) return;
    card.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setStep(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [step]);

  if (step === null) return null;
  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <div
      ref={card}
      tabIndex={-1}
      role="dialog"
      aria-labelledby={`${id}-t`}
      aria-describedby={`${id}-d`}
      className="fixed inset-x-3 top-16 z-50 rounded-2xl border border-rule bg-surface-raised p-4 font-ui shadow-raised outline-none transition-[opacity,translate] duration-300 sm:inset-x-auto sm:top-auto sm:bottom-5 sm:left-5 sm:w-[23rem] starting:translate-y-2 starting:opacity-0"
    >
      <div className="flex items-start gap-2">
        <p className="flex-1 type-ui-caption text-ink-muted tabular-nums">
          How listening works · {step + 1} of {STEPS.length}
        </p>
        <button
          type="button"
          onClick={() => setStep(null)}
          aria-label="Close the tour"
          className="-mt-1 -mr-1 grid size-7 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <h2 id={`${id}-t`} className="mt-1 font-display text-xl text-ink">
        {s.title}
      </h2>
      <p id={`${id}-d`} className="mt-1.5 text-sm leading-relaxed text-ink">
        {s.text}
      </p>
      {last && (
        <p className="mt-2 text-xs text-ink-muted">
          See this again from the player, under In this chapter.
        </p>
      )}
      <div className="mt-4 flex items-center gap-2">
        <div aria-hidden className="flex flex-1 gap-1.5">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={cn(
                "size-1.5 rounded-full",
                i === step ? "bg-ink" : "bg-ink/20",
              )}
            />
          ))}
        </div>
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="rounded-full px-3 py-1.5 text-sm text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            Back
          </button>
        )}
        <button
          type="button"
          onClick={() => setStep(last ? null : step + 1)}
          className="rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-on-ink hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {last ? "Done" : "Next"}
        </button>
      </div>
    </div>
  );
}
