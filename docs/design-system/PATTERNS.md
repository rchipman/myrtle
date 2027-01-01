# Myrtle patterns

For each job on screen, the component that already does it. Read this before any UI work, after [RULES.md](RULES.md): if a job below fits, use its component, and a mock's option A is always that reuse. Where a new design is needed, its notes say first why the reuse falls short.

Every exported component under `src/components/shell`, `progress` and `myrtle` has a line in [Every component](#every-component); `npm run check:design` fails when one has none, so a new component lands with its line. /tfl/design-system renders the jobs below as its Patterns section, each linked to its live specimen there.

Each job line: **the job**, what does it and in which file (under `src/components/`), `Pages:` where readers meet it, `Specimen:` its section on /tfl/design-system.

## Jobs

### Progress objects

- **A progress object in a focus top bar**: `DonutBadge` (progress/deck-button.tsx), a small thing beside My Journey wearing a gilt donut of how much is done. A tap lifts the thing itself open in the middle of the screen, never a new panel: the deck (`DeckButton`, opens the `Spread` of progress/deck-shelf.tsx), the book (`BookButton`, opens `JourneyBook`, which lifts with `LiftBook` from passport/passport-modal.tsx onto `OpeningBook`), the passport (`PathPassportButton` in path/, opens `MiniPassport`). A new progress object is a DonutBadge that opens with LiftBook. Pages: /bible/[book]/[chapter], /path/[session], /paths/[path]. Specimen: #celebrations.
- **How far along, as a bar**: `ProgressBar` (myrtle/progress-bar.tsx), xs to lg, ink for how far through, gilt for the way to an award; `MetaBar` (myrtle/meta-bar.tsx) is the hairline under a count caption; `Meter` (myrtle/book-progress.tsx) on a book's spine. Pages: everywhere. Specimen: #progress.
- **How far along, on a thing the reader presses**: `Poppable` and `Popover` (progress/progress-pop.tsx), a card, spine or passport that opens a small card of how far and where to pick up. Pages: /journey. Specimen: #journey-page.
- **A book's chapters, read or not**: `JourneyBook` (progress/journey-book.tsx), the leather book that lifts and opens on `OpenBook` pages, each chapter marked read, quizzed and reflected. Pages: /journey, /bible/[book]/[chapter]. Specimen: #books.
- **Where the reader stands on a page**: `BookProgressLine` (progress/reading.tsx) and `IdeaStatus` (progress/finished-ideas.tsx, a quiz score only), one caption line; a finished idea's row takes `FinishedTick`, `FinishedWord` and `OnePageLink` instead; `ReadMark` for a read tick. Pages: /read/[book], /read/[book]/[idea]. Specimen: #book-page.

### Modals and sheets

- **A modal over the page, for something the reader owns**: `ModalDim` and `ModalClose` (progress/modal-chrome.tsx), the deck modal's chrome, worn by every My Journey modal; `LiftShell` (progress/lift-shell.tsx) when the thing lifts from where it lies on the page. Pages: /journey, /bible/[book]/[chapter], path steps. Specimen: #celebrations.
- **More detail beside the reading**: the `SHEET` recipe (src/lib/ui.ts), a bottom sheet on a phone, with `SHEET_SIDE` for the right slide-out from 64rem: `SourcesSheet` (myrtle/sources-sheet.tsx), `LookItUp` (progress/look-it-up.tsx), `ReadingSettingsSheet` (myrtle/reading-settings.tsx). Pages: /read/[book]/open/[idea], /path/[session], /journey/review. Specimen: #aa.
- **A picture seen whole**: `PictureLightbox` (myrtle/picture-lightbox.tsx), a round expand button opening the picture on `MODAL_BACKDROP` with its credit. Pages: every page with an outside picture. Specimen: #glossary-pages.
- **A hover card beside a chip**: `ChipHoverCard` (myrtle/chip-hover-card.tsx), placed by `placeBeside` (myrtle/edge-aware.tsx); a tap opens a bottom sheet. Mentions, Then & Now and dates all open through it. Pages: every reading page. Specimen: #hover-cards.
- **A tooltip**: `Tip` and `TipLayer` (myrtle/tip.tsx), the one `data-tip` tooltip, in a portal; never `title`. Pages: everywhere. Specimen: #tooltips.
- **What the narration includes, on a path's first slide**: `NarrationOptionsPanel` (path/narration-options-panel.tsx), a flat `Disclosure` holding the Settings Narration switches; open for a reader's first path, one quiet line after. Read the questions also stands alone under a stop's first voiced question (`ReadQuestionsSwitch`). Pages: /path/[session]. Specimen: #small.
- **Something folded away**: `Disclosure` (myrtle/disclosure.tsx), a native details and summary with a turning chevron (Go deeper, How do we know?). Pages: /deep-dives/[id], /path/[session], /four-gospels. Specimen: #small.
- **A deep dive's magazine inserts**: `DiveInsertView` (deep-dive/dive-inserts.tsx), a picture (wide or beside the text), a pull quote, a Did you know, a primary-source block, a gallery; `DiveDating` and `DiveTree` (deep-dive/dive-interactive.tsx), a date line you tap through and a family tree that opens. Set among a section's paragraphs by `after`; from 1280 wide a Did you know sits in the margin out of the flow, and `MarginNotes` (deep-dive/margin-notes.tsx) moves one down when the note before it runs on. Pages: /deep-dives/[id]/[sitting]. Specimen: #deep-dive-pages.
- **Jump to a chapter or a book**: the Chapters sheet (bible/chapter-jump.tsx) and `BookJump` (myrtle/book-jump.tsx), one sheet on a book page and in the reader. Pages: /read/[book], /bible/[book]/[chapter]. Specimen: #jumps.

### Celebrations and notices

- **A big win**: `Celebrations` (progress/celebration.tsx) plays the one due: `BookCelebration`, `DeckCelebration`, `CardCelebration`, `PassportCelebration`, `StepStampCelebration`, `AwardLift`, each inside `LiftShell`: the thing rises, takes its mark, is set back. An earned card always gets `CardCelebration`, once: at a Path stop's Check, or at the end of its idea's deck through `useCardMoment` (progress/use-card-moment.tsx). Pages: the reader, path steps, /read/[book]/open/[idea], /journey. Specimen: #celebrations.
- **A quiet note**: `NoteToast` (progress/celebration.tsx) on `PANEL_FLOATING`, 6 seconds with a timer bar, closed by `CloseButton`; never a dialog. Pages: everywhere. Specimen: #toasts.
- **An inline note on the page**: `PANEL_INSET` (src/lib/ui.ts) with `CloseButton` when it can be dismissed. Pages: everywhere. Specimen: #panels.
- **Gold that shines**: `FoilSheen` (progress/foil-sheen.tsx), the last child of anything gilt and earned. Pages: /journey. Specimen: #awards.

### Cards

- **A key idea's card**: `DeckCard` (progress/deck-card.tsx), face up once collected, face down (`CardBack`, myrtle/card-back.tsx) until then; never a greyed face. Pages: /journey, /read/[book]/open/[idea], path steps, the reader. Specimen: #cards.
- **A key idea read a page at a time**: `IdeaCardFlow` (myrtle/idea-card-flow.tsx) inside `FocusCard` (myrtle/focus-card.tsx), each page an `IdeaPage` (myrtle/idea-page-parts.tsx): the idea, its verses in one `QuoteStack plain`, the invitation to read the chapter (`ChapterInvitation`, myrtle/read-it-in-scripture.tsx), its sources; then the slide it ends on (myrtle/idea-deck-end.tsx): `ForkSlide`, the two ways on, with the card's celebration over it the first time; `SkippedSlide` while pages are unread; `DonePage` after the questions that level the card up. The invitation and the end slides share one layout, `DeckInvitation` (myrtle/idea-page-parts.tsx): a mark, a title and a line in the middle, one filled button, the rest quiet links; the order of the pages is `deckPlaces` (lib/idea-deck.ts). Pages: /read/[book]/open/[idea]. Specimen: #key-ideas.
- **A card that opens a page**: `CARD_LINK` (src/lib/ui.ts), ending in "Open →" or a named action. Pages: home, /read, /paths. Specimen: #panels.
- **A box of content**: `PANEL_RAISED`, `PANEL_INSET` or `PANEL_FLOATING` (src/lib/ui.ts), titled by `PANEL_HEADING`. Pages: everywhere. Specimen: #panels.
- **A book, as the reader's own**: `BookCover` (progress/journey-row.tsx) in its `CoverFrame` with `FitTitle`; fanned three at a time by `CoverFan` (myrtle/cover-fan.tsx). Pages: /journey, home. Specimen: #book-covers.
- **A book's deck lying closed**: `DeckShelf` and `Spread` (progress/deck-shelf.tsx). Pages: /journey, era pages. Specimen: #decks.
- **A path to choose**: `PathChoiceCard` (path/path-choice-card.tsx): its picture or slot, the meta line (what it follows, its minutes, and a muted headphones "Narrated" once every stop is voiced, from `pathNarrated` in src/lib/content/stop-narration.ts), title, summary, award, progress and passport. Pages: /paths, /read. Specimen: #library.

### Path stops

- **A path, stop by stop**: `PathBoard` (path/path-board.tsx), each stop a `StepStamp` (path/step-stamp.tsx) in a frame from the award family. Pages: /path, /paths/[path]. Specimen: #path-board.
- **One step of a path**: `SessionSteps` (path/session-steps.tsx) inside `FocusCard`, its sources in `SourcesSheet`, its parts in order in `StopPartsAside` and `StopPartsSheet` (path/stop-parts.tsx), a reading's slide `ReadingSlide` (myrtle/reading-slide.tsx). Pages: /path/[session]. Specimen: #path-step.
- **A stop's stamp and what it still needs**: `StampSlide` (path/stamp-slide.tsx), the slide after Reflect: the stamp inside a `ReadRing` of one mark a slide, the unread ones (`UnreadList`, both path/read-ring.tsx) listed under a button back to the first. An idea's deck with pages skipped ends the same way, its card face down (`DeckBack`) in the ring. Pages: /path/[session], /read/[book]/open/[idea]. Specimen: #path-step.
- **Moving to the next stop**: the last slide's `GoOnButton` (path/go-on.tsx) opens the board (`PathJourney`) under the deck, which slides off it once it is drawn as the `Letterbox` bars grow in (path/letterbox.tsx); the board fills the window, travels the marker, and the next deck slides up over it (src/lib/path-travel.ts carries the hand-off, src/lib/held-page.ts keeps the page being left on screen). Pages: /path/[session], /paths/[path]. Specimen: #path-step.
- **Where a stop goes next**: `WhereNext` (path/where-next.tsx), the last slide of a road stop that has a side stop: a borderless picture where there is one (none otherwise), kicker, title and action for each side stop and the road on. Pages: /path/[session]. Specimen: #path-step.
- **Words said aloud that the slide doesn't show**: `NarrationCaption` (path/narration-caption.tsx), the Atlas watch mode's foot letterbox (`.atlas-cinema-bar`, `.atlas-cinema-line`, `.atlas-cinema-word`) risen over the foot of a Path stop read aloud, each word lit as it is heard; `StopNarrator` (path/stop-narrator.tsx) is its clock. Pages: /path/[session]. Specimen: #path-step.
- **A picture described aloud**: `NarratedPicture` (path/narrated-picture.tsx), the slide's picture full screen on black with `NarrationCaption` over its foot while its part is told, sliding away at the part's end (`.narr-art`, globals.css); `StopNarrator` opens and closes it. Pages: /path/[session]. Specimen: #path-step.
- **A deep dive as a weaving**: `DiveWeaving` (deep-dive/dive-weaving.tsx), the loom that gains a band per sitting finished; `DiveWeavingPanel` beside a dive's sittings, `WeavingShelf` (deep-dive/weaving-shelf.tsx) on My Journey. Where the reader stands comes from `weavingStanding` (src/lib/progress/weaving.ts); the signs and dyes from src/lib/weaving.ts. Pages: /deep-dives/[id], /journey. Specimen: #weavings.
- **A path as a passport**: the passport `Cover` (passport/flip-passport.tsx), `PassportCard` (progress/journey-row.tsx) on My Journey. Pages: /journey, /paths. Specimen: #passports.

### Sources and evidence

- **A cite in the text**: `Footnote` and `Cited` (myrtle/footnote.tsx), ink numbers in the UI face; a run of three or more reads as one 7–12. Pages: every page with sources. Specimen: #dos.
- **The sources a page rests on**: `SourcesList` (myrtle/sources-list.tsx), the list that ends every page; `IdeaSourcesPage` (myrtle/idea-sources-page.tsx) as the card reader's last page; `SourcesBrowser` (myrtle/sources-browser.tsx) on /sources. Pages: every page with sources. Specimen: #chips.
- **How sure we are**: `CertaintyBadge` (myrtle/certainty-badge.tsx), icon, label and border by level, never colour; `ClaimLine` (myrtle/claim-line.tsx) for one claim with its badge and passage. Pages: idea pages, glossary, deep dives. Specimen: #chips.
- **Scripture quoted**: `QuoteBlock`, the one way to show Scripture, a whole passage in Where to read included (`PassageReader` wraps it) (myrtle/quote-block.tsx) under a `VerseRule` (myrtle/verse-rule.tsx) with the open book; its reference, Listen and translation sit above a long quote or a set and below a short one, decided by `quoteCaption` (lib/quote-caption.ts); words from outside the Bible are a `WorkQuoteBlock` (myrtle/work-quote.tsx), never the open book. Pages: every reading page. Specimen: #quotes.
- **The four Gospels side by side**: `Accounts`, `Views` and `HowWeKnow` (gospels/gospel-accounts.tsx), four columns that stack on a phone, then each explanation with who holds it. Pages: /four-gospels, /four-gospels/[question]. Specimen: #gospel-pages.

- **Myrtle's words around a chapter**: `ChapterRefresher` above the Bible text, a closed flat `Disclosure` with the previous chapter's summary; `ChapterAround` below it: In short (the chapter's own two sentences), the names we have written about as chips and up to three key ideas as cards (bible/chapter-in-short.tsx). Pages: /bible/[book]/[chapter]. Specimen: #gospel-pages.

### Names in the text

- **A name the reader can look up**: `GlossChip` (myrtle/gloss-chip.tsx) in the reader, `MentionChip` (myrtle/mention-chip.tsx) in idea prose, `EntityChip` (myrtle/entity-chip.tsx) in a row of tags. Pages: every reading page. Specimen: #chips.
- **A date or a measure, then and now**: `DateChip` (myrtle/date-chip.tsx) and `ThenNowChip` (myrtle/then-now-chip.tsx). Pages: every reading page. Specimen: #hover-cards.
- **How to say a name**: `SayName` and `OriginalName` (myrtle/say-name.tsx). Pages: /glossary/[key]. Specimen: #glossary-pages.

### Art frames

- **A person's face**: `Portrait` (myrtle/portrait.tsx), always with its ring; `GodMark` (myrtle/god-mark.tsx) for God, and `DivineSeal` (myrtle/divine-seal.tsx) on God's and Jesus's. Pages: everywhere. Specimen: #portraits.
- **A theme or a story's medallion**: `ThemeMedallion` (myrtle/theme-medallion.tsx), `RoundPic` (myrtle/round-pic.tsx). Pages: /read, /read/[book]. Specimen: #portraits.
- **Myrtle's painted scene**: `SceneVignette` (myrtle/scene.tsx), the brushed rectangle that fades into the page, with `SceneCaption`. Pages: home, the reader, path steps. Specimen: #scenes.
- **A picture from outside**: `OutsidePicture` with `PictureCredit` (myrtle/outside-picture.tsx), rounded, credited under it, with the lightbox button. Pages: deep dives, glossary, path steps. Specimen: #glossary-pages.
- **A faint sketch behind a heading or beside a page**: `EraSketch` (myrtle/era-sketch.tsx) behind a heading, `SideSketch` (myrtle/side-sketch.tsx) beside a page, `TestBackdrop` (progress/test-parts.tsx) on tests. Pages: /support, /sources, tests, toasts. Specimen: #side-sketch.
- **No picture yet**: nothing, and the layout closes up (idea-page-no-empty-slot): `PortraitPlaceholder` (myrtle/portrait.tsx) shows its kind's faceless stand-in medallion or nothing, and `BookCover` (myrtle/book-cover.tsx) and the idea, dive and path pictures draw nothing; the hatched fill is only for a picture that is there but hidden (AI art off, a failed load). Pages: wherever art is missing. Specimen: #dropcaps.

### Empty and loading states

- **Waiting for a page**: its page type's skeleton (`ArticleSkeleton`, `IndexSkeleton`, `ChapterSkeleton`, `FlowSkeleton`, `MapSkeleton`, `JourneySkeleton`, `HomeSkeleton`; a Path stop `StopSkeleton`, a key idea `IdeaSkeleton` and the Path board `BoardSkeleton`, each the shape of its page at 390 and 1280, full screen, with the frame drawn for real (the way out, the names the link knows, the journey badge, the bar's empty track, the card and its rules) and only the contents waiting: a painted scene as faint hills, a museum picture as a plain rounded frame, medallions ringed, and one darker shape where the main button lands; myrtle/skeletons.tsx), built from the atoms in myrtle/skeleton.tsx. Pages: every followed link that is still loading, through `NavSkeleton` (myrtle/nav-skeleton.tsx; no route has a loading.tsx, so the page is in its first HTML). Specimen: #skeletons.
- **Waiting for a picture**: `SkPicture` (myrtle/skeleton.tsx), right before the picture inside its frame; it goes once the picture has loaded or failed. Pages: dives, event sheets, chapter panels and Path slides, through `DiveArtFigure` and `OutsidePicture`. Specimen: #skeletons.
- **Waiting for the reader's progress**: `Loading` (myrtle/loading.tsx), the one loading line. Pages: /journey and progress panels. Specimen: #small.
- **Nothing here**: `LostPage` (shell/lost-page.tsx) for a page that is gone; an empty list says so in one muted line with the way to fill it, in the panel it would fill. Pages: 404, empty lists. Specimen: #shell.
- **The media host is down, blocked or capped**: a picture that won't load becomes the hatched "picture to come" slot, as with AI art off (`img[data-failed]`, from the boot script in lib/media.ts and `MediaFailSoft`, shell/media-fail-soft.tsx); listening rests: controls for audio Myrtle serves itself carry `data-listen` and hide, and `ListeningResting` (myrtle/listening-resting.tsx) says "Listening is resting" in their place, an inset note on a page, words only in a Path step's foot bar. Pages: every page, when the host fails. Specimen: #small.

