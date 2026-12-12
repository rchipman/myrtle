# Natural Earth: the Bible's world

Public domain. "Made with Natural Earth." https://www.naturalearthdata.com/

Downloaded 2026-12-05 from the GeoJSON mirror at
https://github.com/nvkelso/natural-earth-vector (`geojson/`):

| File | sha256 |
| --- | --- |
| `ne_50m_coastline.geojson` | `271f1c4c1908312bac6b29d158ea1356544beafc129f260005300913aa5ea283` |
| `ne_50m_land.geojson` | `e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b` |
| `ne_10m_rivers_lake_centerlines.geojson` | `bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a` |
| `ne_10m_lakes.geojson` | `2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9` |

`eastern-mediterranean.json` holds the coastlines (lines) and land (rings)
clipped to lon 27.5–37.5, lat 30.5–36.6 by
`scripts/assets/chart-flourish.ts --from <dir>`. `npm run art:chart` turns it
into `src/components/home/chart-flourish.generated.ts` (projected, simplified
SVG paths).

The coastlines are the only geography in the flourish. The compass rose, rhumb
lines and the "Mare Internum" label are decoration; the rose and label are
placed in open sea and mark no place or route.

`bible-world.json` holds coastlines, land, and the ancient world's rivers
(Nile, Jordan, Euphrates, Tigris, Tiber and a few more) and lakes (Dead Sea,
Sea of Galilee, Van, Urmia), clipped to lon 8 to 56, lat 20 to 44 by
`scripts/assets/chart-world.ts --from <dir>`. `npm run art:world` turns it into
`src/lib/chart/world.generated.ts`, which every engraved map except the Atlas
draws from (the Path's front door and the small "where it is" maps). As above,
the rose, rhumb lines and Latin sea names are decoration.

## The whole world (2026-12-12)

`world-land.json` holds the outer rings of `ne_110m_land.geojson`
(sha256 `9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9`,
downloaded 2026-12-12 from the same mirror), rounded to 0.1 degree, with
Antarctica left out. It draws the small world map behind an era's "Elsewhere
in the world" (mock at /design/world).
