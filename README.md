# Taste Design Kit

**Figure out your design taste by picking "this or that", then hand it to your AI.**

Most of us can't say what we like in design, but we can all point at one of two versions and say "that one." So
that's how this works. The kit shows you two versions of a page, a screen, a chart, a slide and so on, and only one
thing changes between them (calm or bold, flat or layered, instant or springy). You pick, you add a note if
something jumps out at you, and after a round or two your picks turn into a **taste pack**. That's a folder your AI
coding tool can read, so the next thing it builds looks and feels like you.

It covers a lot of design types, not just web pages: app screens, mobile, charts and dashboards, decks, brand,
social posts, video, 3D and games.

Made by [Tethral, Inc.](https://tethral.ai)

Download or clone this repository, open a terminal in its folder, and run:

```
npm start
```

That opens the kit in your browser, and everything else happens there. (No npm? `node bin/tdk.mjs start` does the
same.) It explains itself as you go, and at the end you get your taste as one file to copy and paste into your AI.
Run it again any time to pick up where you left off. To keep more than one taste, give each a name:
`node bin/tdk.mjs start work-taste`.

You can pick a background for the kit's own pages at the top of the first page: white, grey, sand, black or glow.

## How a round starts

The first page says how it works, then asks three quick things.

1. **What do you make?** Tick the kinds of design you actually do, with a little preview of each. Three or four is
   plenty. Every pair is shown on these.
2. **Do you have colours already?** If you do, add one to three of them. Your brand, or just a colour you want to try
   out. They're kept exactly, every pair is shown in them, and the colour picks turn into how to use them: what greys
   they sit on, and whether it's a touch of colour, big blocks of it or a wash over the whole page. The kit tells you
   if text in your colour is hard to read and uses a readable shade for that. If you don't have colours, it helps you
   pick a colour family and an accent.
3. **Quick or full?**
   - **Quick** is one pair for each setting, about 12 picks and a few minutes. Good for getting the big picture.
   - **Full** gives every kind of each setting a turn. Whatever you pick stays on the left and meets the next one, so
     if you pick B over A, you then see B against C, B against D and so on, until something beats it. Then there's a
     short follow-up inside the kind you landed on, like which serif. It's about 50 picks. Each pick carries forward,
     so the later pages already wear what you chose.

The kinds are the big differences between design styles, not every small tweak. Fonts go grotesk, geometric,
humanist, serif, high-contrast serif, slab, mono and condensed display. Depth goes flat, raised, layered and 3D
(tilted, isometric or a full scene). Motion goes from instant to springy, with quick and slow versions of each.
Backgrounds go plain, a quiet pattern (dots, grid or lines) or a soft glow. The glow is only ever there if you pick it.

You can go deeper on just one or two settings later:

```
node bin/tdk.mjs taste round my-taste --only fonts,shape
```

## Your result

After you apply a round, the preview shows your taste on your own design types and asks if it's what you meant. At the
bottom is **your taste as one file, TASTE.md**. Copy it and paste it into Claude, ChatGPT, Cursor or whatever AI you
use, or save it in your project so your AI finds it every time.

If you code, the full taste pack has more: the fonts, working demos of each interaction, and a self-check.

```
node bin/tdk.mjs taste pack my-taste
node bin/tdk.mjs taste use my-taste --into ../my-project
```

You only need Node 20 or newer. There's nothing to install, no account, and it doesn't touch the internet. It all
runs on your own computer, and the round page only listens on `127.0.0.1`.

## What's in a taste pack

| File | What it's for |
|---|---|
| `TASTE.md` | The whole taste in one file you can paste into any AI |
| `SKILL.md` | An [Agent Skills](https://agentskills.io) skill, so tools like Claude Code, Codex and Cursor know when to use the taste and how |
| `DESIGN.md` | The same taste in Google's [DESIGN.md](https://github.com/google-labs-code/design.md) format (still alpha) |
| `tokens.json` / `tokens.css` | Colours, type, corners, shadows and motion as [design tokens](https://www.designtokens.org/tr/2025.10/format/) (2025.10 format) and as CSS variables |
| `interactions.md` / `.json` | How things react when you point, click or scroll, written out so the AI can follow it |
| `patterns/` | Small working demos of each interaction, with keyboard and reduced-motion versions |
| `dependencies.json` | Any fonts or libraries the taste needs, their licences, and what to do without them |
| `fonts/` | The fonts your taste uses, with their licences, so the pack works offline and looks the same everywhere |
| `checks/check.mjs` | A quick check your AI can run on its own pages: `node checks/check.mjs page.html` |
| `taste.json` | The settings for each design type, plus anything you haven't decided yet |
| `floor.md` | The basics no taste gets to switch off: readable contrast, visible focus, reduced motion, no sound that plays by itself |

If two of these disagree, the order is **floor, then your project's own brand, then the taste, then the tool's
defaults.**

## Commands

```
tdk doctor             checks Node and where your AI tools look for skills
tdk types              lists every design type, by group
tdk taste list | new | round | apply | preview | pack | check | use
tdk gallery            rebuilds gallery/index.html
tdk serve [folder]     serves a folder locally (the pattern demos, the gallery)
tdk check-all          checks every taste and pattern
tdk scan               looks for secrets, personal file paths and big files before you publish
```

It isn't on npm yet, so for now run `node bin/tdk.mjs` from your copy wherever you see `tdk`.

## Doing it with your AI

`skills/taste-maker/` is a skill that walks you through the rounds. It starts the taste, reads your notes, tells you
what it thinks you meant before it changes anything, and packs it up at the end. Copy it into `.agents/skills/` or
`.claude/skills/` in your project, or just point your assistant at the folder.

## Tastes

`tastes/calm-depth` is an example you can try things with. It's a calm layout where the depth shows up when you use
it. You can browse every taste in `gallery/index.html` (run `tdk serve .` and open `/gallery/`).

## Where it's at

It's early (0.1), so the dials, the list of design types and the pack format might still change. [ROADMAP.md](ROADMAP.md)
has what's next. The tools in `catalog/tools.json` are links to other people's projects. We list them because
they're useful, not because we're endorsing them, and each one has the date we last checked its link and licence.

## Licences

The code is [MIT](LICENSE). Tastes, patterns, specs and docs are [CC BY 4.0](LICENSE-content.md). The fonts in `fonts/` are
under the [SIL Open Font License 1.1](fonts/licences/), one licence file per font.

Taste Design Kit is made by Tethral, Inc. The pages it shows carry a small "by Tethral, Inc." badge, and the files
it writes carry a credit line. The Tethral name and logo aren't covered by these licences. See
[TRADEMARKS.md](TRADEMARKS.md).
