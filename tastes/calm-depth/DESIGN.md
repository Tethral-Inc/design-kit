---
version: alpha
name: "Calm structure, depth in the interaction"
description: "An example taste. A quiet layout with a soft, polished look. Dimension comes from how the parts respond to each other when you use them: point at an item in a menu and the visual it controls comes forward, its mark lifts, the rest settles back. Pictures move; controls stay calm."
colors:
  ground: "#f7f4ee"
  surface: "#fdfbf7"
  raised: "#efe9df"
  ink: "#1f1b16"
  ink2: "#5e554a"
  ink3: "#6f665b"
  line: "#1f1b1614"
  accent: "#b45309"
  accent2: "#e9c46a"
  accent_text: "#b45309"
  on_accent: "#ffffff"
  positive: "#15803d"
  negative: "#b91c1c"
typography:
  display: { fontFamily: "\"Inter\", system-ui, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif", fontSize: 46px, fontWeight: 600, letterSpacing: -0.02em }
  h1: { fontFamily: "\"Inter\", system-ui, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif", fontSize: 25px, fontWeight: 600 }
  body: { fontFamily: "\"Inter\", system-ui, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif", fontSize: 16px, fontWeight: 400 }
  small: { fontFamily: "\"Inter\", system-ui, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif", fontSize: 13px, fontWeight: 400 }
  data: { fontFamily: "\"JetBrains Mono\", ui-monospace, \"Cascadia Mono\", Consolas, Menlo, monospace", fontSize: 13px }
rounded:
  sm: 6px
  md: 10px
  lg: 14px
spacing:
  base: 8px
motion:
  fade: { duration: 250ms, timingFunction: "cubic-bezier(0.22, 1, 0.36, 1)" }
  move: { duration: 420ms, timingFunction: "cubic-bezier(0.22, 1, 0.36, 1)" }
  spring: { duration: 380ms, timingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)" }
---

# Calm structure, depth in the interaction

## Overview

An example taste. A quiet layout with a soft, polished look. Dimension comes from how the parts respond to each other when you use them: point at an item in a menu and the visual it controls comes forward, its mark lifts, the rest settles back. Pictures move; controls stay calm.

This file follows the DESIGN.md format (Google Labs, Apache 2.0) so design tools that read it can use the look.
The full taste, including how things behave, is in `SKILL.md`, `taste.json` and `interactions.md` next to it.
Made with Taste Design Kit by Tethral, Inc. (https://github.com/Tethral-Inc/design-kit).

## Colors

| Token | Value | Use |
|---|---|---|
| `ground` | `#f7f4ee` | Page background |
| `surface` | `#fdfbf7` | Cards and panels |
| `raised` | `#efe9df` | Raised or selected areas |
| `ink` | `#1f1b16` | Main text |
| `ink2` | `#5e554a` | Secondary text |
| `ink3` | `#6f665b` | Quiet labels (still 4.5:1) |
| `line` | `#1f1b1614` | Dividers and borders |
| `accent` | `#b45309` | Actions and the current item |
| `accent2` | `#e9c46a` | Highlights and marks |
| `accent_text` | `#b45309` |  |
| `on_accent` | `#ffffff` |  |
| `positive` | `#15803d` | Success |
| `negative` | `#b91c1c` | Errors |

Accent use: **thin** (thin = one muted accent; actions = the accent marks what you can do; blocks
or everywhere = colour as a main ingredient).

## Typography

- Display and headings: "Inter", system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, weight 600, tracking -0.02em.
- Text: "Inter", system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, 16px.
- Data (times, sizes, counts): "JetBrains Mono", ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace.

## Elevation & Depth

- Resting panels: `0px 1px 2px 0px rgba(31,27,22,.06), 0px 2px 8px 0px rgba(31,27,22,.07)`
- Lifted (pointed at): `0px 10px 24px 0px rgba(31,27,22,.16)`
- A framed window over a ground: `0px 30px 80px 0px rgba(0,0,0,.35)`

## Shapes

Radius 6 / 10 / 14 px; spacing on a 8 px grid.

## Motion

Fade 250 ms, move 420 ms, both `cubic-bezier(0.22, 1, 0.36, 1)`.
Previews advance every 3000 ms while idle. Full behaviour: `interactions.md`.

## Do's and Don'ts

- No text scaling in hover or motion. Move text, don't scale it: browsers draw scaled text soft while it moves.
- 3D only while idle. Anything that tilts must face you and lie flat when the pointer or focus reaches it.
- Bold is real weight, with the width held steady (a hidden bold copy), never an outline on the letters.
- Every menu that controls a picture is linked to it, in depth, both ways.
- Calm controls, moving pictures. Ambient motion belongs to previews and visuals, never to buttons or rows.
- Monospace for times, sizes and counts only (data), never for prose.
