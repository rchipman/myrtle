"use client";

import { useEffect, useRef, useState } from "react";
import { mediaUrl } from "@/lib/media";

export type Sample = {
  id: string;
  narrator: string;
  note: string;
  src: string;
  at: number;
  recording?: string;
  item?: string;
  chapters?: string;
};
export type BookSamples = {
  osis: string;
  name: string;
  bsb: Sample[];
  kjv: Sample[];
};
type Tr = "bsb" | "kjv";
/** book -> translation -> { default sample id, ids a listener may pick } */
type Picks = Record<
  string,
  Partial<Record<Tr, { def?: string; offer: string[] }>>
>;

const KEY = "myrtle-narrator-picks";
const CLIP = 30;

function load(): Picks {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Picks;
  } catch {
    return {};
  }
}

export function NarratorPicker({ books }: { books: BookSamples[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [picks, setPicks] = useState<Picks>({});
  const [copied, setCopied] = useState(false);
  const [book, setBook] = useState(books[0]?.osis ?? "");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this browser
    setPicks(load());
  }, []);

  function save(next: Picks) {
    setPicks(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      // Account sync saves the picks (account-sync).
      window.dispatchEvent(new Event("myrtle-narrator-picks-change"));
    } catch {
      /* private mode: picks last until the page closes */
    }
  }

  function play(key: string, s: Sample) {
    const a = audio.current;
    if (!a) return;
    if (playing === key) {
      a.pause();
      setPlaying(null);
      return;
    }
    a.src = mediaUrl(s.src);
    a.currentTime = s.at;
    a.dataset.stop = String(s.at + CLIP);
    void a.play().catch(() => setPlaying(null));
    setPlaying(key);
  }

  function setDefault(osis: string, tr: Tr, id: string) {
    const cur = picks[osis]?.[tr] ?? { offer: [] };
    const offer = cur.offer.includes(id) ? cur.offer : [...cur.offer, id];
    save({ ...picks, [osis]: { ...picks[osis], [tr]: { def: id, offer } } });
  }

  function toggleOffer(osis: string, tr: Tr, id: string) {
    const cur = picks[osis]?.[tr] ?? { offer: [] };
    const offer = cur.offer.includes(id)
      ? cur.offer.filter((x) => x !== id)
      : [...cur.offer, id];
    const def = cur.def && offer.includes(cur.def) ? cur.def : undefined;
    save({ ...picks, [osis]: { ...picks[osis], [tr]: { def, offer } } });
  }

  /** a voice that reads every book: offered in all of them, or the default too */
  function everywhere(tr: Tr, id: string, asDefault: boolean) {
    const next: Picks = { ...picks };
    for (const b of books) {
      if (!b[tr].some((s) => s.id === id)) continue;
      const cur = next[b.osis]?.[tr] ?? { offer: [] };
      next[b.osis] = {
        ...next[b.osis],
        [tr]: {
          def: asDefault ? id : cur.def,
          offer: cur.offer.includes(id) ? cur.offer : [...cur.offer, id],
        },
      };
    }
    save(next);
  }

  /** voices with a reading of every book (openbible.com's, and Armenta) */
  const whole = (tr: Tr, id: string) =>
    books.every((b) => b[tr].some((s) => s.id === id));

  async function copy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(picks, null, 1));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const done = (tr: Tr) => books.filter((b) => picks[b.osis]?.[tr]?.def).length;
  const current = books.find((b) => b.osis === book) ?? books[0];

  return (
    <div className="space-y-6">
      <audio
        ref={audio}
        preload="none"
        onTimeUpdate={(e) => {
          const a = e.currentTarget;
          if (a.currentTime >= Number(a.dataset.stop ?? Infinity)) {
            a.pause();
            setPlaying(null);
          }
        }}
        onEnded={() => setPlaying(null)}
      />
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-rule bg-page py-3 font-ui text-sm">
        <label htmlFor="nar-book" className="text-ink-muted">
          Book
        </label>
        <select
          id="nar-book"
          value={current?.osis}
          onChange={(e) => setBook(e.target.value)}
          className="min-h-11 rounded border border-rule bg-page px-2 text-base"
        >
          {books.map((b) => (
            <option key={b.osis} value={b.osis}>
              {b.name}
              {picks[b.osis]?.bsb?.def && picks[b.osis]?.kjv?.def ? " ✓" : ""}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="min-h-11 rounded border border-rule px-3"
          onClick={() => {
            const i = books.findIndex((b) => b.osis === current?.osis);
            setBook(books[(i + 1) % books.length].osis);
          }}
        >
          Next book
        </button>
        <span className="text-ink-muted">
          Defaults set: BSB {done("bsb")} of {books.length}, KJV {done("kjv")}{" "}
          of {books.length}
        </span>
        <button
          type="button"
          className="ml-auto min-h-11 rounded border border-rule px-3 font-medium"
          onClick={copy}
        >
          {copied ? "Copied" : "Copy picks"}
        </button>
      </div>

      {current && (
        <section aria-labelledby="nar-title" className="space-y-6">
          <h2 id="nar-title" className="font-reading text-2xl font-medium">
            {current.name}
          </h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {(["bsb", "kjv"] as const).map((tr) => (
              <div key={tr} className="min-w-0">
                <h3 className="font-reading text-lg font-medium">
                  {tr === "bsb" ? "BSB" : "KJV"}
                </h3>
                <ul className="mt-2 divide-y divide-rule">
                  {current[tr].map((s) => {
                    const key = `${current.osis}:${tr}:${s.id}`;
                    const p = picks[current.osis]?.[tr];
                    return (
                      <li
                        key={s.id}
                        className="flex gap-3 py-3 font-ui text-sm"
                      >
                        <button
                          type="button"
                          aria-label={`${playing === key ? "Stop" : "Play"} ${s.narrator}`}
                          onClick={() => play(key, s)}
                          className="size-11 shrink-0 rounded-full border border-rule"
                        >
                          {playing === key ? "■" : "▶"}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{s.narrator}</p>
                          {s.note && <p className="text-ink-muted">{s.note}</p>}
                          {s.recording && (
                            <p className="text-ink-muted">
                              {s.item ? (
                                <a
                                  href={s.item}
                                  className="underline underline-offset-2"
                                >
                                  {s.recording}
                                </a>
                              ) : (
                                s.recording
                              )}
                              {s.chapters && s.chapters !== "1"
                                ? `: ${s.chapters}`
                                : ""}
                            </p>
                          )}
                          <div className="mt-1 flex flex-wrap gap-4">
                            <label className="flex min-h-11 items-center gap-2">
                              <input
                                type="radio"
                                name={`def-${current.osis}-${tr}`}
                                checked={p?.def === s.id}
                                onChange={() =>
                                  setDefault(current.osis, tr, s.id)
                                }
                              />
                              Default
                            </label>
                            <label className="flex min-h-11 items-center gap-2">
                              <input
                                type="checkbox"
                                checked={p?.offer.includes(s.id) ?? false}
                                onChange={() =>
                                  toggleOffer(current.osis, tr, s.id)
                                }
                              />
                              Offer
                            </label>
                            {whole(tr, s.id) && (
                              <>
                                <button
                                  type="button"
                                  className="min-h-11 text-ink-muted underline underline-offset-2"
                                  onClick={() => everywhere(tr, s.id, false)}
                                >
                                  Offer in every book
                                </button>
                                <button
                                  type="button"
                                  className="min-h-11 text-ink-muted underline underline-offset-2"
                                  onClick={() => everywhere(tr, s.id, true)}
                                >
                                  Default in every book
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
