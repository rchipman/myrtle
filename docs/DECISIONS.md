# Decisions

These are choices the spec leaves open. Each entry gives the decision, the alternatives and the reason. Newest entries go at the bottom of each section.

## Project and licensing

- **Licenses: MIT for code and CC BY 4.0 for original content.** The spec sets these. The footer states them. Rob will add the LICENSE files at release. Third-party texts, fonts and packages are listed in `THIRD_PARTY_LICENSES.md`.
- **`"type": "module"` in package.json.** All scripts (`tsx`) and configs are ESM. The alternative was CommonJS with `.mjs` files. ESM is simpler, and the reference parser ships ESM.
- **Reference art and brand drafts are committed** (`docs/art/reference/`, `docs/brand/`). The alternative was Git LFS or external storage. These files are small, few and reviewed, and LFS would need an account step. Generated candidates (`docs/art/candidates/`) are gitignored.
- **License check with reviewed exceptions.** `npm run check:licenses` allows permissive licenses only. It makes two named exceptions, both pulled in by Next: caniuse-lite (CC BY 4.0 data) and sharp's libvips binaries (LGPL-3.0, a separate dynamically loaded library). Widening the allowlist would let new copyleft packages through unnoticed.
- **Secrets: a gitleaks pre-commit hook plus gitleaks over the full history in CI.** The hook is in `.githooks/`; enable it with `npm run hooks`. CI downloads a pinned gitleaks release and verifies its checksum, rather than relying on a third-party Action.

## Design system

- **Fonts are self-hosted through `next/font`**: EB Garamond, IM Fell English and French Canon, Geist, Atkinson Hyperlegible Next. They are downloaded at build time and served from our own origin, with no request to a third-party font host at run time.
- **Atkinson Hyperlegible Next is the "legible" reading face** for the M2 typeface setting. It is OFL, designed for low vision, and has a full weight range. The alternative, OpenDyslexic, has weak evidence behind it and a narrow style range.
- **The theme is set before first paint.** An inline script sets `data-theme` on `<html>` from localStorage or the system setting, and the server renders `parchment`. This avoids a flash of the wrong theme. The alternative, a cookie with a server render, would make every page dynamic.
- **Reading tokens are data attributes**, for example `data-read-size="1–7"`, leading, measure, face, scripture-face, align, dropcaps and `data-contrast="high"`. They can go on `<html>` or on any container, and each sets CSS custom properties. M2's Reading Settings panel only has to write attributes, so there is no re-render and the server output stays static. Size steps are re-declared on `[data-read-size]` so a nested container can override them.
- ~~The UI gold is `#a07d38`~~ (superseded 2026-12-05). The UI now uses the design system's `gilt` (`#A8843C` Parchment, `#C49A4A` Ink). It measures 2.96:1 on Parchment, so it is decorative only (the README says so too): never text, never the only signal on a control.
- **Drop caps use a float layout, sized from `--read-leading`**, so they always span 3 lines at any spacing setting. `initial-letter` is not supported widely enough.
- **WCAG contrast is enforced by unit tests** (`src/styles/tokens.test.ts`). The tests parse the generated `design-tokens.css` plus `tokens.css` and check every text and control pair in all four themes. `ink-faint`, `gilt` and `rule-strong` are not tested as text or control colours because the design system marks them decorative. High-contrast themes must reach 7:1 or more.
- **`/design` is dev-only.** It returns 404 in production. It is a review surface, not a product page.
- **Hero scene edges are made transparent at build time, not masked in CSS.** `npm run art:scenes` un-mixes the cream canvas inside an edge band (colour-to-alpha, then a median filter to drop paper-texture specks), so each scene keeps its own painted brush edges and fades into Parchment and Ink alike. A single CSS mask would have given every scene the same generic edge. The middle of each painting stays fully opaque. next/image then serves AVIF (WebP fallback) at responsive sizes.
- **The opening screen rotates two scenes, Abraham and the Sermon on the Mount.** The spec allows 2–3, but the text has to sit over a calm area, and only these two have a large quiet sky in the same place (top left). David and Goliath was tried third, but the panel covered David. The validator requires every opening scene to be approved and to share one calm area. (Since the design-system redesign the hero text sits beside the scene, not on it, so the calm-area rule no longer matters for the home page; it stays for any future overlay.)
- **The opening slideshow has a Pause button** (WCAG 2.2.2: anything that moves for more than 5 seconds needs one). It also stops while the tab is hidden. Reduced motion shows one still scene. Only the first scene is preloaded; the second mounts after the first has loaded.
- **`priority` on images is replaced by `preload`**, as Next 16 deprecates `priority`.
- **Visual checks use Playwright** (`playwright-core`) with screenshots, run ad hoc. A visual-regression suite can come later, once the design settles.
- **Reading Settings are stored as one JSON value (`myrtle-reading`) and applied as data attributes on `<html>`**, by the same kind of inline pre-paint script the theme uses, and again on every change. `ReadingSurface` repeats the attributes on its wrapper but renders none before hydration, so it inherits `<html>`'s values and never flashes the defaults. Each stored field is validated on its own, so one bad value falls back to its default without losing the rest. The theme stays in `myrtle-theme` and the panel calls the existing theme functions; "Auto" (follow the device) stays as a third theme choice.
- **The "Aa" panel is a native modal `<dialog>`.** The browser supplies the focus trap, Escape, focus return and an inert page behind it. It is a popover under the button on wide screens and a bottom sheet on phones. The backdrop is transparent on desktop (light on phones) so the page behind shows the change as it happens, and a small live sample sits above the controls for when a sheet covers the page. Options are native radios in labelled groups, so arrow keys and screen-reader announcements need no custom code.
- **`data-read-layout="paged"` is stored but there is no paged view yet.** The panel says so next to the control. CSS columns would need keyboard paging and a position model, which belongs with the reading view.