### Controls

- **An action**: `Button` or `ButtonLink` (myrtle/button.tsx), sm to lg or quiet; a lone action is filled. Pages: everywhere. Specimen: #buttons.
- **Close or dismiss**: `CloseButton` (myrtle/close-button.tsx), sm or md. Pages: everywhere. Specimen: #close.
- **One choice that is always set**: `Segmented` (myrtle/segmented.tsx); in settings, a `ChoiceRow` (myrtle/reading-settings.tsx). Pages: settings, the Atlas, the reader. Specimen: #switches.
- **A filter or layer, on or off**: `FilterPill` (myrtle/filter-pill.tsx); a setting that is on or off is a `SwitchButton` (myrtle/reading-settings.tsx). Pages: /glossary, /sources, the Atlas. Specimen: #filters.
- **Sound levels, mute, what plays**: the one controller, `useSound` and its actions (lib/sound/controller.ts); a page's own controls (`SoundMix`, bible/sound-mix.tsx) are views of it and register with `useOwnControls`; everywhere else `SoundWidget` (shell/sound-widget.tsx), which carries a page's beds on when it leaves and is the Path board's only sound control. Whether a Path plays its own sound or the reader's pick is `PathsSoundSwitch` (bible/sound-mix.tsx), in both. What a reader can pick for the music and the scene, and which is chosen, is `useSoundChoices` (bible/sound-choices.ts): pills in the widget, and with the Path's sound off a list behind each row's chevron in a step's `SoundMix`. Pages: the reader, the mini reader, Path stops, quotes, every page with sound playing. Specimen: #reading-mode.
- **A text link**: `Link` (myrtle/link.tsx) with `link-underline`. Pages: everywhere. Specimen: #small.
- **A draft mark**: `DraftBadge` (myrtle/draft-badge.tsx), the `BADGE` pill. Pages: wherever content ships as a draft. Specimen: #small.

