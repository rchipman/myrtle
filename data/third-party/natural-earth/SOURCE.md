# Natural Earth — eastern Mediterranean crop

Public domain. "Made with Natural Earth." https://www.naturalearthdata.com/

Downloaded 2026-12-05 from the GeoJSON mirror at
https://github.com/nvkelso/natural-earth-vector (`geojson/`):

| File | sha256 |
| --- | --- |
| `ne_50m_coastline.geojson` | `271f1c4c1908312bac6b29d158ea1356544beafc129f260005300913aa5ea283` |
| `ne_50m_land.geojson` | `e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b` |

`eastern-mediterranean.json` holds the coastlines (lines) and land (rings)
clipped to lon 27.5–37.5, lat 30.5–36.6 by
`scripts/assets/chart-flourish.ts --from <dir>`. `npm run art:chart` turns it
into `src/components/home/chart-flourish.generated.ts` (projected, simplified
SVG paths).

The coastlines are the only geography in the flourish. The compass rose, rhumb
lines and the "Mare Internum" label are decoration; the rose and label are
placed in open sea and mark no place or route.
