# The floor

These are the rules no taste gets to override. Every taste pack points at this file (`"floor": "tdk/floor@1"`), and
its self-check tests the parts a script is able to test.

## Always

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

## Defaults a taste may override (with a reason in its `rules`)

These are habits that make a page look like an AI made it. They're off by default. A taste can turn one back on as
long as it says why.

- Gradient-filled text
- Small all-caps labels with wide letter spacing
- `transition: all`
- Emoji as icons
- Cards inside cards
- Monospace for anything that isn't code or data
