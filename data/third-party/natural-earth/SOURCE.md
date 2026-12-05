# Natural Earth — Mediterranean crop

Public domain. "Made with Natural Earth." https://www.naturalearthdata.com/

Downloaded 2026-12-05 from the GeoJSON mirror at
https://github.com/nvkelso/natural-earth-vector (`geojson/`):

| File | sha256 |
| --- | --- |
| `ne_50m_coastline.geojson` | `271f1c4c1908312bac6b29d158ea1356544beafc129f260005300913aa5ea283` |
| `ne_50m_rivers_lake_centerlines.geojson` | `f286e0ce978fde999ca2d7a78c764be08542e19b63cded52b05c12d5173ccc51` |
| `ne_50m_lakes.geojson` | `d350b75978b26fe839b797c2c529b2fb8f47fb3983c03f4964e36d5df9378a52` |

`mediterranean.json` is those lines clipped to lon 7–39.5, lat 29–44.5 by
`scripts/assets/map-band.ts --from <dir>`. `npm run art:map` turns it into
`src/components/myrtle/map-band.generated.ts` (projected and simplified SVG paths).

The routes (Jesus in Galilee and Judea; Paul's voyage to Rome, Acts 27–28) and
place labels are hand-placed in `src/components/myrtle/map-band.tsx`; their
positions are approximate and the band is decorative.
