/**
 * The place as it looks today, in Google Maps (Rob, 2026-12-08: "a street
 * view or link to google maps ... to see what that area is like today where
 * feasible"): the satellite view and Street View at the point. Plain links
 * with Google's public URL scheme, no key and nothing sent until the reader
 * clicks; only where the spot is certain or likely, never for a guess.
 * Shared by the reader's panel entry (a client component) and the sheet and
 * event pages (server), so it lives outside both.
 */
export const todayLinks = (lat: number, lon: number) => {
  const at = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  return [
    {
      label: "Satellite view",
      href: `https://www.google.com/maps/@?api=1&map_action=map&center=${at}&zoom=15&basemap=satellite`,
    },
    {
      label: "Street View",
      href: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${at}`,
    },
  ];
};
