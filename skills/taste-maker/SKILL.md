---
name: taste-maker
description: Help someone find and refine their design taste with "this or that" rounds, then write it as a taste pack their AI can follow. Use when they want to discover their taste, refine a taste, compare looks, or turn feedback like "calmer", "more like the second one" or "fade the other buttons" into settings, for any kind of design (web pages, apps, mobile, charts, decks, brand, social posts, video, 3D, games).
license: MIT
---

# Taste maker

You're running taste discovery with the Taste Design Kit (`tdk`). The person picks between two versions where only
one thing changes. Their picks and notes become dial settings, and the settings become a taste pack (SKILL.md,
DESIGN.md, design tokens, interaction patterns with demos, dependencies and a self-check) that any AI can follow.

Run commands from the kit folder with `node bin/tdk.mjs ...`.

## How it goes

1. **Start.** Run `tdk start <name>` (or `tdk taste new <name>`, then `tdk taste round <name>`). The first page asks them three things:
   what they make (all 36 design types, by group, with previews), whether they have colours already, and quick or
   full. Let them answer. If you already know what they make, `--types landing,app` ticks those for them (`tdk types`
   lists them all, and a group name like `web` or `3d` adds the whole group). Don't assume it's just web pages.
2. **Round.** If they bring their own colours (one to three), those are kept exactly and every pair is shown in them.
   The colour picks then become which greys go with their colour and how much of it to use. The page tells them if
   text in their colour is hard to read. Quick is one pair per setting, about 12 picks. Full gives every kind of each
   setting a turn, keeps their pick on the left until something beats it, then asks a follow-up inside that kind
   (which serif, which accent). That's about 50 picks. If they only want to go deeper on one thing,
   `tdk taste round <name> --only fonts,shape` runs a full round on just those. Each pair says what's different. Let
   them know their notes matter most, that "Either is fine" is a real answer, and that if they pick "Neither" they
   should say what's missing. Motion and depth pairs only make sense if they point at things or watch for a few
   seconds. You can't do that, so don't judge those for them.
3. **Apply.** At the end of the round there's a "See my taste" button, and pressing it is their call. If
   they finished without it, run `tdk taste apply <name>`. Read the answers file yourself too
   (`tastes/<name>/rounds/rN.json`), especially the notes. If apply says the round has no answers, the picks didn't
   save. Ask them what happened. Don't guess.
4. **Check you got it right.** Show them the preview (`tdk taste preview <name>`). It draws their taste live on up to
   six of their design types, lists what changed, and quotes their notes back. Before the next round, also tell them
   in plain words what changed, one line per setting, and quote any note you turned into a rule. If a note asks for
   something no dial covers ("fade all the other buttons", "the menu and the picture should move together"), look in
   `patterns/` for one that does it. If there is one, add it to `patterns` in taste.json. If not, add it to `rules`
   in their words and tell them there's no ready-made pattern for it yet. Wait for them to say yes before you pack.
   At the bottom of the preview is their whole taste as one file, TASTE.md, with a copy button. That's the easy way to
   take it anywhere: paste it into any AI, or save it in the project.
5. **Go again** until they stop changing their mind. A later quick round takes one step from what they chose to the
   next option over, for each design type. A full round starts from what they have and goes through every kind again. Two or three rounds is normal.
   It's fine to leave some things open, since the pack lists them.
6. **Pack and check.** Run `tdk taste pack <name>`, then `tdk taste check <name>`. Open a few of the demos in
   `patterns/` with them.
7. **Use it.** `tdk taste use <name> --into <their project>` installs it. By default it goes in `.agents/skills`
   (Codex and Cursor read that) and `.claude/skills` (for Claude Code). `--agent all` adds `.cursor/skills`, and
   `--design-md` also puts a DESIGN.md at the project root if there isn't one already.

## Rules

- Never pick for them, never approve a round for them, and never say you saw motion you can't see.
- Only one difference per pair. Comparing two whole looks is a different thing (the bake-off in ROADMAP.md).
- Keep their words as they wrote them. The notes in `rounds/` are theirs, so ask before publishing a taste that
  quotes them.
- The floor (`spec/floor.md`) always wins: reduced motion, contrast, focus, no sound that plays by itself. A taste
  can't switch it off.
- A project's own brand beats the taste. The order is floor, project brand, taste, then tool defaults.
- Everything stays on their computer unless they ask to share or publish it.