### Headings and the frame

- **A section title**: `SectionHeading` (myrtle/section-heading.tsx) over a `KICKER`; inside a panel `PANEL_HEADING`. Pages: book and era pages. Specimen: #headings.
- **Jump between a page's sections**: `SectionNav` (myrtle/section-nav.tsx) on book and era pages, `SettingsNav` (myrtle/settings-nav.tsx) on Settings. Pages: /read/[book], /eras/[era], /journey/settings. Specimen: #book-page.
- **Sign in, sign out, delete an account**: `AccountPanel` (account/account-panel.tsx), the band across the top of Settings, shown only while accounts are on (src/lib/account/flag.ts); the reader's medallion and what an account does, then a filled Continue with Google, any other service outlined under it (`shownServices` in src/lib/account/service.ts hides one in a line), an "or" rule and an email-link field; signed in, Sign out, and Delete my account in its own row, which asks in place in a `PANEL_INSET`. The progress file is its foot, two quiet links. Pages: /journey/settings. Specimen: #account.
- **An invite to sign in**: `InviteOpenNote` and `InviteClosedNote` (account/invite-note.tsx), a PANEL_INSET note with a ticket in the Account band, only after an invite link was opened on this browser (account-invite-codes, mock A); open, it sits under the band's words and the sign-in buttons stay; used up, ended or unknown, it says so in place of them, with an Invite code field built like the email-link field. Pages: /journey/settings. Specimen: #account.
- **Tell a new level, once**: `LevelUp` (journey/levels-header.tsx), a `PANEL_RAISED` row under the reader's name with the level and place, its new portraits at 44px and Keep my portrait as a `QUIET_LINK`; the account offer waits until it is answered. Review state level-up. Pages: /journey. Specimen: #journey-header.
- **Offer once to save progress to an account**: `SaveOffer` in the My Journey hub (journey-view.tsx), a `PANEL_INSET` note under the reader's name with the Settings row's medallion, a quiet Not now and Sign in as an underlined link to Settings' Account band; never a toast, a dialog or in the reader. Shown by `shouldOfferAccount` (src/lib/account/offer.ts); review state account-offer, with accounts on. Pages: /journey. Specimen: #journey-page.
- **Read to a plan**: `ReadingPlan` (progress/reading-plan.tsx), one `PANEL_RAISED` above the Cards row on My Journey, shown only while accounts are on (reading-plans-page, mock C): choose, set up (`#plan-nt` and its like in the address, so Back works), then today's reading, where the next chapter is the page's one filled action. After two days or more away it says Welcome back with two ways on, never a count of days missed (reading-plans-catch-up). Change plan (`#plan-change`) sets a new last day, pauses or ends it, and End plan asks first in the panel. Remind me in my calendar, a `SwitchButton` row last in the set-up and in Change plan, off until tapped, opens a time and turns the button into Start and download, or Save and download, which also gives the plan as a calendar file, made in the browser (reading-plans-calendar, src/lib/progress/plan-calendar.ts). A paused plan is one quiet block whose Carry on is outlined while Continue reading or Review leads the page, and filled when neither is there. Its words and lengths are src/lib/progress/plan-words.ts. Review states plan-choose, plan-setup, plan-today, plan-back, plan-change, plan-paused. Pages: /journey. Specimen: #reading-plan.
- **The site's frame**: `SiteHeader`, `StoryRibbon`, `SiteFooter` (shell/); on a focus page `FocusBar` (shell/focus-bar.tsx) with `FocusJourneyBadge`. Pages: everywhere. Specimen: #shell.
- **Back to the top of a long page**: `BackToTop` (shell/back-to-top.tsx). Pages: every long page. Specimen: #back-to-top.

