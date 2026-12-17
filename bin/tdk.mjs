#!/usr/bin/env node
// tdk: the Taste Design Kit command. Find a design taste by choosing "this or that", export it as a taste pack,
// and install the pack where your AI reads it. Runs offline with Node 20+ and no installed packages.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { KIT, writePack, designTypes } from '../lib/pack.mjs';
import * as T from '../lib/tastes.mjs';
import { serve, openInBrowser } from '../lib/server.mjs';

const HELP = `tdk: find your design taste and hand it to your AI

  tdk start [name]                   the easy way in: opens the start page in your browser. Picks up where you
                                     left off if that taste exists (the name is "my-taste" if you leave it out)

  tdk doctor                         check Node and where your AI tools look for skills
  tdk types                          every design type, by group

  tdk taste new <name> [--types landing,app|web|all] [--title "..."] [--author "..."]
                                 without --types, the first round page asks what you make
  tdk taste round <name> [--path quick|full] [--only <settings>] [--round N] [--port 8770] [--no-open]
                                 quick: one pair per setting (about 12 picks). full: every kind of each setting,
                                 winner stays, then a follow-up (about 50). --only type,motion_interface does a
                                 full round on just those. With no --path, the page asks.
                                     open a this-or-that round in your browser; answers save into the taste
  tdk taste apply <name> [--round N] turn a round's answers into dial settings
  tdk taste preview <name> [--port 8772] [--no-open]
                                     see the taste on its design types: is this what you meant?
  tdk taste pack <name>              write the taste pack (SKILL.md, DESIGN.md, tokens, interactions, ...)
  tdk taste check <name>             is the pack complete and valid?
  tdk taste use <name> [--into <project>] [--agent claude,agents,codex,cursor|all] [--design-md] [--no-pointer]
                                     install the pack where the project's AI reads it (default: .agents/skills
                                     for Codex and Cursor, plus .claude/skills for Claude Code)
  tdk taste list

  tdk gallery                        rebuild gallery/index.html from every taste
  tdk serve [folder] [--port 8771]   serve a folder locally (pattern demos, the gallery)
  tdk check-all                      check every taste and pattern (CI runs this)
  tdk scan                           refuse secrets, local paths and big files before publishing
`;

function args(argv) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) opt[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--')) opt[k] = argv[++i];
      else opt[k] = true;
    } else pos.push(a);
  }
  return { pos, opt };
}

const num = (v, what) => {
  if (v === undefined) return undefined;
  if (!/^\d+$/.test(String(v))) throw new Error(`${what} takes a number, e.g. ${what} 2`);
  return +v;
};
const fail = (msg) => { throw new Error(msg); };
const roundPath = (v) => {
  if (v === undefined) return undefined;
  if (v !== 'quick' && v !== 'full') fail('--path is quick or full');
  return v;
};

