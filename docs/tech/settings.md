# Settings

What a reader can set, and where each setting is kept. Settings live in the
browser, per device, and are separate from progress (the progress store is
`progress-store.md`). None of them is in the progress export. While accounts
are on and a reader is signed in, account sync (`src/lib/account/sync.ts`,
`SYNCED_SETTINGS` in `sync-core.ts`) carries `myrtle-prefs` without the name,
the translation, the theme, the reading settings and the narrator picks to
their account, the later change winning key by key (stamped when made, through an offline
stretch, in `myrtle-settings-edited`; the account's win on a first sync, and Delete my account clears the sync marks, so the next sign-in is a first sync);
otherwise none is sent anywhere.

Source files: `src/lib/reading-settings.ts` (the "Aa" panel),
`src/lib/prefs.ts` (the welcome, name, pictures, marks, follow along on a
Path stop read aloud, questions read aloud), `src/lib/ai-art.ts`
(the boot scripts for the pictures and nudity switches and the `PREFS_KEY`
name), `src/lib/translation.ts` (BSB or KJV), `src/lib/theme.ts` (parchment or
ink), `src/lib/narrator-pref.ts` (the listening voice), and
`src/app/layout.tsx` (where the boot scripts run).

## Four stores, one pattern

Each store is one localStorage key, parsed field by field so a bad or missing
value falls back to its default rather than failing:

- `myrtle-reading`: face, size (1 to 7), leading, measure, alignment, layout
  (scroll or paged), units (modern or ancient), drop caps, how dialogue is set,
  and high contrast. `parseSettings` picks each field from its allowed list.
  The defaults in `DEFAULT_SETTINGS` must match the CSS defaults in
  `tokens.css`, so "no attributes" and "defaults" look the same.
- `myrtle-prefs`: the welcome's state (shown at most twice, answered or
  dismissed), familiarity, the reader's optional name (30 characters, control
  and bidi characters stripped; kept only on the device and never in the
  progress file), the AI sketches switch (`on` or `off`), hide nudity, the
  hard-chapter notes, how marked words show (`none`, `underline`, `icons`),
  whether the Awards page hides awards not earned yet (`hideUnearned`, off by
  default), the chosen portrait and the highest level celebrated.
- `myrtle-translation`: `KJV` only. BSB is the default and is stored as the
  key being absent.
- `myrtle-theme`: `parchment` or `ink`; absent means follow the system.

Reading, prefs and the translation read and write through a guarded
`localStorage`: if the browser refuses, the change is kept in memory and still
applies for that page view. Each has a change event for the same tab and
listens to `storage` for other tabs. `reading-settings.ts` and `prefs.ts`
return a referentially stable snapshot for `useSyncExternalStore`; hooks give
`null` on the server and during hydration, as the progress hooks do.

Two older prefs values still read: AI art was once three-way, and `false`,
`"all"` and `"sketches"` all read as today's two (`"off"` or `"on"`).

## Applied as attributes, set before paint

Components read settings only through CSS variables and data attributes on
`<html>` (`data-read-face`, `data-read-size`, `data-read-dropcaps`,
`data-contrast`, `data-theme`, `data-bible`, `data-ai-art`, `data-nudity`,
`data-hard-notes`, `data-marks`; `tokens.css` and `globals.css` own the
styles). A change writes storage, sets the attributes and fires the event.

To avoid a flash of the wrong look, `layout.tsx` inlines the boot scripts in
`<head>`: theme, reading, translation, AI art, nudity, hard notes and the
glossary hints, concatenated in that order. Each is built from the same value
lists as its parser, and each swallows any error and leaves the CSS defaults.
Adding a setting that changes the first paint means a new attribute, a
default in the CSS and a boot script.

## Other keys

Smaller per-feature conveniences keep their own keys, written by the component
that owns them: the narrator pick (`myrtle-narrator-picks`, the key built by
`narratorKey` in `src/lib/content/narrators.ts`), the reader's panel, mix and
sound bed (`myrtle:read-*`), the Atlas panel and follow (`myrtle:atlas-show`,
`myrtle:map-follow`), the last chapter (`myrtle-last-chapter`), and one-time
tours and invitations (`myrtle:listen-tour`, `myrtle:scenes-invited`). None is
needed for correctness; each page must work with the key absent.

## When you change one

Keep storage keys stable (a rename silently resets every reader). Add a value
to the allowed list and the parser together. If the setting affects the first
paint, update the boot script and `layout.tsx`. If it must travel with a
reader to another device, add its key to `SYNCED_SETTINGS` (a whole value, the
later change wins) or, if it is a record of what they did, put it in the
progress store.