### Maps

- **A place on a small map**: `PlaceMap` (myrtle/place-map.tsx); on a sheet, `SheetAtlas` (myrtle/sheet-atlas.tsx). Pages: /glossary/[key], the reader. Specimen: #glossary-pages.
- **A world event's mark**: `EventMark` (myrtle/event-type-icon.tsx), the same on every map, sheet and date card. Pages: the Atlas, era pages, sheets. Specimen: #elsewhere.

## Every component

One line per file: its components, then the job. A component used for a job above is listed there too.

### shell

- `shell/back-to-top.tsx`: `BackToTop`. Back to top, on every long page.
- `shell/breadcrumb.tsx`: `Breadcrumb`. A plain trail back up the Read hierarchy; the last item is the current page. The timeline, era and Four Gospels pages take theirs from `src/lib/timeline-trail.ts`, which gives Google the same one.
- `shell/came-from.tsx`: `CameFromRecorder`. Records where a page was opened from, so its close button goes back there. Nothing to see.
- `shell/escape-to.tsx`: `EscapeTo`. In focus mode, Escape goes where the top bar's X goes. Nothing to see.
- `shell/focus-bar.tsx`: `FocusBar`. The focus-mode top bar: a way out, the page's progress, My Journey.
- `shell/journey-badge.tsx`: `JourneyBadge`, `JourneyDataProvider`, `FocusJourneyBadge`. My Journey on every top bar: portrait, title, level ring; opens the journey menu.
- `shell/journey-menu.tsx`: `JourneyMenuPanel`. What opens from the My Journey badge: where you stand, pick up, the most-used settings.
- `shell/lost-page.tsx`: `LostPage`. The 404 page's body: what happened and three ways back.
- `shell/media-fail-soft.tsx`: `MediaFailSoft`. Marks the pictures that failed before hydration, so they show the picture-to-come slot. Nothing to see.
- `shell/nav-links.tsx`: `NavLinks`. The four doors in the header, quiet links with icons.
- `shell/site-footer.tsx`: `SiteFooter`. The footer, two rows by importance.
- `shell/site-header.tsx`: `SiteHeader`. The site header: letterhead, doors, My Journey.
- `shell/sound-widget.tsx`: `SoundWidget`. The corner sound widget: a pill naming what plays, opening a panel (a bottom sheet on a phone) with one mute, the music and the scene's levels and soundscapes.
- `shell/story-ribbon.tsx`: `StoryRibbon`. The grand story's thin breadcrumb on every page, the reader's place marked.

