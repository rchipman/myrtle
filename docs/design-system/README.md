# Myrtle

The Bible's big ideas, people, places and themes — told clearly, with the evidence shown. A Tiny Forest Labs project. This is Myrtle's design system: read it before building or changing any screen. The rules themselves, with every later call Rob has made, are in [RULES.md](RULES.md); where this page and RULES.md differ, RULES.md wins.

## Principles

1. **The story is the color.** The interface is monochrome — creams and browns on Parchment, blacks and greys on Ink. Full color appears only in imagery of people, places, objects and scenes, so the story's subjects are always what draws the eye. The one exception is `gilt`, a single gold used sparingly for the myrtle flower and earned moments.
2. **A book, not a dashboard.** Generous margins, a calm reading measure, serif headlines, hairlines instead of heavy boxes. When in doubt, make it feel like a well-set page.
3. **Composed, not assembled.** Every screen has one clear focal point, one primary action, and a deliberate rhythm. Don't stack components in a column and call it a layout.
4. **Show the evidence.** Certainty and sources are first-class UI, never fine print.
5. **Reverent but alive.** Dignified imagery and typography, with warmth and a little delight (color bloom on unlock, Ken Burns scenes) — never cartoonish, never gamey chrome.

## Color

Two themes from one set of tokens: **Parchment** (light, default by OS) and **Ink** (dark). Use tokens only — no raw hex in components.

| Role | Token |
|---|---|
| Page | `page` |
| Cards, panels, popovers | `surface-raised` (never pure white) |
| Story ribbon, insets, hover rows | `surface-sunken` |
| Text, headings, icons, primary button fill | `ink` |
| Secondary text | `ink-muted` |
| Ornament / disabled only | `ink-faint` |
| Hairlines, card borders | `rule` |
| Control borders | `rule-strong` |
| Text on ink fill | `on-ink` |
| Gold accent (decorative/large only) | `gilt` |
| Locked imagery tint | `sepia-veil` |
| Focus ring | `focus` |

Rules:
- **No semantic red/green.** Correct/incorrect, success/error use icons, shape and weight (check vs. cross, filled vs. outlined). Text 4.5:1, controls 3:1, in both themes.
- Gold has three jobs only: holy words, earned things, and small marks of place (see RULES.md, Rob 2026-12-15).
- On Ink, scene art fades into the page (brushed fade), never a parchment card; see RULES.md (Rob 2026-12-15).

## Typography

Three families, each with one job:

- **IM Fell** (`display`): the wordmark, drop caps, and the occasional ceremonial moment. Never body text or UI.
- **EB Garamond** (`reading`): headlines, idea-card titles, scripture, all long-form reading. Headlines use weight 500, sentence case.
- **Geist** (`ui`): navigation, buttons, labels, metadata, data, forms.

Scale: `headline-xl` 56/60 (hero only, one per page) → `headline-l` 40/46 → `headline-m` 30/36 → `headline-s` 24/30 → `lead` 22/32 → `body-reading` 20/32 → `quote` 22/34 italic. Reading extras: `kicker` 15/20 Garamond small caps (the line above a title), `passage-heading` 18/26 italic (headings set inside Bible text). UI: `ui-body` 16/24, `ui-label` 14/20, `ui-caption` 13/18, `ui-heading` 14/20 semibold (section headings, sentence case, full ink), `ui-label-s` 12/16 medium (pills and small labels, sentence case), `ui-overline` 12/16 caps tracked (internal pages only).

- All type is rem-based and driven by CSS custom properties so **Reading Settings** (typeface, size, leading, measure, alignment) can change it everywhere.
- Reading text never exceeds `measure-reading` (66ch default).
- **Drop caps:** *plain* (3-line IM Fell initial, `ink`) opens each key idea, journey stop, place history and long page. *Illuminated* (the same letter crossed by a small myrtle sprig with a `gilt` flower) only for chapter-level openings: book intros, the first screen of each Path session, section landing pages, About. The letter stays live text; the sprig is decorative.

## Layout & composition

- Container `container-max` (1200px), page gutters 24px mobile / 48px tablet / 80px desktop. Vertical rhythm: `space-8` (64px) between sections on desktop, `space-7` (48px) on mobile; `space-6` between blocks inside a section.
- **One focal point per screen** and **one primary action** (filled `ink` pill). Everything else is secondary (outline pill, `rule-strong` border) or a text link.
- **Asymmetric two-column compositions** beat centered stacks for feature moments: text column (5/12) + image (7/12), image bleeding toward the edge. Reading pages are a single centered column at `measure-reading` with marginalia (chips, sources, Then & Now) in a side rail on wide screens.
- **Never leave a lopsided half-empty row.** If a block is narrow (a reading column), center it or pair it with something on the other side.
- **Text never sits on top of a painting** inside a box. Put text beside or below imagery, on the page; if text must overlap (rare), use the painting's own calm area with no container.

### Page patterns