### Design system v1 (docs/design-system/, adopted 2026-12-05)

- **`docs/design-system/tokens.json` is the source of truth; CSS is generated.** `npm run tokens` (`scripts/design/gen-tokens.ts`) writes `src/styles/design-tokens.css`: theme colours, spacing, radius, shadows, layout widths, and one `type-<style>` utility per type style. A test fails if the file is stale. `tokens.css` holds only what tokens.json doesn't: high-contrast overrides, map and medallion colours, selection, and the M1 reading tokens.
- **Tailwind names follow the design roles** (`bg-page`, `text-ink`, `text-ink-muted`, `bg-surface-raised`, `border-rule`, `shadow-raised`, `font-display`/`reading`/`ui`). The M1 names (`fg`, `surface`, `gold`, `fill-strong`, `font-serif`/`sans`/`fell`) are gone.
- **Shared layout classes live in `src/lib/ui.ts`** (`CONTAINER`, `CARD`, `CARD_LINK`), and buttons in `components/myrtle/button.tsx`, so the container, card and button rules are written once.
- **Finding: Parchment `rule-strong` (`#C4B497`) is 1.73:1 on page, not the 3:1 the token's note claims.** Outline buttons still pass because their ink label carries the contrast. Before M2 adds form inputs, either darken `rule-strong` in tokens.json or give inputs an ink border. Flagged for Rob.
- **Imagery on Ink keeps the transparent brushed fade** rather than a "parchment card", which the README suggests. The fade already reads well on Ink, and a card would bring back a box around the painting.
- **Exceptions Rob asked for:** My Journey in the main nav is a filled ink pill (the README allows one primary per view; the nav CTA is the agreed second), and the home page has a fading map background (the Don'ts list says no gradients).
- **The home intro uses a plain drop cap**, not an illuminated one, to keep gilt to the story ribbon marker and the logo flower.
- **Left-border accents are removed** from Quote Block and Claim Line (hairlines above and below instead), per the Don'ts list.
- ~~The map band behind the top of the site is a placeholder.~~ Superseded 2026-12-05: the map band is removed; a hand-drawn map is for the Atlas, not background decoration.
- **Background decoration is quiet and never implies geography it can't back up.** Three pieces:
  - *Hero chart flourish* (`components/home/chart-flourish.tsx`, `npm run art:chart`): an engraved-style antique-chart corner of the eastern Mediterranean, from Natural Earth 1:50m coastline and land (public domain). Hatched sea along the coast, a small compass rose, four faint rhumb lines and one italic IM Fell label, "Mare Internum". It sits behind the hero image's top-right edge on wide screens only, in `rule-strong` (sepia in Parchment, grey in Ink), with soft mask fades toward the headline, header and cards. It is hidden on narrow screens, where there is no free edge.
  - *Parchment grain*: an SVG fractal-noise tile as the `--grain` token under the page colour (no image weight), at 6% opacity with contrast-boosted speckle. The first cut (3%, unboosted, about 1–2% effective) was invisible; tuned by eye 2026-12-05. Off in high contrast.
  - *Dividers*: a small myrtle sprig between hairlines (`SprigDivider`) and manuscript-ruled headings (`RuledHeading`, double hairlines), in `rule` and `ink-faint`. No map lines as dividers.
- **Rule: nothing decorative may imply a real place or route unless it is geographically accurate.** The coastlines are real data; the rose and label sit in open sea and mark nothing. No decorative routes or place names.
- **Did you know? cards are their own content type** (`content/did-you-know/<id>.json`): a title, one claim with certainty and refs or sources, and knowledge-graph tags. The validator checks them like any other claim.
- **Path progress lives in localStorage** (`src/lib/path-progress.ts`, key `myrtle-path`) because there are no accounts in v1. Until the M2 Path engine exists, the Path card's button opens `/read`.

- **The logo's M is a path, outlined from IM Fell English Roman** (`scripts/assets/m-glyph.py`), not live text. The mark then renders the same before the web font loads and in the static icons. One set of components draws both the inline marks and the exported files (`npm run brand`), so they can't drift.
- **Icons:** `icon.svg` is the transparent Apex mark, switching to the Ink colours under `prefers-color-scheme: dark`. `favicon.ico` (16/32/48) and `apple-icon.png` put the mark on a parchment tile, because a dark M would vanish on a dark tab bar or home screen.
- **The logo flower's outline and heart are theme tokens** (`--flower-line`, `--flower-heart`): ink on Parchment, #7A5A22 and #4A3514 on Ink. The illuminated drop cap's flower uses them too.

## App structure

- **Route group `(site)`** carries the shell: header, story ribbon and footer. `/design` sits outside it and stands alone.
- **Dates use BC/AD** in prose and UI. The spec allows an optional BCE/CE display setting later. Data stores signed integers with no year 0. The style lint rejects BCE/CE in content.

## Bible text

- **Reference parser: OpenBible.info's Bible Passage Reference Parser 4.0.0** (MIT, so its license is compatible). Writing our own parser would have meant re-solving abbreviations and ranges. We wrap it so a reference fails if any unrecognized text is left over or if the passage doesn't exist.
- **Layout: per-chapter JSON** in `data/bible/{bsb,kjv}/<OSIS>/<n>.json`, one verse per line, with an `index.json` holding verse counts and a source checksum. The alternative was one large file or SQLite. Chapter files load lazily, diff cleanly, and need no runtime database. The original downloads are kept verbatim in `data/third-party/`, and `npm run import:bible` is deterministic.
- **Omitted verses are kept** as `{text: "", omitted: true}`, so verse numbers line up across the BSB and KJV. There are 16 of them in the BSB, such as Matthew 17:21.
- **KJV markup:** the `¶` paragraph sign is removed, Strong's numbers and footnotes are dropped, and italic supplied words (`\add`) are kept as plain text. Psalm superscriptions (`\d`) become the chapter `title`. The BSB prints them inside verse 1, so they stay there.
- **Quote matching normalizes only whitespace and the style of quotation marks.** This is what the spec allows. Everything else must match exactly.

## Content

- **Plain JSON plus Zod, read by `src/lib/content/load.ts`**, instead of Velite or Content Collections (the spec names both as options). The content is structured data (claims, tags, positions) rather than prose with frontmatter. The cross-file validator needs the same loader the app uses, and neither library adds much on top of Zod for JSON. This also avoids a build plugin running alongside Turbopack. MDX can be added later for long-form pages if needed.
- **Issues are collected, not thrown.** `loadContent` returns every problem with its file and path, so one validator run lists them all. The app uses `loadContentOrThrow`.
- **Drafts render in development only** (`isVisible`). Production shows `approved` content only, as the spec requires.
- **The style lint estimates reading level with Flesch–Kincaid** and raises a warning, not an error, above grade 10.5. Short texts under 30 words are skipped, because the estimate is noisy. Paragraph length, overclaiming phrases and BCE/CE are errors.
- **Dead-link checks run weekly** (`.github/workflows/links.yml`), not on every push, so another site's outage doesn't block work.
- **Sources must be fetched and read before they are cited.** Britannica returns 403 to automated fetches, so it is not cited, because we can't verify it. Wikipedia may be cited as a reference, but its prose (CC BY-SA) is never copied.
