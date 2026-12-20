# TFL design baseline

The rules that hold in every Tiny Forest Labs app, whatever its look. Source: ~/Dev/studio/kit/templates/DESIGN-BASELINE.md; `kit/install.mjs` copies it into each repo's design docs. Don't edit the copy. A repo's own RULES.md links here and adds only its own look.

Each rule: what, *why*, **Held by** `check` (a script fails), `review` (the design review looks in the pictures) or `eye` (only Rob).

B1. **Loading skeletons.** Every page and screen draws its shape at once (blocks the size of the real cards, rows and counts) and fills in. No blank screen, no "Loading…" text, no spinner except on a button the user pressed. Layout shift under 0.1 at phone width. *Why:* Rob, 2026-12-15: so he doesn't feel the wait. **Held by:** check (`check:design` fails on a route with no loading state: a `loading.tsx` on the route or above it); review for the shape and the shift.
B2. **Phone first.** Works at 375 px with no sideways scroll; every tap target at least 24 px (WCAG 2.2), 44 px where the design allows. *Why:* Rob uses it on the phone. **Held by:** review (pictures at 390 px).
B3. **A lone or leading action is a filled button.** An outlined button only sits beside a filled one. *Why:* Rob, 2026-12-13. **Held by:** review.
B4. **Tooltips are one shared portal.** One `data-tip` tooltip per product, in a portal on the body, flipping and clamped inside the window. Never `title=`, CSS-only or library tooltips. *Why:* Rob, 2026-12-14: a mandatory requirement; clipped tips hide their text. **Held by:** review (a repo may add a check for `title=`).
B5. **Speed.** A page answers in under 1.8 s cold (the kit's speed lines, `check:speed`). *Why:* the same wait Rob feels. **Held by:** check (`check:speed`).

A UI item is not done until its design review has looked for B1 to B5.
