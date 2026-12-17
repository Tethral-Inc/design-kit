# How things behave

Each pattern has a working demo in `patterns/<id>/demo.html` (serve the folder locally; the demos load their script
as a module). Timing values refer to `tokens.json` (`{motion.duration.fade}` and so on), and `tokens.css` sets the
`--tdk-*` variables the pattern CSS reads.

## Menu and visual linked in depth (`linked-depth`)

A menu and the visual it controls act as one object. Point at a menu item and it rises, its visual comes forward from behind and its mark lifts; the other items and visuals settle back. Point at a visual and its menu item answers the same way.

- **Used for:** a step list and its preview, a scene list and its frames, a menu and the pictures it controls, tabs and their panels
- **Starts when:** pointer enters a menu item; pointer enters a visual; keyboard focus on a menu item
- **States:**
  - *rest* (nothing pointed at): visuals stacked, the current one in front, menu even
  - *linked-active* (item or its visual pointed at / focused): item rises 3px, real bold weight, full opacity, visual translateZ forward, full opacity, in front, mark lifts 6px off its track
  - *linked-others* (another pair is active): items opacity 0.5, visuals translateZ back, opacity 0.35
- **Timing:** {motion.duration.move}, {motion.easing.out}
- **Reduced motion:** No depth movement: the active visual is shown in front and the others hidden, with an instant switch.
- **Keyboard:** Menu items are buttons; arrow keys or Tab move between them and focus activates the pair. The visual has an accessible name that matches its item.
- **Touch:** Tap an item to activate its pair; tap again to open it.
- **Do:** Link both ways (item to visual and visual to item); Move pictures in depth; move text only up or down; Keep one pair active at a time
- **Don't:** Scale text; Animate the menu while the person reads it; Link a menu to a visual that isn't its own
- **Files:** `patterns/linked-depth/demo.html`, `patterns/linked-depth/pattern.css`, `patterns/linked-depth/pattern.js`

## Tilts while idle, faces you in use (`idle-tilt`)

A framed window floats at a slight angle over its ground while nobody uses it. When the pointer or focus reaches it, it turns to face you and lies flat so its text is sharp; when you leave, it floats again.

- **Used for:** a product window on a landing page, a preview frame on an approval page
- **Starts when:** pointer enters the window; keyboard focus inside the window; pointer leaves (back to idle)
- **States:**
  - *idle* (not in use): transform rotateX(6deg) rotateY(-8deg), a slow 2 to 3 degree drift
  - *facing* (pointer or focus inside): transform none (flat, facing the viewer), drift stopped
- **Timing:** {motion.duration.move}, {motion.easing.out}
- **Reduced motion:** Always flat, no drift.
- **Keyboard:** Focus inside counts as in use.
- **Touch:** Flat on the first touch; idle again after 4 s without touch.
- **Do:** Tilt only while idle; Go fully flat in use; Keep the tilt small (under 10 degrees)
- **Don't:** Tilt anything with text people are reading; Follow the pointer with the tilt while it's inside
- **Files:** `patterns/idle-tilt/demo.html`, `patterns/idle-tilt/pattern.css`, `patterns/idle-tilt/pattern.js`

## Preview plays while nobody points (`ambient-preview`)

A preview steps through its items on its own while idle, so the page shows the product working. Pointing at the menu or preview takes over and stops the cycle; leaving starts it again after a pause.

- **Used for:** landing page product previews, storyboards, step lists with a preview
- **Starts when:** page idle; pointer or focus enters the menu or preview (stop); pointer leaves (resume after a pause)
- **States:**
  - *playing* (idle): active item advances every {motion.duration.dwell}
  - *held* (pointer or focus inside): active item follows the person, no auto-advance
- **Timing:** {motion.duration.dwell}, {motion.easing.out}
- **Reduced motion:** No auto-advance; the first item shows.
- **Keyboard:** Focus holds the preview. A visible pause button stops it for good.
- **Touch:** A tap holds; the pause button stops it.
- **Do:** Pair it with linked-depth when there's a menu; Offer a pause button; Stop when the tab is hidden
- **Don't:** Auto-advance faster than 2.5 s; Animate controls; only the pictures move
- **Files:** `patterns/ambient-preview/demo.html`, `patterns/ambient-preview/pattern.css`, `patterns/ambient-preview/pattern.js`

## Lift that only moves (`lift`)

A control or card rises a few pixels and its shadow grows when you point at it. It moves; it never scales, so text stays sharp.

- **Used for:** buttons, cards, tiles
- **Starts when:** pointer enters; keyboard focus
- **States:**
  - *rest* (default): translateY 0, shadow {shadow.rest}
  - *lifted* (pointed at or focused): translateY -3px (2 to 4 px), shadow {shadow.lifted}
  - *pressed* (pressed): translateY -1px, shadow {shadow.rest}
- **Timing:** {motion.duration.fade}, {motion.easing.out}
- **Reduced motion:** No movement; the shadow change alone shows the state.
- **Keyboard:** Focus lifts the same way as pointing (:focus-visible).
- **Touch:** Pressed state only.
- **Do:** Move 2 to 4 px; Grow the shadow with the lift; Animate transform and box-shadow only
- **Don't:** scale(); Lift more than 4 px; Move the text inside separately
- **Files:** `patterns/lift/demo.html`, `patterns/lift/pattern.css`

## The others fade back (`fade-others`)

In a list, table or menu, the item you point at stays as it is and every other item fades back, so your eye stays on one row.

- **Used for:** table rows, list rows, menu items, card grids
- **Starts when:** pointer enters an item; keyboard focus lands inside an item
- **States:**
  - *rest* (nothing pointed at or focused): opacity 1 for every item
  - *active* (this item is pointed at or holds focus): opacity 1
  - *others* (another item in the same group is active): opacity 0.38
- **Timing:** {motion.duration.fade}, {motion.easing.out}
- **Reduced motion:** Same states, no transition (instant).
- **Keyboard:** Focus inside an item counts as pointing at it (:focus-within).
- **Touch:** No hover on touch: nothing fades. A tapped item may stay active until the next tap.
- **Do:** Fade with opacity only; Keep the active item exactly as it was; Scope it to one group (one table, one list)
- **Don't:** Scale or move the active item; Fade below 0.3 (text must stay readable); Use transition: all
- **Files:** `patterns/fade-others/demo.html`, `patterns/fade-others/pattern.css`

## Bold without the jump (`steady-bold`)

Active text switches to a real bold weight while its width stays the same, because a hidden bold copy already reserves the space. No outline tricks on the letters.

- **Used for:** menu items, tabs, nav links, table rows that become active
- **Starts when:** the item becomes active, pointed at or focused
- **States:**
  - *rest* (default): font-weight {typography.weight.regular}
  - *active* (active): font-weight {typography.weight.bold}, width unchanged
- **Timing:** 0ms, none
- **Reduced motion:** Already instant.
- **Keyboard:** Follows focus like pointing.
- **Touch:** Follows the tapped or current item.
- **Do:** Put the label in data-text too; Use a real bold weight
- **Don't:** -webkit-text-stroke or text-shadow to fake bold; Animate font-weight
- **Files:** `patterns/steady-bold/demo.html`, `patterns/steady-bold/pattern.css`
