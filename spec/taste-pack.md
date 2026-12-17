# The taste pack format (tdk/taste-pack@1)

A taste pack is what you get at the end of the rounds, and it's what your AI reads. It's an
[Agent Skills](https://agentskills.io) folder, so Claude Code, Codex, Cursor and other tools that read `SKILL.md`
can load it. It also includes two formats other design tools already understand: Google's
[DESIGN.md](https://github.com/google-labs-code/design.md) and the
[Design Tokens Community Group format (2025.10)](https://www.w3.org/community/reports/design-tokens/CG-FINAL-format-20251028/).
That second one is a W3C Community Group report, which isn't the same thing as a W3C standard.

```
<name>/
  TASTE.md            the whole taste in one plain file, to paste into any AI or keep in a project
  SKILL.md            when to use the taste, what to read and in what order, and who wins when things disagree
  DESIGN.md           the look in Google's DESIGN.md format (colours, type, corners, spacing, motion)
  tokens.json         DTCG tokens: color, fontFamily, typography, dimension, shadow, duration, cubicBezier, transition
  tokens.css          the same values as CSS variables
  taste.json          the dial settings for each design type, rules, patterns used, and what's still unsettled
                      (schemas/taste.schema.json). `variants` holds follow-up picks from a full round, like which
                      font inside a kind (`"type": "lora"`). `colors` holds someone's own colours (one to three,
                      main first), kept exactly; `defaults.palette` is then `own`
  interactions.md     every interaction pattern written out
  interactions.json   the same thing for machines (each entry follows schemas/pattern.schema.json)
  patterns/<id>/      a working demo of each pattern: demo.html and pattern.css, plus pattern.js when it needs one
  dependencies.json   libraries, fonts and tools: what each is for, the pinned version, how to get it, whether
                      it's required, and what to do without it (schemas/dependencies.schema.json)
  fonts/              the fonts the taste uses (woff2) with their OFL licences; tokens.css loads them
  checks/check.mjs    a self-check: `node checks/check.mjs page.html` lists where a page breaks the taste
  floor.md            the rules no taste can turn off (a copy of spec/floor.md)
  LICENSE             CC BY 4.0 unless the author says otherwise
  reference/          optional: screenshots that show the taste
  rounds/             optional: the picks and notes it came from (never copied into a project by `taste use`)
```

## How an AI uses it

1. Read `SKILL.md`, then the part of `taste.json` for the design type you're making (`types.<id>` overrides
   `defaults`).
2. Build with the values in the tokens and the patterns in `interactions.json`. Copy from `patterns/<id>/` instead of
   rebuilding them from scratch.
3. Only install what `dependencies.json` lists, at the pinned version. If you're offline, follow its `without`.
4. If `defaults.enforcement` is `self-check` or `gate`, run `node checks/check.mjs <page>` before showing the work.
5. If the design type is in `unsettled`, ask the person, or use the defaults and say that's what you did. Don't
   guess.

## Who wins

`floor` (spec/floor.md), then the project's own brand (its DESIGN.md or tokens), then this taste, then the tool's
defaults. A project's brand replaces the colours and type. The taste still decides density, depth, motion and how
things react.

## Interaction patterns

There's no standard for describing how an interface behaves, so packs use `schemas/pattern.schema.json`. It covers
the trigger, each state and what changes in it, timing as token references, the reduced-motion version, how it works
by keyboard and touch, do's and don'ts, and the files that build it. The shared library lives in `patterns/` at the
top of the repo, and each pack copies the patterns it uses so it works on its own.