async function main() {
  const { pos, opt } = args(process.argv.slice(2));
  const [cmd, sub, name] = pos;
  switch (cmd) {
    case undefined: case 'help': case '--help': console.log(HELP); return;
    case 'doctor': {
      const major = +process.versions.node.split('.')[0];
      console.log(`${major >= 20 ? 'OK  ' : 'FAIL'} Node ${process.versions.node} (needs 20 or newer)`);
      const home = os.homedir();
      for (const [label, d] of [['Claude Code', '.claude/skills'], ['Agent Skills folder (Codex, Cursor)', '.agents/skills'], ['Cursor', '.cursor/skills']]) {
        const p = path.join(home, d);
        console.log(`${fs.existsSync(p) ? 'OK  ' : 'INFO'} ${label}: ~/${d}${fs.existsSync(p) ? '' : ' (not there yet, which is fine: `taste use` installs into each project)'}`);
      }
      console.log(`OK   ${T.list().length} taste(s) in tastes/, ${designTypes().types.length} design types`);
      return;
    }
    case 'start': { // one command for newcomers: make the taste if needed, then open its next round
      const name = sub || 'my-taste';
      if (!T.list().some((t) => t.name === name)) T.create(name);
      const R = await import('../lib/round.mjs');
      const { url } = await R.startRound(name, { port: num(opt.port, '--port') ?? 8770 });
      console.log(`Taste Design Kit is open in your browser: ${url}\nEverything happens on that page. Your picks save as you go.\nWhen you're done, press Ctrl+C here to stop it.`);
      if (!opt['no-open']) openInBrowser(url);
      return;
    }
    case 'types': {
      const dt = designTypes();
      for (const g of dt.groups) console.log(`${g.name} (${g.id}): ${dt.types.filter((t) => t.group === g.id).map((t) => `${t.id}`).join(', ')}`);
      return;
    }
    case 'taste': {
      if (sub === 'list' || !sub) {
        for (const t of T.list()) console.log(`${t.name.padEnd(22)} v${t.version.padEnd(7)} ${t.settled ? 'settled ' + t.settled : 'draft'.padEnd(18)}  ${t.title}`);
        return;
      }
      if (!name) throw new Error(`tdk taste ${sub} <name>`);
      if (sub === 'new') {
        const { dir, taste } = T.create(name, { title: opt.title, author: opt.author, types: opt.types });
        const nt = Object.keys(taste.types).length;
        console.log(`Started ${path.relative(KIT, dir)}${nt ? ` with ${nt} design type(s)` : ''}.\nNext, run: tdk taste round ${name}${nt ? '' : '. The first page asks what you make.'}`);
      } else if (sub === 'round') {
        const R = await import('../lib/round.mjs');
        const { url, file } = await R.startRound(name, { round: num(opt.round, '--round'), port: num(opt.port, '--port') ?? 8770, path: roundPath(opt.path), only: opt.only === true ? fail('--only needs a list of settings, like --only type,shape') : opt.only });
        console.log(`Round page: ${url}\nYour answers save to ${path.relative(KIT, file)} as you go. When you're done, hit "See my taste" on the page,\nor press Ctrl+C here and run: tdk taste apply ${name}`);
        if (!opt['no-open']) openInBrowser(url);
      } else if (sub === 'apply') {
        const R = await import('../lib/round.mjs');
        const r = R.applyRound(name, num(opt.round, '--round'));
        console.log(r.lines.join('\n'));
        console.log(`\nTo see it and check it's what you meant: tdk taste preview ${name}\nIf it is, write the pack: tdk taste pack ${name}\nIf not, do another round: tdk taste round ${name}`);
      } else if (sub === 'preview') {
        const P = await import('../lib/preview.mjs');
        const { url } = await P.startPreview(name, { port: num(opt.port, '--port') ?? 8772 });
        console.log(`Preview: ${url}\nPress Ctrl+C when you're done.`);
        if (!opt['no-open']) openInBrowser(url);
      } else if (sub === 'pack') {
        const files = writePack(T.tasteDir(name));
        console.log(`Wrote ${files.length} files in tastes/${name}/:\n  ${files.join('\n  ')}`);
        const errs = T.checkPack(name);
        console.log(errs.length ? `\nProblems:\n  ${errs.join('\n  ')}` : '\nPack check: OK');
      } else if (sub === 'check') {
        const errs = T.checkPack(name);
        console.log(errs.length ? `Problems:\n  ${errs.join('\n  ')}` : `tastes/${name}: OK`);
        if (errs.length) process.exitCode = 1;
      } else if (sub === 'use') {
        const agents = !opt.agent ? ['agents', 'claude'] : opt.agent === 'all' ? ['agents', 'claude', 'codex', 'cursor'] : String(opt.agent).split(',');
        const r = T.use(name, { into: opt.into || '.', agents, designMd: !!opt['design-md'], pointer: !opt['no-pointer'] });
        console.log(`Installed ${r.skill}:\n  ${r.done.join('\n  ')}\nNow tell your AI to "use the ${name} taste", or just ask it to design something. The skill tells it when to apply.`);
      } else throw new Error(`Unknown: tdk taste ${sub}\n\n${HELP}`);
      return;
    }
    case 'gallery': { const g = T.gallery(); console.log(`Gallery: ${g.out} (${g.count} tastes). To view it, run tdk serve . and open /gallery/`); return; }
    case 'serve': { await serve(path.resolve(sub || KIT), { port: num(opt.port, '--port') ?? 8771 }); return; }
    case 'check-all': {
      const errs = [...T.checkPatterns(), ...T.list().flatMap((t) => T.checkPack(t.name).map((e) => `tastes/${t.name}: ${e}`))];
      console.log(errs.length ? `Problems:\n  ${errs.join('\n  ')}` : `All ${T.list().length} taste(s) and every pattern: OK`);
      if (errs.length) process.exitCode = 1;
      return;
    }
    case 'scan': {
      const p = T.scan();
      console.log(p.length ? `Not ready to publish:\n  ${p.join('\n  ')}` : 'Scan: no secrets, personal file paths or big files.');
      if (p.length) process.exitCode = 1;
      return;
    }
    default: throw new Error(`Unknown command "${cmd}".\n\n${HELP}`);
  }
}

main().catch((e) => { console.error(e.message || e); process.exit(2); });
