---
name: taste-calm-depth
description: Design taste "Calm structure, depth in the interaction" by Example. Use when designing or restyling any screen, page, deck, graphic, video or 3D piece for a project that uses this taste, or when the person says "use the calm-depth taste" or "design this in my taste". Covers the look, how things behave when you use them, and which libraries to use.
license: CC-BY-4.0
---

# Taste: Calm structure, depth in the interaction

An example taste. A quiet layout with a soft, polished look. Dimension comes from how the parts respond to each other when you use them: point at an item in a menu and the visual it controls comes forward, its mark lifts, the rest settles back. Pictures move; controls stay calm.

Made for: An example to try the kit with: tool screens, a landing page and help pages.

## Read in this order

1. `taste.json`: the dial settings. Use `types.<design type>` when it exists, otherwise `defaults`.
2. `tokens.css` (or `tokens.json`, DTCG format): use these values, don't invent new colours or sizes.
3. `interactions.md`: how things behave. Copy from `patterns/<id>/` rather than rewriting them.
4. `dependencies.json`: install only what it lists, at the pinned version. Follow `without` when you can't.
5. `DESIGN.md`: the same look in Google's DESIGN.md format, for tools that read that.

## Settings

Defaults for every design type: Expression: Calm (2); Density: Balanced (balanced); Light or dark: Light (light); Colour family: Warm (warm); Fonts: Neutral sans (grotesk); Shape: Soft (soft); Depth: layers: Raised (raised); Depth: in the interaction: Linked (linked); Motion: pictures: Ambient (ambient); Motion: interface: Fade the others (fade); Texture: Clean (clean); Imagery: The product working (product); Direction source: Derived (derived); Surface fit: Fitted (fitted); Enforcement: Self-check (self-check).

- **Landing and marketing page** (`landing`): Expression: Confident (3); Depth: layers: 3D (world); Depth: in the interaction: Linked (linked); Motion: pictures: Ambient (ambient); Motion: interface: Lift (lift); Imagery: The product working (product). Expression 2 to 3. The product sits in a framed window over a rich, layered ground. The window tilts while idle and faces you flat in use. Its step menu is linked to the picture in depth, and the preview steps through on its own while nobody points. Buttons lift without scaling.
- **Product and app screens** (`app`): Expression: Calm (2); Depth: layers: Raised (raised); Depth: in the interaction: None (none); Motion: pictures: Ambient (ambient); Motion: interface: Fade the others (fade). A quiet tool: soft raised panels and shadows only, no tilt. A plain table whose other rows fade back when you point at one. Live work is shown live (a queue filling, progress counting); that is its only ambient motion.
- **Docs and help** (`docs`): Expression: Quiet (1); Depth: layers: Flat (flat); Depth: in the interaction: None (none); Motion: pictures: Still (still); Motion: interface: Instant (instant). Plain and readable, options in small cards.

## Rules

1. No text scaling in hover or motion. Move text, don't scale it: browsers draw scaled text soft while it moves.
2. 3D only while idle. Anything that tilts must face you and lie flat when the pointer or focus reaches it.
3. Bold is real weight, with the width held steady (a hidden bold copy), never an outline on the letters.
4. Every menu that controls a picture is linked to it, in depth, both ways.
5. Calm controls, moving pictures. Ambient motion belongs to previews and visuals, never to buttons or rows.
6. Monospace for times, sizes and counts only (data), never for prose.

Under everything: the floor (`floor.md`): readable contrast, keyboard access, reduced motion, phones, honest content.

## Precedence

floor > project-brand > taste > tool-defaults. If the project has its own brand (its own DESIGN.md or tokens), use its colours and
type, and keep this taste's density, depth, motion and interaction.

## Not settled

- every design type other than landing, app and docs

For anything not settled: ask the person, or use the defaults above and say that you did. Don't guess.

## Before you show the work

Run `node <this folder>/checks/check.mjs <page.html>` and fix every FAIL.
The check can't see everything: also look at the page while pointing at things and with reduced motion on.

---

Made with Taste Design Kit by Tethral, Inc. (https://github.com/Tethral-Inc/design-kit).
