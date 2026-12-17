# Taste Design Kit: instructions for AI assistants

(Claude Code reads this through `CLAUDE.md`, which only contains `@AGENTS.md`.)

## What this is

A kit that finds a person's design taste through "this or that" rounds and exports it as a taste pack an AI can
follow. Plain Node 20+, ES modules, **no dependencies**: don't add any. It must run offline.

## Map

- `bin/tdk.mjs`: the command. `lib/`: `pack.mjs` (pack writer), `round.mjs` (plan, page, apply),
  `specimens.mjs` (one adjustable sample per layout family), `looks.mjs` (dial settings to a concrete look),
  `tastes.mjs` (list, new, check, use, gallery, scan), `check-core.mjs` (the self-check copied into every pack),
  `server.mjs` (127.0.0.1 only), `validate.mjs` (small JSON Schema subset).
- `spec/`: the dials, the floor, the taste-pack format. `schemas/`: JSON Schemas. `catalog/`: design types and tools.
- `patterns/<id>/`: interaction patterns (`pattern.json`, CSS, optional JS, `demo.html`).
- `tastes/<name>/`: taste profiles. `skills/taste-maker/`: the skill for running rounds with someone.
- `_archive/`, `.tdk/`: local only, gitignored. Never publish them.

## Rules

- Run `npm test` and `node bin/tdk.mjs check-all` after changes; `node bin/tdk.mjs scan` before any commit.
- Specimens stay offline: system fonts, CSS and inline SVG; no web fonts or remote images. The content is the
  fictional product "Acme". Don't use real brands.
- One difference per pair. A new dial needs positions, an `ask`, a round-1 `pair`, and a rendering in every layout
  that lists it.
- Never pick answers for a person or claim you watched motion you can't see.
- Keep people's notes in `rounds/` exactly as written; ask before publishing a taste that has quotes in it.
- In anything people read, write the way a person talks: short sentences, everyday words, no jargon, nothing
  made up.