### progress

- `progress/all-marks.tsx`: `AllMarks`. My Journey's notes and highlights, book by book.
- `progress/award-badge.tsx`: `AwardBadge`. The award stamp for habits, in four tiers.
- `progress/award-lifts.tsx`: `AwardLift`. Plays an award's celebration where it is earned, then marks it seen.
- `progress/bible-awards.tsx`: `BibleAwards`. The Awards page's Bible panel: hardest first, a row of five tiers for the whole Bible, then for each testament, with a stamp for each of its sections under it, then The Whole Story's seven arcs, one stamp each. Its rows and count come from `biblePanel` (bible-panel.ts). `hideUnearned` leaves only what is earned.
- `progress/book-button.tsx`: `BookButton`. The book being read as a progress object in the reader's top bar; opens the book.
- `progress/book-celebration.tsx`: `BookCelebration`. The celebration when a book is won: stamp or seal pressed in.
- `progress/book-open.tsx`: `OpenBook`, `OpeningBook`. A book opened on its chapters; OpeningBook lifts it open with LiftBook.
- `progress/card-celebration.tsx`: `CardCelebration`. The moment a card is earned.
- `progress/card-face.tsx`: `FixedFace`. A key-idea card's face at one fixed size, to flip with its back.
- `progress/celebration.tsx`: `Celebrations`, `ToastPreview`, `NoteToast`. Loads and plays the celebration due; the quiet note toast.
- `progress/chapter-check.tsx`: `ChapterCheck`. A chapter's questions, one at a time (gating in Scholar).
- `progress/collectible-card.tsx`: `CollectibleCard`. The key-idea card under its older name: DeckCard face up or down.
- `progress/count-open.tsx`: `CountOpen`. Counts a page's opening for the usage awards. Nothing to see.
- `progress/deck-button.tsx`: `DonutBadge`, `DeckButton`. The progress object's gilt donut; the little deck that opens its spread.
- `progress/deck-card.tsx`: `DeckCard`, `DeckBack`. A key-idea card, the one card everywhere; its deck's back alone, for a card not yet earned.
- `progress/deck-celebration.tsx`: `DeckCelebration`. The celebration when a deck is complete.
- `progress/deck-sets.tsx`: `DeckSets`. The Awards page's Decks panel: all 66 decks by level, then each testament's (`deckAwards`, src/lib/progress/deck-awards.ts), with a set of decks for each of its sections, drawn as cards fanned face down, never a stamp. Its rows share the Bible panel's classes (award-row.ts); its rule is `deckSets` (src/lib/progress/deck-sets.ts). `hideUnearned` leaves only what is earned.
- `progress/deck-shelf.tsx`: `Spread`, `DeckShelf`. A deck opened into a hand; a book's deck lying closed.
- `progress/foil-sheen.tsx`: `FoilSheen`. A foil card's sheen on anything gilt.
- `myrtle/print-page.tsx`: `PrintButton`, `PrintInParchment`. Prints this page in the light palette, its folds open (/groups, idea pages).
- `myrtle/page-code.tsx`: `PageCode`. The QR code to a page, on paper only (/groups, idea pages).
- `myrtle/idea-print.tsx`: `PrintedRunningLine`, `PrintedSources`, `PrintedQuestions`, `PrintedFoot`. What an idea page says only on paper: its name on later sheets, sources in full, questions with a circle by each choice, the answers beside the code.
- `progress/hub-medallion.tsx`: `HubMedallion`. The small round sketch leading a My Journey row or panel, its icon with the AI art off.
- `progress/idea-start.tsx`: `IdeaStart`. The idea page's call to begin, or to pick up, with Print beside it.
- `progress/journal-parts.tsx`: `JournalReflections`, `JournalQuestions`. The journal's reflections and answered questions.
- `progress/journey-book.tsx`: `JourneyBook`. A book as the reader's own: leather cover that lifts and opens on its chapters.
- `progress/journey-row.tsx`: `Glance`, `CoverFrame`, `FitTitle`, `BookCover`, `ShelfBar`, `PassportCard`, `DeckCard`. My Journey's row: fans of decks, book covers and passports, each cover's framing and fitted title.
- `progress/lift-shell.tsx`: `LiftShell`. The frame every celebration shares: dim, lift, play, set back.
- `progress/look-it-up.tsx`: `LookItUp`. A pane of notes, highlights and the Bible during a review.
- `progress/marks.tsx`: `CardMark`, `BookEmblem`. A collected card's corner mark; a book's round emblem.
- `progress/modal-chrome.tsx`: `ModalDim`, `ModalClose`. The one chrome of every My Journey modal.
- `progress/reading-plan.tsx`: `ReadingPlan`, `PlanSkeleton`, `PlanFailed`. My Journey's reading plan: choose, set up, today, welcome back, change, paused; its shape while it loads, and what it says when it can't.
- `progress/weaving-celebration.tsx`: `WeavingCelebration`. The celebration when a deep dive's last sitting is finished: the last band weaves in and the cloth comes off its loom. `deep-dive/use-weaving-moment.ts` says when it, or a band on the loom, plays.
- `progress/passport-celebration.tsx`: `PassportCelebration`. The celebration when a path is walked.
- `progress/progress-pop.tsx`: `Poppable`, `Popover`. A thing that opens its progress when pressed.
- `progress/quiz.tsx`: `QuestionCard`, `Quiz`, `Nudge`. Questions one at a time, answered by tap or number key; with `retry` (Paths, dives) a miss is a `Nudge` and another try, never the answer.
- `progress/question-voices.tsx`: `QuestionVoicesProvider`. Hands a page's question clips to its cards; the reading is lib/question-reader.ts.
- `progress/finished-ideas.tsx`: `FinishedIdeas`, `FinishedTick`, `FinishedWord`, `OnePageLink`, `IdeaStatus`. Where the reader stands on each idea in a book's list: finished (its card held), its quiz score if tried, or nothing.
- `progress/reading.tsx`: `ViewRecorder`, `ReadTracker`, `ReadMark`, `BookProgressLine`. Records reading; the read tick and the progress captions.
- `progress/saved-echoes.tsx`: `SavedEchoes`. The journal's saved echoes with the reader's notes.
- `progress/step-stamp-celebration.tsx`: `StepStampCelebration`. One step's stamp pressed into the passport.
- `progress/test-sitting.tsx`: `TestIntro`, `TestSitting`, `TestResult`. A test's three screens, the same for a book's, a path's and a testament's: its name and what opens it, the questions one at a time, how it went.
- `progress/testament-test.tsx`: `TestamentTest`. The Old or New Testament's test: 25 questions from its chapter quizzes, for a Scholar with a seal on every book of it.
- `progress/testament-test-page.tsx`: `TestamentTestPage`. A testament's test page, over the sketch of the book the testament opens with.
- `progress/test-parts.tsx`: `TestBackdrop`, `TestTally`, `TierStanding`. A test's faint backdrop, its tally and the tier it stands at.
- `progress/tier-mark.tsx`: `WonDiamonds`, `TierMark`, `TierLine`. A tier's diamonds on their short line, off a cover: the Awards page, the wreath's gap and a test's standing.
- `progress/usage-awards.tsx`: `UsageAwards`. The awards for using Myrtle: streaks, listening, notes. `hideUnearned` leaves only what is earned.

