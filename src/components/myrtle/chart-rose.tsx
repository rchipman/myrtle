/*
 * The engraved compass rose of Myrtle's antique charts (the home flourish,
 * the Path's front door, the small "where it is" maps). Drawn with the
 * parent's stroke; decorative.
 */

/** A small eight-point compass rose, engraved: each point half filled. */
export function Rose({ r = 30 }: { r?: number }) {
  const point = (deg: number, len: number, w: number) => {
    const rad = (deg * Math.PI) / 180;
    const tip = [Math.sin(rad) * len, -Math.cos(rad) * len];
    const side = (s: number) => [
      Math.sin(rad + (s * Math.PI) / 2) * w,
      -Math.cos(rad + (s * Math.PI) / 2) * w,
    ];
    const [l, rr] = [side(-1), side(1)];
    return (
      <g key={deg}>
        <path d={`M0 0L${l}L${tip}Z`} fill="currentColor" />
        <path d={`M0 0L${rr}L${tip}Z`} fill="none" />
      </g>
    );
  };
  return (
    <g strokeWidth={0.7}>
      <circle r={r * 0.78} />
      <circle r={r * 0.7} strokeWidth={0.4} />
      {[45, 135, 225, 315].map((d) => point(d, r * 0.62, r * 0.12))}
      {[0, 90, 180, 270].map((d) => point(d, r, r * 0.16))}
      <circle r={1.6} fill="currentColor" />
      <path
        d={`M0 ${-r - 4}l-3 -6l3 -5l3 5z`}
        fill="currentColor"
        stroke="none"
      />
    </g>
  );
}
