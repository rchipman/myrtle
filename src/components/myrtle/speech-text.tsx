import { SPEAKERS, type Speaker, type SpeechSegment } from "@/lib/speech";

/**
 * Scripture text with the words of God and of Jesus in gold (`.speech-divine`).
 * Screen readers hear the text as one run: the colour is shown, not announced,
 * and a visible legend explains it. Without segments it renders `text` as is.
 */
export function SpeechText({
  text,
  segments,
}: {
  text: string;
  segments?: readonly SpeechSegment[];
}) {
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
