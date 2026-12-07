import type { SpeechSegment } from "@/lib/speech";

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

/** The one-line key to the gold, shown wherever speech is marked. */
export const SPEECH_LEGEND = "Words of God and of Jesus are in gold.";
