# Myrtle design rules

Draft (design-rule-book, 2026-12-15). Every design call Rob has made, in one place, so that design quality holds while builders work alone. Read this before any UI work, then [PATTERNS.md](PATTERNS.md) for the component that already does the job. When Rob gives a design verdict, add or change its rule here in the same commit as the work.

Each line: the rule. *Why* it holds. *From:* where it came from (DECISIONS = docs/DECISIONS.md, README = this folder's README.md, memory = Claude's old per-repo notes, sorted on 2026-12-15 into this file, DECISIONS, STYLE_GUIDE, ILLUSTRATION_GUIDE and ~/Projects/tfl/memory/myrtle, so the rule line here is now the record; status = the item in status.yaml). **Held by:** `check` (a machine test fails when it breaks, named), `review` (the design review agent looks for it in the pictures) or `eye` (only Rob can judge).

The design review agent reads this file and nothing else, so it carries the README's principles too. Where a rule here and an older doc differ, this file wins; the open disagreements are listed first.

## Open: sources disagree, Rob to settle

None open. Rob settled the last of them on 2026-12-15; a new disagreement goes here with a *meanwhile* line until he decides.

## Principles

- The story is the colour: the interface is monochrome (creams and browns on Parchment, blacks and greys on Ink); full colour is for pictures of people, places and scenes. *Why:* the story's subjects draw the eye. *From:* README. **Held by:** review
- A book, not a dashboard: generous margins, a calm reading measure, serif headlines, hairlines instead of heavy boxes. *Why:* it should feel like a well-set page. *From:* README. **Held by:** review
- Composed, not assembled: one focal point and one primary action per screen, a deliberate rhythm. *Why:* stacked components in a column aren't a layout. *From:* README. **Held by:** review
- Show the evidence: certainty and sources are first-class UI, never fine print. *From:* README. **Held by:** review
- Reverent but alive: warmth and a little delight, never cartoonish or gamey chrome. *From:* README. **Held by:** eye
- Every panel, list and card has imagery or a reserved spot for it. *Why:* text-only panels read flat (Rob, 12-06). *From:* memory imagery-frames. **Held by:** review
- Every component is on /tfl/design-system, with a state switcher where its look changes by stage; sections load lazily and show samples, not galleries. *Why:* it is the one place Rob reviews and consolidates the UI (12-13). *From:* memory design-full-inventory, design-page-states. **Held by:** check (`check:design`, pre-commit) for presence; review for the switcher
- Use the shared recipes, not hand-made copies: CONTAINER, PANEL_RAISED / PANEL_INSET / PANEL_FLOATING, CARD, CARD_LINK, KICKER, PANEL_HEADING (src/lib/ui.ts), Button, CloseButton, the one switch, filter pill, progress bar and draft badge. One recipe per job: a button is Button (sm, md, lg, quiet); one choice that is always set is Segmented, a filter that can be on or off is FilterPill; any bar is ProgressBar (xs to lg); a box is one of the three panels; a section title is SectionHeading over a KICKER; a floating notice wears PANEL_FLOATING and an inline note PANEL_INSET, closed by CloseButton; tiers, their metals and diamond counts come from src/lib/tiers.ts (Tier, METAL, TIER_DIAMONDS); a text link is link-underline; a wait draws its page type's skeleton (src/components/myrtle/skeletons.tsx). *Why:* one recipe each (design-review-last-pass, 12-14; the consolidation review, approved 12-13, retired into this line 12-16). *From:* status. **Held by:** review

## Colour and type

