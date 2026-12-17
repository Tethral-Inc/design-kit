// node --test test/  (no packages needed)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { dials, designTypes, writePack, KIT } from '../lib/pack.mjs';
import { validate } from '../lib/validate.mjs';
import { specimen } from '../lib/specimens.mjs';
import { planRound, derive } from '../lib/round.mjs';
import * as T from '../lib/tastes.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'tdk-'));

test('every dial has positions, a question and a round-1 pair from its positions', () => {
  for (const d of dials()) {
    assert.ok(d.ask, `${d.id} ask`);
    const ids = d.positions.map((p) => String(p.id));
    if (d.pair) for (const p of d.pair) assert.ok(ids.includes(String(p)), `${d.id} pair ${p}`);
  }
});

test('every design type names known dials and renders a specimen', () => {
  const known = new Set(dials().map((d) => d.id));
  for (const t of designTypes().types) {
    for (const d of t.dials) if (d !== '+common') assert.ok(known.has(d), `${t.id}: ${d}`);
    const html = specimen(t.id, {});
    assert.match(html, /^<!doctype html>/);
    assert.ok(!/undefined|NaN/.test(html.replace(/<script>[\s\S]*<\/script>/, '')), `${t.id} has undefined/NaN`);
  }
});

test('validator catches type, enum and required errors', () => {
  const schema = { type: 'object', required: ['a'], properties: { a: { type: 'string', enum: ['x'] } } };
  assert.equal(validate(schema, { a: 'x' }).length, 0);
  assert.ok(validate(schema, {}).length);
  assert.ok(validate(schema, { a: 'y' }).length);
});

test('patterns and the shipped tastes check clean', () => {
  assert.deepEqual(T.checkPatterns(), []);
  for (const t of T.list().filter((t) => t.settled)) assert.deepEqual(T.checkPack(t.name), [], t.name);
});

test('round 1 covers each dial once with one difference per pair', () => {
  const name = `zz-unit-${process.pid}`;
  const { dir } = T.create(name, { types: 'all' });
  try {
    const r = planRound(name, 1);
    const ds = r.pairs.map((p) => p.dial);
    assert.equal(new Set(ds).size, ds.length);
    for (const p of r.pairs) assert.notEqual(String(p.a), String(p.b));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('linked depth brings its patterns and rules', () => {
  const d = derive({ defaults: { depth_interaction: 'linked', motion_interface: 'fade' }, types: {} });
  assert.ok(d.patterns.includes('linked-depth') && d.patterns.includes('steady-bold') && d.patterns.includes('fade-others'));
  assert.ok(d.rules.some((r) => /linked/i.test(r)));
});

test('a pack written to a fresh folder self-checks and installs', () => {
  const src = path.join(KIT, 'tastes', 'calm-depth');
  const dir = path.join(tmp(), 'calm-depth');
  fs.cpSync(src, dir, { recursive: true, filter: (p) => !p.includes('reference') });
  writePack(dir);
  const tokens = JSON.parse(fs.readFileSync(path.join(dir, 'tokens.json'), 'utf8'));
  assert.ok(JSON.stringify(tokens).includes('"$type"'));
  const page = path.join(dir, 'ok.html');
  fs.writeFileSync(page, '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><style>@media (prefers-reduced-motion: reduce){*{transition:none}} :focus-visible{outline:2px solid}</style></head><body><img src="a.png" alt="A"></body></html>');
  const out = execFileSync(process.execPath, [path.join(dir, 'checks', 'check.mjs'), page], { encoding: 'utf8' });
  assert.match(out, /0 fail/);
  const proj = tmp();
  fs.writeFileSync(path.join(proj, 'AGENTS.md'), '# P\n');
  const r = T.use(dir, { into: proj, agents: ['agents'] });
  assert.ok(fs.existsSync(path.join(proj, '.agents/skills/taste-calm-depth/SKILL.md')));
  assert.ok(!fs.existsSync(path.join(proj, '.agents/skills/taste-calm-depth/rounds')));
  assert.match(fs.readFileSync(path.join(proj, 'AGENTS.md'), 'utf8'), /taste-calm-depth\/SKILL\.md/);
  assert.ok(r.done.length);
});

test('scan flags secrets and local paths', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'a.md'), 'token ghp_' + 'a'.repeat(36) + '\nC:\\Users\\someone\\x');
  const p = T.scan(d);
  assert.ok(p.some((x) => /GitHub token/.test(x)) && p.some((x) => /local path/.test(x)));
});

