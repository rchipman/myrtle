import { SPEAKERS, type Speaker, type SpeechSegment } from "@/lib/speech";

/**
 * Scripture text with the words of God and of Jesus in gold (`.speech-divine`).
 * Screen readers hear the text as one run: the colour is shown, not announced,
 * and a visible legend explains it. Without segments it renders `text` as is.
 */
export function SpeechText({
  text,
  segments,
  numbers,
}: {
  text: string;
  segments?: readonly SpeechSegment[];
  /** Where each verse starts in `text`, to number a passage (VerseNumber). */
  numbers?: readonly VerseNumber[];
}) {
  if (numbers?.length) return numbered(text, segments, numbers);
  if (!segments) return text;
  return segments.map((s, i) =>
    s.who ? (
      <span key={i} className="speech-divine" data-who={s.who}>
        {s.text}
      </span>
    ) : s.said ? (
      // dialogue, in the reader's chosen style (Reading Settings)
      <span key={i} className="dialogue">
        {s.text}
      </span>
    ) : (
      s.text
    ),
  );
}

/** A verse's number and the offset in the passage's text where it starts. */
export type VerseNumber = {
  at: number;
  n: number;
  /** What to print where it isn't the verse alone: "2:1" at a new chapter. */
  label?: string;
};

const Num = ({ n, label }: { n: number; label?: string }) => (
  <sup className="mr-0.5 font-sans text-[0.65em] text-ink-muted not-italic tabular-nums">
    {label ?? n}
  </sup>
);

/**
 * The passage with its verse numbers set in (Rob, 2026-12-13: "when its a
 * passage, it needs verse numbers"): each run is cut where a verse starts,
 * keeping its speaker or dialogue style on both sides of the number.
 */
function numbered(
  text: string,
  segments: readonly SpeechSegment[] | undefined,
  numbers: readonly VerseNumber[],
) {
  const runs = segments ?? [{ text }];
  const out: React.ReactNode[] = [];
  let at = 0;
  let k = 0;
  // each piece carries its verse (data-v), so a Path stop read aloud can
  // light the verse being read (follow along, stop-narrator.tsx)
  let v: number | undefined;
  const wrap = (s: SpeechSegment, t: string, key: number) =>
    s.who ? (
      <span key={key} className="speech-divine" data-who={s.who} data-v={v}>
        {t}
      </span>
    ) : s.said ? (
      <span key={key} className="dialogue" data-v={v}>
        {t}
      </span>
    ) : (
      <span key={key} data-v={v}>
        {t}
      </span>
    );
  for (const s of runs) {
    const end = at + s.text.length;
    let from = at;
    for (const m of numbers)
      if (m.at >= at && m.at < end) {
        if (m.at > from)
          out.push(wrap(s, s.text.slice(from - at, m.at - at), k++));
        out.push(<Num key={k++} n={m.n} label={m.label} />);
        from = m.at;
        v = m.n;
      }
    if (from < end) out.push(wrap(s, s.text.slice(from - at), k++));
    at = end;
  }
  return out;
}

/**
 * The colour each speaker's words are set in, by name, to match the
 * `--speech-god` and `--speech-jesus` tokens (globals.css). One place to
 * change when the reader can pick the colours (Rob, 2026-12-09).
 */
export const SPEECH_INK: Record<Speaker, string> = {
  god: "gold",
  jesus: "gold",
};

const NAME: Record<Speaker, string> = { god: "God", jesus: "Jesus" };

/**
 * The one-line key to the coloured words, said of the speakers actually
 * present: "Words of Jesus are in gold.", or both, or each in its own colour.
 */
export function speechLegend(who: Iterable<Speaker | undefined> = SPEAKERS) {
  const here = SPEAKERS.filter((s) => new Set(who).has(s));
  if (!here.length) return "";
  if (here.length === 2 && SPEECH_INK.god === SPEECH_INK.jesus)
    return `Words of God and of Jesus are in ${SPEECH_INK.god}.`;
  const [first, ...rest] = here.map(
    (s) => `words of ${NAME[s]} are in ${SPEECH_INK[s]}`,
  );
  return [first[0].toUpperCase() + first.slice(1), ...rest].join("; ") + ".";
}