- **Home:** (1) Hero — two columns: left, `headline-xl` tagline + one `lead` line + primary "Guide me" + secondary "Let me explore"; right, the rotating hero scene (rectangular brushed vignette, ~60% width, fades into the page). The header already carries the wordmark — don't repeat it in the hero. (2) Directly below: the **Path card** ("Start the story" / "Continue: Session N") beside one **Did you know?** card. (3) A short drop-cap intro in a centered column. (4) The four doors (Read, Atlas, Threads, Beyond) as **preview cards** showing a real glimpse of each (book spines, sepia map fragment, a thread line, a gallery crop) — not generic portraits.
- **Reading view:** story ribbon on top; centered column; plain drop cap; idea cards in sequence; side rail with entity chips, Then & Now, sources.
- **Atlas:** full-bleed map, timeline scrubber along the bottom, side panel on the right (bottom sheet on mobile).

## Imagery

- **Portraits** (people, places as vignettes): painterly, simplified planes, warm palette, one accent color per figure, inside a **round brushed medallion** on a cream canvas. In UI they're cropped to clean circles: chips 32px, list rows 48px, cards 96px, profile headers 160px+.
- **Hero scenes:** the same style, 16:9, in a **rectangular brushed vignette** that fades into the page. Used for the home hero (2–3 rotating, slow Ken Burns pan/zoom + crossfade, paused for reduced motion, caption "Illustration · <scene>" with a Pause control), era headers, Path and journey headers.
- **Historical art and photos:** always captioned (artist, title, date, institution, license); never cropped so tightly the work is unrecognizable.
- **Locked / undiscovered** items show in `sepia-veil` (sepia on Parchment, grey on Ink) and bloom to full color when unlocked.
- Every image is labeled as illustration, historical art, or photo; AI-assisted illustrations are credited as such.

## Components (guidance)

- **Buttons:** pill (`radius-pill`), 44px min height, `ui-label`. Primary = `ink` fill + `on-ink` text. Secondary = transparent + `rule-strong` border + `ink` text. Tertiary = text link with underline on hover. One primary per view. Never a grey/taupe fill (reads as disabled).
- **Cards:** `surface-raised`, 1px `rule` border, `radius-md`, `shadow-raised`; hover → `shadow-lift` and a 2px lift. Padding `space-5`. Title in `reading` (`headline-s`), meta in `ui-caption` `ink-muted`. Clickable cards end with an "Open →" affordance.
- **Idea card:** drop cap (plain) on the first paragraph; quote block; footer with entity chips, certainty badge, "Did you know?" (max one).
- **Quote block:** `quote` style, left-aligned, reference + translation beneath in `ui-caption` `ink-muted`. No left-border bar; set it apart with indentation and a hairline above/below.
- **Entity chip:** 32px circle crop + name in `ui-label`; `surface-raised` pill with `rule` border. Hover → preview tooltip; click → side panel.
- **Certainty badge:** monochrome icon + label for the five levels (Scripture says · Historical consensus · Debated · Tradition · Speculative). Map styling mirrors it: solid / dashed / dotted.
- **Then & Now chip:** dotted underline on the ancient term; tooltip shows the modern equivalent in the reader's units.
- **Story ribbon:** `surface-sunken` strip, eras in `ui-caption`; current era in `ink` with a small `gilt` marker; others `ink-muted`.

## Decorative texture

Flair should make the page feel like a page, never compete with content or misstate facts.
- **Allowed:** very faint parchment grain (≤3% strength, CSS/SVG noise); manuscript ruling hairlines; a small myrtle-sprig ornament as a section divider; topographic contour lines (non-specific).
- **Antique-chart flourish (hero only):** built from **accurate** coastline data (Natural Earth, public domain), engraved style (thin hatched coast, small compass rose, a few rhumb lines, one IM Fell italic label), in `rule` at low strength, masked with soft fades at the hero image's outer edge.
- **Never:** hand-drawn or invented coastlines, made-up routes, map art behind headlines, body text, cards, or the footer. Anything that looks like a real place must be geographically correct.

## Motion

Purposeful only: card transitions (150–250ms), quiz feedback, color bloom on unlock (≤1.2s, skippable), journey route drawing, Ken Burns hero (≈8–10s per scene). Respect `prefers-reduced-motion`: instant cuts, still hero.

## Voice

Warm, plain, precise. 8th–10th grade reading level for content. Describe what the text says; label interpretation as interpretation; humble about certainty ("Most archaeologists date…", "Tradition holds…"). Sentence case everywhere. No hype, no exclamation marks in UI.

## Don'ts (seen in reviews)

- Frosted boxes laid over paintings.
- A muted grey/taupe primary button.
- Repeating the wordmark in the hero under a header that already shows it.
- Generic portrait circles as decoration on navigation cards.
- White cards on parchment.
- Narrow content left-aligned beside an empty half-row.
- Red/green for right/wrong; emoji; gradients; left-border accent cards.
- Hand-drawn/invented maps as background decoration; a second filled primary button in the header.

## Assets

- **Logos:** `assets/Logos/` — full mark (≥96px) and simplified small mark (favicons/app icons, 64/32/16px), Parchment and Ink variants. The M is IM Fell English (outline it for final production assets). Wordmark: "Myrtle" in IM Fell English italic; tagline "A TINY FOREST LABS PROJECT" in tracked IM Fell caps.
- **Portraits and scenes:** live in the app repo under `docs/art/reference/` and `docs/art/scenes/`; style rules in `docs/ILLUSTRATION_GUIDE.md`.
