# Design taste: Calm structure, depth in the interaction

Use this whenever you design or build something visual for me: pages, app screens, slides, charts, posts, video, 3D.
If my project already has its own brand, keep its colours and fonts and use everything else here. The basics at the
end always win.

## In short

An example taste. A quiet layout with a soft, polished look. Dimension comes from how the parts respond to each other when you use them: point at an item in a menu and the visual it controls comes forward, its mark lifts, the rest settles back. Pictures move; controls stay calm.

## Colours

| What | Colour |
|---|---|
| Page background | `#f7f4ee` |
| Cards and panels | `#fdfbf7` |
| Raised or selected areas, chips, bar tracks | `#efe9df` |
| Main text | `#1f1b16` |
| Secondary text | `#5e554a` |
| Quiet labels | `#6f665b` |
| Dividers and borders | `#1f1b1614` |
| Accent: buttons, links, the current item | `#b45309` |
| Accent when it's text (links, coloured words) | `#b45309` |
| Text on the accent | `#ffffff` |
| Second colour: highlights, charts, art | `#e9c46a` |
| Success | `#15803d` |
| Errors | `#b91c1c` |

How much colour: One quiet accent, used sparingly. Light or dark: Light.

## Fonts

- Headlines and headings: **Inter**, weight 600, letter spacing -0.02em.
- Body text: **Inter**.
- Numbers, times and code: **JetBrains Mono**.

They're all free under the SIL Open Font License. Get them from Google Fonts: [Inter](https://fonts.google.com/specimen/Inter), [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono).

## Size, shape and spacing

- Sizes: headline 46px, section heading 25px, body 16px, small text 13px.
- Corners: small 6px, medium 10px, large 14px.
- Spacing: steps of 8px.
- Shadows: resting `0px 1px 2px 0px rgba(31,27,22,.06), 0px 2px 8px 0px rgba(31,27,22,.07)`, lifted `0px 10px 24px 0px rgba(31,27,22,.16)`

## Depth and motion

- **Expression:** Calm. A clear headline, one accent used sparingly.
- **Density:** Balanced. Comfortable reading, moderate lists.
- **Depth: layers:** Raised. Soft shadows lift panels off the page.
- **Depth: in the interaction:** Linked. A menu and the visual it controls move together in depth: the item rises, its visual comes forward, the rest settles back.
- **Motion: interface:** Fade the others. What you point at stays; the rest fades back. Fades take 250ms and moves 420ms, easing `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Motion: pictures:** Ambient. Previews and visuals play or drift while idle.
- **Texture:** Clean. Flat fills.
- **Imagery:** The product working. Screens or the thing itself, in use.

## How things behave

- **Menu and visual linked in depth:** A menu and the visual it controls act as one object. Point at a menu item and it rises, its visual comes forward from behind and its mark lifts; the other items and visuals settle back. Point at a visual and its menu item answers the same way.
- **Tilts while idle, faces you in use:** A framed window floats at a slight angle over its ground while nobody uses it. When the pointer or focus reaches it, it turns to face you and lies flat so its text is sharp; when you leave, it floats again.
- **Preview plays while nobody points:** A preview steps through its items on its own while idle, so the page shows the product working. Pointing at the menu or preview takes over and stops the cycle; leaving starts it again after a pause.
- **Lift that only moves:** A control or card rises a few pixels and its shadow grows when you point at it. It moves; it never scales, so text stays sharp.
- **The others fade back:** In a list, table or menu, the item you point at stays as it is and every other item fades back, so your eye stays on one row.
- **Bold without the jump:** Active text switches to a real bold weight while its width stays the same, because a hidden bold copy already reserves the space. No outline tricks on the letters.

## Rules

- No text scaling in hover or motion. Move text, don't scale it: browsers draw scaled text soft while it moves.
- 3D only while idle. Anything that tilts must face you and lie flat when the pointer or focus reaches it.
- Bold is real weight, with the width held steady (a hidden bold copy), never an outline on the letters.
- Every menu that controls a picture is linked to it, in depth, both ways.
- Calm controls, moving pictures. Ambient motion belongs to previews and visuals, never to buttons or rows.
- Monospace for times, sizes and counts only (data), never for prose.

## What I make

Landing and marketing page, Product and app screens, Docs and help.

Set differently for some of them:

- **Landing and marketing page:** Expression Confident; Depth: layers 3D; Motion: interface Lift. Expression 2 to 3. The product sits in a framed window over a rich, layered ground. The window tilts while idle and faces you flat in use. Its step menu is linked to the picture in depth, and the preview steps through on its own while nobody points. Buttons lift without scaling.
- **Product and app screens:** Depth: in the interaction None. A quiet tool: soft raised panels and shadows only, no tilt. A plain table whose other rows fade back when you point at one. Live work is shown live (a queue filling, progress counting); that is its only ambient motion.
- **Docs and help:** Expression Quiet; Depth: layers Flat; Depth: in the interaction None; Motion: pictures Still; Motion: interface Instant. Plain and readable, options in small cards.

## Still open

Ask me about these, or use the settings above and tell me you did.

- every design type other than landing, app and docs

## The basics (these always win)

1. **Readable text.** Body text at least 4.5:1 contrast with its background, large text at least 3:1.
2. **Keyboard works.** Everything you can point at, you can reach and use with the keyboard, with a visible focus.
3. **Reduced motion respected.** With `prefers-reduced-motion: reduce`, ambient motion stops and transitions become
   instant or a short fade. Nothing a person needs is only shown in motion.
4. **Phones work.** No sideways scrolling at 390 px wide. Touch targets at least 44 x 44 px.
5. **Honest content.** No invented customers, logos, quotes, ratings or numbers. Placeholders look like placeholders.
6. **No surprise sound.** Nothing plays sound without the person asking. Video with speech has captions.
7. **Images explain themselves.** Images that mean something have alt text, and decorative ones are hidden from screen readers.
8. **Works offline where it can.** A pack's required dependencies are pinned. Anything from the network has a
   fallback that still meets this floor.

---

Made with Taste Design Kit by Tethral, Inc. (https://github.com/Tethral-Inc/design-kit). This taste is shared under CC BY 4.0, so keep this line if you pass it on.