- Colours, spacing, radii and shadows come from the tokens only (docs/design-system/tokens.json, generated into design-tokens.css); no raw hex in components. *Why:* two themes and high contrast from one set. *From:* README, DECISIONS 12-05. **Held by:** check (`tokens.test.ts` keeps the CSS in step; `check:design` (design-rules.ts, pre-commit) fails on a new raw colour, radius or spacing; older ones are listed in design-rules-baseline.json, which only shrinks)
- Cards and panels are `surface-raised`, never pure white. *From:* README. **Held by:** review
- No semantic red or green: right, wrong, success and error use icons, shape and weight. *Why:* colour is never the only signal; colour-blind readers. *From:* README. **Held by:** review
- Text 4.5:1 and controls 3:1 in all four themes; high-contrast themes 7:1. `ink-faint`, `gilt` and `rule-strong` are decorative, never text. *From:* DECISIONS 12-05. **Held by:** check (`src/styles/tokens.test.ts` for the token pairs; `check:pages` runs axe colour-contrast on every page kind in light and dark)
- Cite numbers and ranges (1, 7–12) are ink, set apart from the words by the UI face, weight 600 and size, never blue or gold; a source row a cite reaches (`.lit-row`, globals.css) is lit with the sunken surface and a 3px ink rule down its left. *Why:* Rob 12-16: the blue "doesn't fit our design system at all"; the interface is monochrome. *From:* status cite-numbers-not-blue. **Held by:** check (`check:design` fails on a raw colour); review
- On Ink, scene art keeps its transparent brushed fade into the page, never a parchment frame or card; on Parchment, idea-card portraits show the whole painting without a fade. Portrait medallions keep their ring in both. *Why:* Rob 12-15, settling open question Imagery on Ink. *From:* DECISIONS. **Held by:** eye
- Parchment grain is 6%, tuned by eye. *Why:* Rob 12-15, design review, settling an open question. **Held by:** eye
- AI art is one Flash sketch style; no painterly AI portraits or scenes. *Why:* Rob 12-15, design review, settling an open question. *From:* memory sketches-only-art. **Held by:** review
- The home hero stays as it is (Cole's slider, "Step into the world of the Bible.", Start The Whole Story, Look around); work below it waits for the audit. *Why:* Rob 12-15, design review, settling an open question. *From:* memory homepage-hero-prime. **Held by:** review
- No seal on any cover (books, passports, decks); the seal lives inside. *Why:* Rob 12-15, design review, settling an open question. *From:* Rob 12-13. **Held by:** review
- The card back's glass diamond is the only frosted shape on a painting, and it never holds text. *Why:* Rob 12-15, design review, settling an open question. **Held by:** review
- A wrong answer on an idea card says "Not quite" and points back to the passage, never the answer; quizzes and reviews show the answer and why. *Why:* Rob 12-15, design review, settling an open question. **Held by:** review
- Finishing a chapter is a plain acknowledgement, never an award. *Why:* Rob 12-15, design review, settling an open question. **Held by:** review
- Gold has three jobs and no others: holy (the words of God and Jesus, their medallion rings); earned (award metals, XP and level progress, finished-book gilt, earned toasts, today's streak ring, a saved echo); small marks of place (the flower, diamonds, hairline rules and timeline spines, the current-section underline), at hairline or small-diamond size. Never a button or control fill, never label or body text (holy words aside), never a large surface; a pale gilt tint behind a badge is the most. Replaces the README's "once or twice a screen". *Why:* Rob, 12-15, settling open question "How much gold". *From:* status design-review-together. **Held by:** review
- Gilt is decorative: never text, never the only signal on a control. *Why:* 2.96:1 on Parchment. *From:* DECISIONS 12-05. **Held by:** check (contrast test skips it as text); review
- Words of God and Jesus: weight 600 plus their speech gold (`--speech-god`, `--speech-jesus`), never colour alone; the key names only who speaks in that passage. Gold vs a muted red waits until speech tagging is done. *From:* DECISIONS 12-05, memory speech-colour-later. **Held by:** check (speech pairs in tokens.test.ts); review
- Key phrases: one per idea, 8 words or fewer, weight 600, no colour. Dialogue in idea prose is bold only at 4+ words, or ending in ! or ?. *From:* DECISIONS 12-05 (Rob). **Held by:** review
- Three families, one job each: IM Fell for the mark, drop caps and ceremony; EB Garamond for headlines and reading; Geist for UI. Atkinson Hyperlegible Next is the legible reading choice. *From:* README, DECISIONS. **Held by:** review
- Type only from the scale's `type-*` styles; reading text never wider than `measure-reading`. *Why:* Reading Settings must reach every word. *From:* README. **Held by:** check (`check:design` fails on a new raw font size; older ones listed in its baseline); review for the measure
- Sentence case for headings, counts and badges; small-caps kickers, larger, heavier and full ink, icons centred; icons instead of chip labels; italic headings inside Bible text; all-caps tracked labels only on internal pages. *Why:* Rob's eyebrow picks (12-14). *From:* status eyebrow-labels-picked-and-applied. **Held by:** review
- Badges are one pill, `BADGE` (src/lib/ui.ts): Draft, and an echo's strength and tags, in sentence case at the small UI size. The passport's small capitals are the one exception, its own look. *Why:* Rob, 12-15: "passport is the exception here". *From:* status design-review-together. **Held by:** review
- Header: the letterhead (plain upright serif capitals, wide tracking) from tablet up, the mark alone on phones; never the italic wordmark. *Why:* Rob, 12-06: it "doesn't look right". *From:* memory header-letterhead, LOGOS.md. **Held by:** review
- The journey badge in the header (portrait, rank, level) is a light, theme-following pill like the other header controls, never filled ink; the page's one primary action stays the page's own. *Why:* Rob, 12-15: "the light pill is calmer". *From:* status design-review-together (closes the DECISIONS filled-pill exception). **Held by:** review
- The reader's name is set beside their portrait, in My Journey's pencil popover ("Your name and portrait"), not in the journey badge menu. *Why:* Rob, 12-15: who you are lives with your portrait. *From:* status design-review-together. **Held by:** review
- The journey badge menu holds only the controls readers reach for most: you, a ready review (Scholar), pick up, theme, text size and BSB/KJV. Everything else folds into one Settings row that opens the Settings page (My Journey → Settings); never a separate menu row per settings group. *Why:* Rob, 12-15: "the journey badge should be the most commonly reached for controls, with other settings folded away". *From:* status design-review-together. **Held by:** review
- Settings live on one page, in short sections (Appearance, Reading, Art, Questions, Your progress file) with a sticky side nav to jump between them; on phones the nav is one sticky line that scrolls sideways, ruled above and below like a book's section bar. Never one long scroll of every setting. *Why:* Rob, 12-15: the sheet was "a long scroll"; the phone bar "kinda floats there before it sticks" without its top rule. *From:* status design-review-together. **Held by:** review
- Reviews never raise a flag: no dot on the journey badge or the portrait. In Explorer a ready review waits on My Journey (Ready for you) and at path steps; in Scholar the badge menu also shows one quiet row. Reviews open nothing, so their copy never says they do. *Why:* Rob, 12-15: review is not something readers reach for often, except in Scholar mode. *From:* status design-review-together. **Held by:** review
- The logo flower is only ever the theme's gilt; never on a painting, never framed or outlined, clear space of a flower's width. *From:* LOGOS.md. **Held by:** review
- Drop caps: plain (3-line IM Fell, ink) for ideas and long pages; illuminated (sprig, gilt flower) only for chapter-level openings. The sprig is one size, two slants; each letter sets only its sideways shift. *From:* README, DECISIONS (Rob). **Held by:** review
- Era powers on maps are tinted by tone (ochre, sage, madder, slate), lighter on Ink, never inked; the Atlas itself is monochrome from theme tokens. *From:* DECISIONS (Rob). **Held by:** review

## Layout and spacing

- Container `container-max` (1200px); gutters 24 / 48 / 80px; 64px between sections on desktop, 48 on mobile. *From:* README. **Held by:** review
- Never a lopsided half-empty row: centre a narrow block or pair it. *From:* README. **Held by:** review
- No sideways scroll on a phone (390px). Every grid that sets columns from a breakpoint up also sets `grid-cols-1`. *Why:* phones stretched to the widest content (Rob, 12-10). *From:* DECISIONS. **Held by:** check (`check:design-pages` opens every page kind at 390px after the main build)
- Rows that outrun a phone (filter pills, A to Z, stop dots) are one row that swipes sideways, 40px targets, the current item scrolled into view. *From:* DECISIONS (Rob). **Held by:** review
- Text never sits on a painting inside a box: put it beside or below, on the page. *From:* README. **Held by:** review
- Focus pages (path steps, reviews, Atlas, Bible reader, idea cards) have no site header, ribbon or footer; every focus top bar shows the same My Journey badge. *From:* DECISIONS (Rob). **Held by:** review
- Reader panels: a right slide-out from 64rem, a bottom sheet on phones. Wide panels run full height, heading level with the top bar. *From:* DECISIONS. **Held by:** review
- Sheets are one recipe: `SHEET` (src/lib/ui.ts), a bottom sheet up to 85% of a phone's screen, with `SHEET_SIDE` for the right slide-out on wider screens; Sources and Look it up both slide out, Reading settings keeps its anchored desktop shape. Full-screen overlays (deck shelf, scene preview, picture lightbox) share one dim, `MODAL_BACKDROP`, the journey modals' ink 80% with a soft blur. *Why:* Rob, 12-15, agreed both merges. *From:* status design-review-together. **Held by:** review
- An idea page is a front page: summary, highlights, key verse, and a sticky card on the right with picture, four numbers, progress and one big button, above the fold. *From:* DECISIONS 12-08 (Rob). **Held by:** review
- Idea cards: words first; the picture never pushes the idea below the fold. *From:* DECISIONS. **Held by:** review
- My Journey cards sit 24px apart everywhere. *From:* DECISIONS (Rob). **Held by:** review
- A ring on anything inside a scrolling nav sits inside the pill, not outside it. *Why:* phones clip the overflow. *From:* DECISIONS (Rob). **Held by:** review
- The Continue pill sits in its own gutter above the footer and never covers the last lines or blocks clicks; its close button is at its left end. *From:* DECISIONS (Rob). **Held by:** review
- Maps keep their own layer so overlays never cover the mini reader; the mini reader docks bottom right (full width on phones). *From:* DECISIONS. **Held by:** review
- A glossary sheet says each fact once above the fold: a world event's sheet leads with one row of five Ws (What, When with its certainty, Where, Who, Why with its era), a stacked list on a phone, and no line under the title repeats them; Why it matters follows In short. *Why:* Rob, 12-16: "I think this could be laid out better", then "improve the top 5Ws piece". *From:* status elsewhere-sheets. **Held by:** review
- A world event's sheet opens with its picture as a full-width rounded 16:9 hero above the title; the five Ws sit right under the title. The hero is always a crop, never a tall picture on a mat: each picture carries a focus, checked by eye on the contact sheet (npm run art:event-hero-sheet), so the crop keeps the subject; where no crop can (`fits: false`: a standing statue, a long coin) the medallion stays until a wider Commons picture is swapped in. A picture under 1000px across, or none, keeps the round medallion, set above the title on every width, never beside it. Person, place and power sheets keep their medallions. *Why:* Rob, 12-16: "medallion looks weak on phones"; then "the full width image with a giant vertical image looks awful ... i think crop is safest"; 12-17: the medallion beside the title on desktop "a bit odd". *From:* status elsewhere-sheets. **Held by:** review
- A sheet shows a map only where the place is known (a located site); with no known place, the Where section is its line of words, never an empty box. An event's map opens wide enough to draw its era's powers and name the Bible's places around it. *Why:* Rob, 12-16: "only if we know where it was should we show the map"; the close map read as blank. *From:* status elsewhere-sheets. **Held by:** review
- A world event is drawn as its type's mark (EventMark), the same on the Atlas, era maps, sheets and date cards: the type's icon alone, a little larger, with a thin halo of map colour (no diamond); in a circle when the Bible names the event; in an ink diamond when chosen; a plain ink diamond for a power. Pins at one spot show a count. Where marks are mapped, a Kinds of event key with counts teaches them and filters the map; on the Atlas it is a small switch per kind in the Show panel. *Why:* Rob, 12-16, picked mock B for atlas-event-icons: the type reads at a glance; then icon-only (atlas-show-hide-pins: the diamonds touched and stacked on a crowded coast). *From:* status atlas-event-icons, atlas-show-hide-pins. **Held by:** review
- The Atlas has one Show pill in its top bar, opening "Show on the map": a small switch per pin layer (Bible places, journeys, powers' outlines, Elsewhere in the world) with its mark and, where it has one, its count, kept on this device; Elsewhere is every event's switch, and while it is on each kind of event has its own. A panel down the left on a wide screen, the bottom sheet on a phone. Era and sheet maps keep showing everything. *Why:* Rob, 12-16, mock A with smaller switches and a switch per kind. *From:* status atlas-show-hide-pins. **Held by:** review

## Buttons and controls

- A lone or leading action is the filled ink pill. The outlined pill only sits beside a filled one; a list of equal chips may stay outlined. One primary per view. *Why:* Rob, 12-13, on a lone outlined "Back to The Exodus". *From:* memory primary-button-filled, README. **Held by:** check (`check:design` fails on an outlined button with no filled one in its row; it cannot judge a component root, so review still looks)
- Buttons are pills, 44px tall at least, `ui-label`; never a grey or taupe fill. *Why:* grey reads as disabled. *From:* README. **Held by:** review
- Tooltips: the one shared `data-tip` tooltip (src/components/myrtle/tip.tsx), in a portal on body, flipping and clamped inside the window. Never `title`, CSS `::after` or Pico tooltips. *Why:* Rob, 12-14, "a mandatory ux requirement": clipped tips hide their text. *From:* memory tooltips-portal-edge-aware. **Held by:** check (`check:design` fails on `title` on an element or a pass-through like Link); review for CSS tooltips
- Jump menus are one recipe: the Chapters ▾ pill opens the same sheet on a book page and in the reader, and tapping the book name at its top lists every book, so it switches books in both places beside the rolodex. *Why:* Rob, 12-15: "makes it an affordance they will get used to quickly". *From:* status design-review-together. **Held by:** review
- Hover cards and popovers are portaled, placed in script, 8px inside the screen; they stay open while the pointer is on them; a tap opens a bottom sheet. Everything that floats beside its opener is placed by the one `placeBeside` (src/components/myrtle/edge-aware.tsx: `useEdgeAware` for native popovers, `Popover` for portaled cards); no CSS anchors, which older iPhones lack. *From:* DECISIONS (Rob); one placement, design review 12-15. **Held by:** review
- A card that looks clickable has a visible action (path cards say Start, Continue or Walk it again); clickable cards end with "Open →". *From:* DECISIONS (Rob), README. **Held by:** review
- Questions can't be skipped: no Continue until answered; number keys answer. *From:* DECISIONS (Rob). **Held by:** review
- Arrow keys do what the visible back and forward do. *From:* DECISIONS. **Held by:** review
- Every outside picture has a round expand button opening a lightbox with its credit; never inside a link card. *From:* DECISIONS (Rob). **Held by:** review
- Reading settings, theme, Scholar or Explorer, Bible text and name live in the My Journey badge menu; no separate Aa or theme buttons on top bars. *From:* DECISIONS (Rob). **Held by:** review
- Verse selection: the whole verse is the target; a highlighted run is one wash, rounded only at its ends. *From:* DECISIONS (Rob). **Held by:** review
- A glossary name chip takes its possessive: the underline runs under "Noah's" whole, the icon after it. *From:* status possessive-in-chip. **Held by:** review

## Art and portraits

- Portrait medallions always wear a solid ring; never the radial fade used for other card art. *Why:* Rob, 12-13: "always use a border". *From:* memory portrait-ring-not-fade. **Held by:** check (`check:design` fails on `ring={false}` without `accentRing`)
- Outside media (museum art, photos, others' maps) get plain rounded corners and a credit with licence and source link under them; Myrtle's own art uses the medallion or the painted hero rectangle. *Why:* the frame says whose picture it is (Rob, 12-06). *From:* memory imagery-frames. **Held by:** review
- AI art is one style: faceless, unfinished Flash sketches. No Pro paintings. Generation is Flash, by Batch. *Why:* consistency (Rob, 12-09). *From:* memory sketches-only-art. **Held by:** eye
- Faces come only from a surviving likeness from life (coins, busts, portraits), named in the caption; otherwise a faceless stand-in by kind. *From:* DECISIONS (Rob). **Held by:** review
- God: historical art may show God, captioned as the artist's picture; AI art shows only the hand, light, cloud or symbols, never a face or figure. *From:* memory depicting-god. **Held by:** eye
- God and Jesus medallions always wear the gold ring and the small gilt flower at the top. *From:* DECISIONS 12-08 (Rob). **Held by:** review
- Nudity in historical art shows by default, without a disclaimer, and is tagged `nudity: true` with a swap for readers who hide it. No gore; AI art never has nudity. *From:* memory nudity-in-art. **Held by:** check (`npm run validate` for the tag and swap); eye for the picks
- The illuminated alphabet is for drop caps only, never in medallions; a letter is the last fallback. *From:* DECISIONS (Rob). **Held by:** review
- No two of a book's first 8 people or 6 places share a stand-in take. *From:* DECISIONS (Rob). **Held by:** review (the take is picked by id hash; no test yet)
- Book and era sketches are pale daylight landscapes without people, one of its own for each. Era covers are wide. *From:* DECISIONS, memory era-covers-wide. **Held by:** eye
- Card backs: the book's painting full-bleed, a thin gilt frame (no cast medallions or book name since 12-15), the flower in a frosted-glass diamond. *From:* memory card-backs (Rob, 12-10). **Held by:** eye
- Where no picture exists yet, a hatched placeholder holds the place. With AI art off, an openly licensed twin or the plain kind icon takes its place. *From:* DECISIONS (Rob). **Held by:** review
- Every AI art change updates /generated-art. *From:* memory generated-art-page-current. **Held by:** check (`npm run validate`, for portraits); review for the rest
- Decoration never implies a real place or route unless it is geographically accurate; no map art behind headlines, text, cards or the footer. *From:* README, DECISIONS. **Held by:** review
- Place confidence: solid certain, dashed likely, dotted uncertain; journeys are dashed and say they are reconstructions. *From:* DECISIONS. **Held by:** review

## Awards

- A book's awards: the Explorer stamp (every chapter read; a reflection adds a small solid diamond inside the open one) and the Scholar seal in bronze, silver or gold (80, 90, 100% on the test). *From:* memory book-award-visual-parked (Rob, 12-13). **Held by:** eye
- The diamonds on the progress bar are the only tier mark on any cover, for books, passports and decks; the stamp or seal lives inside (a book's first page, a passport's last). No seal or ribbon on a cover. *From:* memory book-award-visual-parked (Rob, 12-13). **Held by:** review
- Award metals come from the one METAL table in src/lib/tiers.ts: ink for outlines, rings and names (stamp silver #6c737c), metal for fills, petals and gild (the brighter awards silver #d3d7dc and gold #e0bd66); bronze is the same in all. The journey shelf keeps its own brighter foil for dark covers. *Why:* Rob picked B from side-by-side screenshots (12-15); the stamp metals looked muddy. *From:* status tier-metals. **Held by:** review
- Stamp: muted green globe with the myrtle sprig, on a cream disc, tilted. Seals: bronze dashed ring, silver solid, gold solid and dashed in red wax; only gold gets wax. Names in IM Fell. *From:* memory book-award-visual-parked. **Held by:** eye
- A finished book on the shelf turns its own painted lines set-in gold, about 70% strength, no glow; the name bright gold over a rule broken by a 3.5px diamond. No badge. *Why:* a badge looked tacked on (Rob, 12-12). *From:* memory finished-book-gilt. **Held by:** eye
- Every path is a passport, every step a stamp: frames from the award family, never the same frame within three in a row, each leaning 3 to 14 degrees; place, date (numbers in Geist, ranges with a dash) and a line drawing. *From:* memory path-passports (Rob, 12-11). **Held by:** review
- Uncollected cards are face down, collected face up, everywhere: decks, the open deck's hand, the My Journey fan, path steps. Never a greyed or faded face. The back is the book's painting, frame, era diamond and sprig only: no cast medallions or book name at any size (Rob 12-15: it looks better small, no reason to change it large). Count what the reader has done, never what is left. *Why:* Rob 12-15, "it's cleaner", settling open question Uncollected cards. *From:* memory card-backs, STYLE_GUIDE. **Held by:** review
- "Bookmark" means saving a page, never an award; never write "bookmark" or "ribbon" for an award. *From:* memory bookmark-means-saved-page. **Held by:** review
- On a path, the little deck beside My Journey is the passport; its donut fades before anything lifts from it and comes back once it lands. *From:* status badge-fades-on-lift. **Held by:** review
- Celebrations are a quiet note, never a dialog; they never take focus. Toasts last 6 seconds with a timer bar and pause on hover. *From:* DECISIONS (Rob). **Held by:** review
- Book-award visuals are Rob's call: don't iterate on them unprompted. *From:* memory book-award-visual-parked. **Held by:** eye

## Motion

- Motion is purposeful only: 150 to 250ms transitions, bloom on unlock under 1.2s and skippable. *From:* README. **Held by:** review
- Respect reduced motion: jump instead of smooth scroll, fade instead of slide, no travel or parallax, a still hero. *From:* README, DECISIONS. **Held by:** review
- Anything that moves for more than 5 seconds has a Pause button and stops when the tab is hidden. *Why:* WCAG 2.2.2. *From:* DECISIONS. **Held by:** review
- The home hero: slow push toward the focus and a crossfade every 9 seconds; don't restyle it. *From:* DECISIONS, memory homepage-hero-prime. **Held by:** eye
- Progress fills left to right over 500ms; nothing pops. *From:* DECISIONS. **Held by:** review
- Chapter changes feel instant (the next and previous are prefetched). *From:* DECISIONS (Rob). **Held by:** check (`check:speed`)

## Words on screen

- Writing rules are in docs/STYLE_GUIDE.md; these are the ones that show in the interface.
- Warm, plain, sentence case; no hype, no exclamation marks in UI, no emoji. *From:* README. **Held by:** review
- Never scold: "Not quite", never "Wrong", "Failed" or "Incorrect"; a broken streak is "Welcome back". *From:* STYLE_GUIDE. **Held by:** review
- Dates are BC and AD, never BCE or CE. *From:* STYLE_GUIDE. **Held by:** check (`npm run validate`, in content)
- A path's parts are "steps" ("Step 3 of 16"), not sessions. *From:* DECISIONS (Rob). **Held by:** review
- Era overview pages are "era front doors", never "deep dive". *From:* memory era-front-doors. **Held by:** review
- Hard chapters get one plain line above the text, never "trigger warning" and never advice to skip. *From:* DECISIONS, memory hard-passages. **Held by:** review
- AI voices are labelled "AI voice" wherever they are picked. *From:* DECISIONS (Rob). **Held by:** review
- Book page buttons name the idea: "First idea: <title>", "Next idea: <title>". *From:* DECISIONS. **Held by:** review

## Sources read

docs/design-system/README.md, tokens.json, LOGOS.md; docs/STYLE_GUIDE.md; docs/DECISIONS.md (all of it); src/lib/ui.ts; status.yaml's design items (approved mocks and ideas: deck, rolodex, home path card, book states, journey rethink, world, eyebrows, design-review-last-pass, tier-metals and the echoes and tooltip asks); Claude's memory for this repo (primary-button-filled, portrait-ring-not-fade, tooltips-portal-edge-aware, header-letterhead, finished-book-gilt, card-backs, book-award-visual-parked, bookmark-means-saved-page, path-passports, design-page-states, design-full-inventory, depicting-god, nudity-in-art, sketches-only-art, era-covers-wide, era-front-doors, hard-passages, speech-colour-later, homepage-hero-prime, world-section-rework, generated-art-page-current); the studio memory myrtle/feedback-imagery-frames.
