/** Years are integers: negative = BC, positive = AD. BC/AD by default (see DECISIONS.md). */
export function formatYear(
  y: number,
  era: "bc-ad" | "bce-ce" = "bc-ad",
): string {
  const [before, after] = era === "bc-ad" ? ["BC", "AD"] : ["BCE", "CE"];
  return y < 0
    ? `${-y} ${before}`
    : era === "bc-ad"
      ? `${after} ${y}`
      : `${y} ${after}`;
}

export function formatRange(
  from: number,
  to: number,
  approximate = true,
  era: "bc-ad" | "bce-ce" = "bc-ad",
): string {
  const c = approximate ? "c. " : "";
  if (from === to) return c + formatYear(from, era);
  if (from < 0 && to < 0)
    return `${c}${-from}–${-to} ${era === "bc-ad" ? "BC" : "BCE"}`;
  if (from > 0 && to > 0)
    return era === "bc-ad" ? `${c}AD ${from}–${to}` : `${c}${from}–${to} CE`;
  return `${c}${formatYear(from, era)} – ${formatYear(to, era)}`;
}