### myrtle

- `myrtle/antique-chart.tsx`: `AntiqueChart`. An engraved sea chart drawn behind a map's window.
- `myrtle/around-this-time.tsx`: `AroundThisTime`. The date card's one event from elsewhere, and Another.
- `myrtle/art-settings.tsx`: `ArtSettingsControls`. The art settings on the Settings page.
- `myrtle/art-swap.tsx`: `ArtSwap`. Swaps a picture tagged nudity for its swap when the reader hides them. Nothing of its own to see.
- `myrtle/book-cover.tsx`: `BookCover`. A book's cover picture as a small framed thumbnail; nothing until it has one.
- `myrtle/book-credits.tsx`: `BookCredits`. A book page's picture credits at its foot.
- `myrtle/book-jump.tsx`: `BookJump`. A book overview's two ways in: chapters and key ideas.
- `myrtle/book-progress.tsx`: `Meter`, `Jump`. A book's progress pieces on the spine card and the desk.
- `myrtle/book-stamp.tsx`: `BookStamp`, `WaxSeal`, `BookAward`. A book's Explorer stamp and Scholar seal.
- `myrtle/bookshelf.tsx`: `Bookshelf`. The Read shelf: 66 spines that slide up and open.
- `myrtle/brand.tsx`: `Flower`, `SprigPaths`, `MyrtleMarkSmall`, `Letterhead`, `Lockup`. The brand marks, drawn inline in the theme's colours.
- `myrtle/button.tsx`: `ButtonLink`, `Button`. The one pill button, as a link or a button.
- `myrtle/card-back.tsx`: `CardBack`. A key-idea card from the back: painting, gilt frame, flower in glass.
- `myrtle/card-deck.tsx`: `CardDeck`. The frame around an idea's cards.
- `myrtle/open-cue.tsx`: `OpenCue`. The Open → a clickable card or row ends with.
- `myrtle/reading-slide.tsx`: `ReadingSlide`, `LeadIn`. A reading's slide on a narrated stop: its ref, the narrator's lead-in lit as said, the verse block.
- `myrtle/card-pages.tsx`: `CardPagesContext`, `PagePill`. In the card reader, a pill that turns to another page.
- `myrtle/certainty-badge.tsx`: `CertaintyBadge`. Certainty by icon, label and border.
- `myrtle/chapter-text.tsx`: `ChapterMentions`, `ChapterText`. A chapter's text with its names marked.
- `myrtle/chart-locator.tsx`: `ChartLocator`. A small locator chart: where a region sits.
- `myrtle/chart-rose.tsx`: `Rose`. A small engraved compass rose.
- `myrtle/chip-hover-card.tsx`: `ChipHoverCard`. The hover card beside a chip.
- `myrtle/chip-sheet.tsx`: `ChipSheet`. A chip's tap sheet, drawn on first open so its card is not in the page's HTML.
- `myrtle/claim-line.tsx`: `ClaimLine`. One claim with its certainty and passage.
- `myrtle/close-button.tsx`: `CloseButton`. The one X.
- `myrtle/cover-fan.tsx`: `CoverFan`. Up to three book covers fanned.
- `myrtle/date-cards.tsx`: `DateCards`. A date chip's hover card and sheet, drawn in the browser.
- `myrtle/date-chip.tsx`: `DateChip`, `DatedText`. A date in the prose with its Then & Now underline.
- `myrtle/deck.tsx`: `Deck`. A book's deck back, its painting or a monogram.
- `myrtle/disclosure.tsx`: `Disclosure`. The one fold: native details and summary; `row` for a list of questions, chevron at the end.
- `myrtle/divine-seal.tsx`: `DivineSeal`. The gold ring and flower on God's and Jesus's medallions.
- `myrtle/draft-badge.tsx`: `DraftBadge`. The one draft mark.
- `myrtle/drop-cap.tsx`: `DropCapParagraph`, `DropCapInitial`. Plain and illuminated drop caps.
- `myrtle/edge-aware.tsx`: `EdgeAware`, `Floating`. The one placement for what floats beside its opener; `Floating` portals a hover card (a map pin's, a trail dot's) and keeps it on screen.
- `myrtle/entity-chip.tsx`: `EntityChip`, `EntityRow`. A person, place, object or theme chip, alone or in a row.
- `myrtle/era-marks.tsx`: `EraMark`. Each era's line mark, for the card back's diamond.
- `myrtle/era-sketch.tsx`: `EraSketch`. An era's faint sketch behind a heading.
- `myrtle/event-sheet.tsx`: `EventSheetPage`. A world event's sheet: hero, five Ws, map.
- `myrtle/event-type-icon.tsx`: `EventTypeIcon`, `EventMark`. A world event's type icon and its map mark.
- `myrtle/filter-pill.tsx`: `FilterPill`. A filter or layer, on or off.
- `myrtle/focus-card.tsx`: `FocusCard`. The frame for an idea read as a card and a path step.
- `myrtle/focus-start.tsx`: `FocusStart`. The way back into focus mode from a book's overview.
- `myrtle/footnote.tsx`: `Footnote`, `Footnotes`, `Cited`. Cite numbers and runs, lighting their Sources rows.
- `myrtle/gloss-chip.tsx`: `GlossChip`. A marked word in the reader, when marks are on.
- `myrtle/glossary-browser.tsx`: `GlossaryBrowser`. The glossary list: search, filters, and a link per letter; on /reference, the Then & Now terms by group.
- `myrtle/glossary-letter-page.tsx`: `GlossaryLetterPage`. One letter of the glossary, with Next letter at its foot (/glossary is A).
- `myrtle/god-mark.tsx`: `GodMark`. God's mark where a person has a portrait: a hand from the clouds.
- `myrtle/growing-sprig.tsx`: `GrowingSprig`. The sprig that grows as a reward.
- `myrtle/hover-facts.tsx`: `HoverFacts`. The two or three facts a hover card lifts from a sheet.
- `myrtle/idea-card-flow.tsx`: `IdeaCardFlow`. A key idea read as one card, a page at a time.
- `myrtle/idea-deck-end.tsx`: `ForkSlide`, `SkippedSlide`, `DonePage`. The slides an idea's deck ends on: the two ways on, the pages still unread, the card after its questions.
- `myrtle/idea-cards.tsx`: `IdeaFurther`, `IdeaCards`, `CardPicture`. An idea's cards, its Go further and the framed picture a card sets its words round.
- `myrtle/idea-neighbour.tsx`: `IdeaNeighbour`. The previous or next idea at an idea page's foot.
- `myrtle/idea-page-parts.tsx`: `IdeaPage`, `DeckInvitation`, `PagePicture`. One page of an idea card, words first; a page that asks one thing, centered.
- `myrtle/idea-sources-page.tsx`: `IdeaSourcesPage`. The card reader's sources page.
- `myrtle/kofi-button.tsx`: `KofiButton`. The one way to tip.
- `myrtle/support-note.tsx`: `SupportNote`, `SupportLine` (its line alone, for the specimen). The one quiet "Enjoying Myrtle?" line, under the caption of a finished book's stamp or a walked path (rules in src/lib/support-note.ts).
- `myrtle/link.tsx`: `Link`. Myrtle's link, prefetching on intent.
- `myrtle/loading.tsx`: `Loading`. The one loading line.
- `myrtle/nav-skeleton.tsx`: `NavSkeleton`, `LinkPending`, `skeletonFor`. The page type's skeleton while a followed link loads.
- `myrtle/mark-glyph.tsx`: `MarkGlyph`, `HeldGlyph`, `HeldChip`. A marked name's glyph, held to its last word, and a chip held to the comma or full stop after it.
- `myrtle/mention-button.tsx`: `MentionEntries`, `MentionButton`. A name in the reader's prose that opens its panel entry.
- `myrtle/map-copy.tsx`: `MapCopy`. One mounted copy of a place map drawn once on the server, with its own mask id.
- `myrtle/mention-cards.tsx`: `MentionCards`. A name's hover card and sheet, drawn in the browser from its view.
- `myrtle/mention-chip.tsx`: `MentionChip`, `placeMap`. A name in idea prose with a dashed underline and hover card.
- `myrtle/mention-entry.tsx`: `MentionEntry`. A name's entry in the reader's side panel.
- `myrtle/fail-soft-image.tsx`: `FailSoftImage`. MediaImage's client half: next/image that marks itself when it can't load, so the picture-to-come slot shows. Nothing of its own to see.
- `myrtle/listening-resting.tsx`: `ListeningResting`. The quiet "Listening is resting" note where narration would be while the media host is down; hidden otherwise.
- `myrtle/media-image.tsx`: `MediaImage`, `getImageProps`. next/image with art read from the media host when one is set (media-to-r2); every picture imports Image from here. Nothing of its own to see.
- `myrtle/meta-bar.tsx`: `MetaBar`. The hairline under a count caption.
- `myrtle/mode-setting.tsx`: `ModeSetting`. Explorer or Scholar, on Settings.
- `myrtle/name-setting.tsx`: `NameSetting`. What Myrtle calls the reader.
- `myrtle/open-on-hash.tsx`: `OpenOnHash`. Opens the folds around a linked element. Nothing to see.
- `myrtle/ornament.tsx`: `Sprig`, `SprigDivider`, `RuledHeading`. The small sprig, a sprig divider and a ruled heading.
- `myrtle/outside-picture.tsx`: `OutsidePicture`, `PictureCredit`. An outside picture, rounded and credited.
- `myrtle/read-it-in-scripture.tsx`: `ReadItInScripture`, `ChapterInvitation`, `ReadItInScriptureButton`, `OtherPassages`. The button that opens the Bible reader at an idea's passage (in a Path, the Ruth pilot): as "Read Genesis 22" on an idea page, and on a page of its own after the verses in the idea's deck, which the reader leads back to (`ReturnFrame`), alone in a Path step footer's centre, and the passages after the first as reader links.
- `myrtle/passage-reader.tsx`: `PassageReader`. Read the full passage, inline, as a `QuoteBlock` (Listen, translation, gold words, notes, numbers, headings).
- `myrtle/picture-lightbox.tsx`: `PictureLightbox`. A picture expanded to the whole screen.
- `myrtle/place-map.tsx`: `PlaceMap`. A small map of a place in its era.
- `myrtle/play-ring.tsx`: `PlayRing`, `PlayButton`. A player's play button in the ring of how far it has gone, between back and on chevrons: Read's docked controls, and a Path stop's narration.
- `myrtle/question-player.tsx`: `QuestionPlayer`. The ring and sound menu in an idea deck's foot bar, on its voiced question pages only.
- `myrtle/portrait.tsx`: `Portrait`, `PortraitPlaceholder`. A ringed portrait, medallion or bust; its kind's stand-in, or nothing.
- `myrtle/progress-bar.tsx`: `ProgressBar`. The one bar.
- `myrtle/prose-text.tsx`: `ProseText`. An idea paragraph with its key phrase and dialogue set.
- `myrtle/quiz-choice.tsx`: `QuizChoice`. An answer's states without colour, and lit while the narrator reads it.
- `myrtle/quote-block.tsx`: `QuoteBlock`, `QuoteStack`, `QuoteDivider`, `ListenButton`. Scripture quoted, stacked and heard.
- `myrtle/reading-desk.tsx`: `ReadingDesk`. The Read page's desk: the book last read and the others started.
- `myrtle/reading-settings.tsx`: `ChoiceRow`, `Switch`, `SwitchButton`, `TextSizeStepper`, `ReadingSettingsControls`, `Preview`, `ReadingSettingsSheet`, `SettingsSheet`, `ReadingSettings`, `ReadQuestionsSwitch`. The settings rows, the one switch, text size, and the reading settings sheet.
- `myrtle/reading-surface.tsx`: `ReadingSurface`. Applies the reader's Reading Settings to what it wraps.
- `myrtle/rolodex.tsx`: `Rolodex`. The turning line of books and eras.
- `myrtle/round-pic.tsx`: `RoundPic`. A story's medallion in a gilt ring.
- `myrtle/say-name.tsx`: `SpeakButton`, `SayName`, `OriginalName`. How to say a name, and the original.
- `myrtle/scene-preview.tsx`: `ScenePreview`. A generated picture on /generated-art that opens whole.
- `myrtle/scene.tsx`: `SceneVignette`, `SceneCaption`. A painted hero scene and its caption.
- `myrtle/section-heading.tsx`: `SectionHeading`. A page's section title.
- `myrtle/section-nav.tsx`: `SectionNav`. A book or era page's sticky section bar.
- `myrtle/segmented.tsx`: `Segmented`. One choice from a few.
- `myrtle/settings-nav.tsx`: `SettingsNav`. The Settings page's contents.
- `myrtle/sheet-atlas.tsx`: `SheetAtlas`. A sheet's map of the places around it.
- `myrtle/sheet-extras.tsx`: `SheetStats`, `SheetCallout`, `SheetSection`. A sheet section's quick facts and callout; one whole section (heading, facts, prose, callout, claims, figure), shared by the glossary and Then & Now sheets.
- `myrtle/sheet-rail.tsx`: `SheetRail`. A sheet's right-hand rail: contents and related links.
- `myrtle/side-sketch.tsx`: `SideSketch`. A page beside a tall sketch.
- `myrtle/skeleton.tsx`: `SkLine`, `SkBlock`, `SkPicture`, `SkCircle`, `SkPill`, `Skeleton`, `SkHeading`, `SkParagraph`, `SkCard`, `SkRow`, `SkVerses`, `SkChoices`. The skeleton atoms.
- `myrtle/skeletons.tsx`: `ArticleSkeleton`, `IndexSkeleton`, `ChapterSkeleton`, `FlowSkeleton`, `MapSkeleton`, `JourneySkeleton`, `HomeSkeleton`, `StopSkeleton`, `IdeaSkeleton`, `BoardSkeleton`. One skeleton per page type.
- `myrtle/sound-library.tsx`: `SoundLibrary`. The sounds page's player.
- `myrtle/sources-browser.tsx`: `SourcesBrowser`. The sources index.
- `myrtle/sources-list.tsx`: `SourcesList`. The Sources list that ends every page.
- `myrtle/sources-sheet.tsx`: `SourcesSheet`. An idea's sources in a sheet.
- `myrtle/speech-text.tsx`: `SpeechText`. Scripture with the words of God and Jesus set in their gold.
- `myrtle/spotlight-facts.tsx`: `SpotlightFacts`. The quick version of an entity's sheet on a Spotlight: When, Where, People, Also appears in, divided by space.
- `myrtle/text-note.tsx`: `TextNoteMark`. A Did you know? note on a debated passage.
- `myrtle/theme-medallion.tsx`: `ThemeMedallion`, `Medallion`. A theme's medallion.
- `myrtle/theme-toggle.tsx`: `ThemeToggle`. Parchment, Ink or follow the system.
- `myrtle/then-now-chip.tsx`: `ThenNowChip`, `SheetClose`. A Then & Now chip; the close on its sheet.
- `myrtle/tip.tsx`: `TipLayer`, `Tip`. The one tooltip.
- `myrtle/translation-switch.tsx`: `SiteTranslationSwitch`, `TranslationSwitch`. BSB or KJV.
- `myrtle/verse-rule.tsx`: `VerseRule`, `VerseLink`. The rule over a quote with its kind's icon.
- `myrtle/work-quote.tsx`: `WorkQuoteBlock`. Words quoted from outside the Bible.
- `myrtle/wreath.tsx`: `Wreath`. The laurel, 66 beads and tier diamonds round the whole Bible's award, and no other.