test('apply refuses an empty round, then writes a preview that quotes the notes', async () => {
  const { applyRound } = await import('../lib/round.mjs');
  const { previewDir } = await import('../lib/preview.mjs');
  const name = `zz-prev-${process.pid}`;
  const { dir } = T.create(name, { types: 'landing,app,deck' });
  try {
    const spec = planRound(name, 1);
    fs.writeFileSync(path.join(dir, 'rounds/r1.spec.json'), JSON.stringify(spec));
    fs.writeFileSync(path.join(dir, 'rounds/r1.json'), JSON.stringify({ answers: {} }));
    assert.throws(() => applyRound(name, 1), /no answers/);
    const answers = Object.fromEntries(spec.pairs.map((p, i) => [p.id, { pick: i % 2 ? 'a' : 'b', note: i === 0 ? 'more punch' : '' }]));
    fs.writeFileSync(path.join(dir, 'rounds/r1.json'), JSON.stringify({ answers }));
    applyRound(name, 1);
    const html = fs.readFileSync(path.join(previewDir(name), 'index.html'), 'utf8');
    assert.match(html, /What changed in round 1/);
    assert.match(html, /more punch/);
    assert.match(html, /by Tethral, Inc\./);
    assert.match(html, /Copy my taste/);
    const md = fs.readFileSync(path.join(previewDir(name), 'TASTE.md'), 'utf8');
    assert.match(md, /^# Design taste: /);
    assert.match(md, /Made with Taste Design Kit by Tethral, Inc\./);
    assert.ok(!/overall settings only/.test(html + md), 'no "overall settings only" lines');
    assert.ok(fs.readdirSync(previewDir(name)).filter((f) => f.endsWith('.html')).length >= 4);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(path.join(KIT, '.tdk', name), { recursive: true, force: true });
  }
});

test('DESIGN.md quotes its strings and uses the spec section names in order', () => {
  const md = fs.readFileSync(path.join(KIT, 'tastes/calm-depth/DESIGN.md'), 'utf8');
  assert.match(md, /^---\nversion: alpha\nname: "/);
  assert.match(md, /\ndescription: "/);
  const order = ['Overview', 'Colors', 'Typography', 'Layout', 'Elevation & Depth', 'Shapes', 'Motion', "Do's and Don'ts"];
  const found = [...md.matchAll(/^## (.+)$/gm)].map((m) => m[1]).filter((h) => order.includes(h));
  assert.deepEqual(found, order.filter((h) => found.includes(h)));
});

test('install puts Codex and Cursor skills in .agents/skills, once', () => {
  const proj = tmp();
  const r = T.use('calm-depth', { into: proj, agents: ['agents', 'codex', 'claude'], pointer: false });
  assert.deepEqual(r.done.map((d) => d.replace(/\\/g, '/')).sort(), ['.agents/skills/taste-calm-depth', '.claude/skills/taste-calm-depth']);
});

test('the local server only answers its own pages', async () => {
  const { serve } = await import('../lib/server.mjs');
  const s = await serve(KIT, { port: 8799, quiet: true, routes: { 'POST /api/x': () => ({ ok: true }) } });
  const post = (headers) => fetch('http://127.0.0.1:8799/api/x', { method: 'POST', headers, body: '{}' }).then((r) => r.status);
  try {
    assert.equal(await post({ 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:8799' }), 200);
    assert.equal(await post({ 'Content-Type': 'text/plain' }), 415);
    assert.equal(await post({ 'Content-Type': 'application/json', Origin: 'https://example.com' }), 403);
    assert.equal(await fetch('http://127.0.0.1:8799/%E0%A4%A').then((r) => r.status), 400);
  } finally { s.close(); }
});

// a scripted run through a full round: pick(match, i) answers each pair
const runFull = (replay, plan, pick) => {
  const log = [];
  for (let r = replay(plan, log), i = 0; !r.done; r = replay(plan, log), i++) {
    const m = r.next;
    log.push({ dial: m.dial, stage: m.stage, a: m.a, b: m.b, type: m.type, pick: pick(m, i), note: '' });
  }
  return { log, ...replay(plan, log) };
};

test('full path: the winner stays, every kind gets a turn, then a follow-up inside the winner', async () => {
  const { replay } = await import('../lib/tournament.mjs');
  const plan = { base: {}, dials: [{ id: 'type', types: ['landing', 'app'],
    kinds: [{ id: 'grotesk' }, { id: 'serif' }, { id: 'mono' }, { id: 'slab' }],
    variants: { serif: [{ id: 'source-serif-4' }, { id: 'eb-garamond' }, { id: 'lora' }] } }] };
  // serif beats grotesk and then holds on the left against the rest
  const r = runFull(replay, plan, (m) => (m.stage === 'kind' ? (m.b === 'serif' ? 'b' : m.a === 'serif' ? 'a' : 'b') : 'b'));
  assert.deepEqual(r.log.filter((e) => e.stage === 'kind').map((e) => `${e.a}/${e.b}`), ['grotesk/serif', 'serif/mono', 'serif/slab']);
  assert.deepEqual(r.log.filter((e) => e.stage === 'variant').map((e) => `${e.a}/${e.b}`), ['source-serif-4/eb-garamond', 'eb-garamond/lora']);
  assert.equal(r.results.type.kind, 'serif');
  assert.equal(r.results.type.variant, 'lora');
  assert.deepEqual(r.log.map((e) => e.type), ['landing', 'app', 'landing', 'app', 'landing']); // types take turns
  // "both" keeps the one on the left and remembers the other
  const both = runFull(replay, plan, (m, i) => (i === 0 ? 'both' : 'a'));
  assert.equal(both.results.type.kind, 'grotesk');
  assert.deepEqual(both.results.type.also, ['serif']);
  // "neither" every time leaves it unsettled, but still shows every kind
  const none = runFull(replay, plan, () => 'neither');
  assert.equal(none.results.type.unsettled, true);
  assert.deepEqual([...new Set(none.log.flatMap((e) => [e.a, e.b]))].sort(), ['grotesk', 'mono', 'serif', 'slab']);
});

test('full path: plan, page settings and apply carry fonts and follow-ups into the pack', async () => {
  const { planFull, cleanSettings, applyRound } = await import('../lib/round.mjs');
  const { replay } = await import('../lib/tournament.mjs');
  assert.deepEqual(planFull('calm-depth', 1, { only: 'fonts, Shape' }).dials.map((d) => d.id), ['type', 'shape']);
  assert.throws(() => planFull('calm-depth', 1, { only: 'nope' }), /isn't a setting/);
  assert.deepEqual(cleanSettings({ type: 'serif', shape: '<script>', variants: { type: 'lora', shape: 'x' }, colors: ['#0073E9', 'red', '#fff'] }), { type: 'serif', variants: { type: 'lora' }, colors: ['#0073e9'] });
  const name = `zz-full-${process.pid}`;
  const { dir } = T.create(name, { types: 'landing,app' });
  const proj = tmp();
  try {
    const spec = planFull(name, 1);
    const typeDial = spec.dials.find((d) => d.id === 'type');
    assert.equal(typeDial.kinds.length, 8);
    assert.deepEqual(typeDial.kinds.slice(0, 2).map((k) => k.id), dials().find((d) => d.id === 'type').pair.map(String));
    const r = runFull(replay, spec, (m) => (m.dial === 'type' && m.stage === 'kind' ? (m.b === 'mono' ? 'b' : m.a === 'mono' ? 'a' : 'b') : 'b'));
    fs.writeFileSync(path.join(dir, 'rounds/r1.spec.json'), JSON.stringify(spec));
    fs.writeFileSync(path.join(dir, 'rounds/r1.json'), JSON.stringify({ path: 'full', log: r.log }));
    applyRound(name, 1);
    const taste = JSON.parse(fs.readFileSync(path.join(dir, 'taste.json'), 'utf8'));
    assert.equal(taste.defaults.type, 'mono');
    assert.equal(taste.variants.type, r.results.type.variant);
    assert.deepEqual(validate(JSON.parse(fs.readFileSync(path.join(KIT, 'schemas/taste.schema.json'), 'utf8')), taste), []);
    writePack(dir);
    const fonts = fs.readdirSync(path.join(dir, 'fonts'));
    assert.ok(fonts.some((f) => f.endsWith('.woff2')) && fonts.some((f) => f.endsWith('-OFL.txt')), fonts.join(', '));
    assert.match(fs.readFileSync(path.join(dir, 'tokens.css'), 'utf8'), /@font-face\{font-family:"[^"]+";src:url\("fonts\//);
    assert.deepEqual(T.checkPack(name), []);
    T.use(name, { into: proj, agents: ['claude'], pointer: false });
    assert.ok(fs.readdirSync(path.join(proj, `.claude/skills/taste-${name}/fonts`)).some((f) => f.endsWith('.woff2')));
    // a follow-up that doesn't belong to its kind is caught
    taste.variants.type = 'lora';
    fs.writeFileSync(path.join(dir, 'taste.json'), JSON.stringify(taste));
    assert.match(T.checkPack(name).join('\n'), /variants\.type/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(path.join(KIT, '.tdk', name), { recursive: true, force: true });
  }
});

test('every catalogued font ships with its licence', () => {
  const cat = JSON.parse(fs.readFileSync(path.join(KIT, 'catalog/fonts.json'), 'utf8'));
  for (const f of cat.fonts) {
    for (const file of [f.file, f.bold_file].filter(Boolean)) assert.ok(fs.existsSync(path.join(KIT, 'fonts', file)), file);
    assert.ok(fs.existsSync(path.join(KIT, f.license_file)), f.license_file);
    assert.equal(f.license, 'OFL-1.1');
  }
});

test('own colours are kept exactly, with readable text shades, and change what a round asks', async () => {
  const { lookFor, contrast } = await import('../lib/looks.mjs');
  const { planRound, planFull, dialsFor } = await import('../lib/round.mjs');
  for (const c of ['#0073e9', '#ffd23f', '#060f1e']) for (const mode of ['light', 'dark']) for (const amount of ['touch', 'blocks', 'wash']) {
    const l = lookFor({ colors: [c, '#d4ebff'], mode, neutrals: 'warm', color_amount: amount }).colors;
    assert.equal(l.accent, c);
    assert.equal(l.accent2, '#d4ebff');
    assert.ok(contrast(l.accent_text, l.surface) >= 4.5, `${c} ${mode} link text`);
    assert.ok(contrast(l.ink3, l.ground) >= 4.5 && contrast(l.ink3, l.surface) >= 4.5, `${c} ${mode} ${amount} quiet text`);
    assert.ok(contrast(l.on_accent, l.accent) >= 3, `${c} text on it`);
  }
  assert.ok(!dialsFor('landing', true).includes('palette') && dialsFor('landing', true).includes('neutrals'));
  const name = `zz-own-${process.pid}`;
  const { dir, taste } = T.create(name);
  try {
    assert.deepEqual(taste.types, {});
    const t = { ...taste, types: { landing: {}, app: {} }, colors: ['#0073e9'], defaults: { ...taste.defaults, palette: 'own' } };
    const q = planRound(name, 1, { taste: t }).pairs.map((p) => p.dial);
    assert.ok(!q.includes('palette') && q.includes('neutrals') && q.includes('color_amount'), q.join(','));
    const f = planFull(name, 1, { taste: t });
    assert.deepEqual(f.base.colors, ['#0073e9']);
    assert.ok(!f.dials.some((d) => d.id === 'palette'));
    assert.throws(() => planFull(name, 1, { taste: { ...t, colors: undefined }, only: 'neutrals' }), /without your own colours/);
    fs.writeFileSync(path.join(dir, 'taste.json'), JSON.stringify({ ...t, colors: ['blue'] }));
    assert.match(T.checkPack(name).join('\n'), /colors: one to three colours/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a pack carries TASTE.md and the credit, and the kit pages carry the badge', () => {
  const dir = path.join(tmp(), 'calm-depth');
  fs.cpSync(path.join(KIT, 'tastes', 'calm-depth'), dir, { recursive: true });
  writePack(dir);
  const md = fs.readFileSync(path.join(dir, 'TASTE.md'), 'utf8');
  assert.match(md, /## Colours[\s\S]*## Fonts[\s\S]*## The basics/);
  assert.match(md, /fonts\.google\.com\/specimen\/Inter/);
  for (const f of ['TASTE.md', 'SKILL.md', 'DESIGN.md', 'tokens.css']) assert.match(fs.readFileSync(path.join(dir, f), 'utf8'), /Taste Design Kit by Tethral, Inc\./, f);
  assert.ok(fs.existsSync(path.join(KIT, 'brand', 'tethral-mark.png')));
  assert.match(fs.readFileSync(path.join(KIT, 'LICENSE'), 'utf8'), /Copyright \(c\) 2026 Tethral, Inc\./);
});

test('a background glow only comes from the background question', async () => {
  const { specimen } = await import('../lib/specimens.mjs');
  const glowy = /body\[data-(depth|tex)=[^\]]+\][^{]*\{[^}]*radial-gradient/;
  const page = specimen('landing', { depth_layers: 'layered', texture: 'glass' });
  assert.ok(!glowy.test(page), 'layered depth and glass add no glow of their own');
  assert.match(page, /data-bg="plain"/);
  assert.match(specimen('landing', { backdrop: 'pattern', variants: { backdrop: 'grid' } }), /data-bg="pattern" data-bgv="grid"/);
  const { planRound } = await import('../lib/round.mjs');
  assert.ok(planRound('zz', 1, { taste: { types: { landing: {} }, defaults: {} } }).pairs.some((p) => p.dial === 'backdrop'));
});
