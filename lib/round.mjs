// This-or-that rounds: plan pairs that differ in one dial, serve the pick page, save answers, apply them.
// Built in: change one thing per pair; label what's held still;
// free-text notes carry the turning points; later pairs build on earlier answers; offer an in-between position.
import fs from 'node:fs';
import path from 'node:path';
import { KIT, dials, designTypes } from './pack.mjs';
import { tasteDir, loadTaste } from './tastes.mjs';
import { specimen, frameFor } from './specimens.mjs';
import { serve } from './server.mjs';
import { settings, ownColors, lookFor, readable, DIAL_DEFAULTS } from './looks.mjs';
import { writePreview } from './preview.mjs';
import { replay, estimate } from './tournament.mjs';
import { badge, kitHead, kitPicker } from './brand.mjs';

const ORDER = ['expression', 'mode', 'palette', 'density', 'type', 'shape', 'depth_layers', 'depth_interaction', 'motion_interface', 'motion_pictures', 'texture', 'backdrop', 'imagery', 'pace'];
const MAX_PAIRS = 12;
const TRY = { depth_interaction: 'Point at the rows or menu items in each, and move between them.', motion_interface: 'Point at the buttons, cards and rows in each.',
  motion_pictures: 'Watch each for a few seconds.', pace: 'Watch each for a few seconds.' };
// layouts where a dial's difference can be seen at all
const SHOWN = { depth_interaction: ['page:landing', 'page:portfolio', 'app:projects'] };
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

/** The settings a design type uses. With someone's own colours, the colour family gives way to two colour settings. */
export function dialsFor(typeId, own = false) {
  const dt = designTypes();
  const t = dt.types.find((x) => x.id === typeId);
  return withOwn([...new Set(t.dials.flatMap((d) => (d === '+common' ? dt.common_dials : [d])))], own);
}
const withOwn = (list, own) => (own ? list.flatMap((d) => (d === 'palette' ? ['neutrals', 'color_amount'] : [d])) : list);
const hasOwn = (taste) => ownColors(taste.colors).length > 0;

function answeredSoFar(dir, taste) {
  const all = new Set(), byType = new Set();
  for (const r of taste.rounds || []) {
    const spec = path.join(dir, r.file.replace(/\.json$/, '.spec.json'));
    const ans = path.join(dir, r.file);
    if (!fs.existsSync(spec) || !fs.existsSync(ans)) continue;
    const s = readJson(spec), a = readJson(ans);
    if (s.path === 'full') { // a full round sets each setting everywhere
      for (const [id, res] of Object.entries(replay(s, a.log || []).results)) if (res.kind || res.unsettled) all.add(id);
      continue;
    }
    for (const p of s.pairs) {
      if (!a.answers?.[p.id]) continue;
      if (p.scope === 'all') all.add(p.dial); else byType.add(`${p.type}|${p.dial}`);
    }
  }
  return { all, byType };
}

function shown(typeId, dial) {
  if (!SHOWN[dial]) return true;
  const t = designTypes().types.find((x) => x.id === typeId);
  return SHOWN[dial].includes(`${t.layout}:${t.variant}`) || SHOWN[dial].includes(t.layout);
}

export function planRound(name, roundNo, { taste: given } = {}) {
  const dir = tasteDir(name);
  const taste = given || loadTaste(name);
  const own = hasOwn(taste), order = withOwn(ORDER, own), colors = ownColors(taste.colors);
  const types = Object.keys(taste.types || {});
  if (!types.length) throw new Error(`${name} has no design types yet. Add some under "types" in its taste.json.`);
  const D = Object.fromEntries(dials().map((d) => [d.id, d]));
  const current = (t) => ({ ...DIAL_DEFAULTS, ...taste.defaults, ...Object.fromEntries(Object.entries(taste.types[t] || {}).filter(([k]) => k !== 'notes')) });
  const { all, byType } = answeredSoFar(dir, taste);
  const pairs = [];
  if (!all.size && !(taste.rounds || []).length) { // round 1: every dial once, spread across the chosen types
    let ti = 0;
    for (const dial of order) {
      const fits = types.filter((t) => dialsFor(t, own).includes(dial) && shown(t, dial));
      if (!fits.length || !D[dial].pair) continue;
      const t = fits[ti++ % fits.length];
      pairs.push({ dial, type: t, scope: 'all', a: D[dial].pair[0], b: D[dial].pair[1], base: { ...current(t), variants: { ...(taste.variants || {}) }, colors } });
    }
  } else { // later rounds: each type on its own, starting from what's known, one step to a neighbour position
    const queue = [];
    for (const dial of order) for (const t of types) {
      if (!dialsFor(t, own).includes(dial) || !shown(t, dial) || byType.has(`${t}|${dial}`) || !D[dial].pair) continue;
      const pos = D[dial].positions.map((p) => p.id);
      const now = String(current(t)[dial]);
      const i = Math.max(0, pos.indexOf(now));
      const other = pos[i + 1] ?? pos[i - 1];
      queue.push({ dial, type: t, scope: 'type', a: now, b: other, base: { ...current(t), variants: { ...(taste.variants || {}) }, colors } });
    }
    // round-robin over types; each type takes the unanswered dial asked least so far this round
    const byT = new Map();
    for (const q of queue) (byT.get(q.type) || byT.set(q.type, []).get(q.type)).push(q);
    const used = {};
    while (pairs.length < MAX_PAIRS && [...byT.values()].some((l) => l.length)) {
      for (const list of byT.values()) {
        if (!list.length || pairs.length >= MAX_PAIRS) continue;
        list.sort((x, y) => (used[x.dial] || 0) - (used[y.dial] || 0) || order.indexOf(x.dial) - order.indexOf(y.dial));
        const q = list.shift();
        used[q.dial] = (used[q.dial] || 0) + 1;
        pairs.push(q);
      }
    }
  }
  const out = pairs.slice(0, all.size || (taste.rounds || []).length ? MAX_PAIRS : order.length).map((p, i) => {
    const d = D[p.dial];
    const pn = (id) => d.positions.find((x) => x.id === String(id))?.name || id;
    const held = dialsFor(p.type, own).filter((x) => x !== p.dial).map((x) => `${D[x].name}: ${D[x].positions.find((q) => q.id === String(p.base[x]))?.name || p.base[x]}`);
    return { id: `p${i + 1}`, ...p, question: d.ask, try: TRY[p.dial] || '', differs: `${d.name}: ${pn(p.a)} vs ${pn(p.b)}`, a_name: pn(p.a), b_name: pn(p.b),
      a_means: d.positions.find((x) => x.id === String(p.a))?.means, b_means: d.positions.find((x) => x.id === String(p.b))?.means, held,
      type_name: designTypes().types.find((t) => t.id === p.type).name, frame: frameFor(p.type) };
  });
  if (!out.length) throw new Error(`Every dial is answered for every design type in ${name}, so there's nothing left to ask. Write the pack: tdk taste pack ${name}`);
  return { round: roundNo, taste: name, made: new Date().toISOString(), pairs: out };
}

// the full path asks every setting in this order, so the looks that matter most (colour, fonts) carry forward first
const FULL_ORDER = ['expression', 'mode', 'palette', 'type', 'shape', 'density', 'depth_layers', 'texture', 'backdrop', 'imagery', 'depth_interaction', 'motion_interface', 'motion_pictures', 'pace'];

/** A full-path plan: every kind of each setting (winner stays), then a follow-up inside the winning kind. */
export function planFull(name, roundNo, { only, taste: given } = {}) {
  const taste = given || loadTaste(name);
  const own = hasOwn(taste), order = withOwn(FULL_ORDER, own);
  const types = Object.keys(taste.types || {});
  if (!types.length) throw new Error(`${name} has no design types yet. Add some under "types" in its taste.json.`);
  const D = Object.fromEntries(dials().map((d) => [d.id, d]));
  // take ids or the names people see on the page, so --only fonts works as well as --only type
  const byName = (w) => D[w] ? w : dials().find((d) => d.name.toLowerCase() === w.toLowerCase())?.id || w;
  const want = only ? String(only).split(',').map((x) => byName(x.trim())).filter(Boolean) : null;
  if (want) for (const w of want) if (!D[w] || !order.includes(w)) throw new Error(`"${w}" isn't a setting you can go deeper on${D[w]?.own_colors ? ' without your own colours' : ''}. Try: ${order.join(', ')}`);
  const out = [];
  for (const id of order) {
    if (want && !want.includes(id)) continue;
    const d = D[id];
    const on = types.filter((t) => dialsFor(t, own).includes(id) && shown(t, id));
    if (!on.length || !d.pair) continue;
    const kinds = d.positions.filter((p) => p.kind !== false);
    const first = d.pair.map((x) => kinds.find((p) => p.id === x)).filter(Boolean);
    const order = [...first, ...kinds.filter((p) => !d.pair.includes(p.id))];
    out.push({ id, name: d.name, ask: d.ask, try: TRY[id] || '', types: on,
      kinds: order.map((p) => ({ id: p.id, name: p.name, means: p.means })),
      variants: Object.fromEntries(kinds.filter((p) => p.variants && p.variants.length > 1).map((p) => [p.id, p.variants.map((v) => ({ id: v.id, name: v.name, means: v.means }))])) });
  }
  if (!out.length) throw new Error(`None of ${name}'s design types use ${want ? want.join(', ') : 'these settings'}.`);
  const tname = Object.fromEntries(designTypes().types.map((t) => [t.id, t.name]));
  return { path: 'full', round: roundNo, taste: name, made: new Date().toISOString(), only: want || undefined,
    base: { ...DIAL_DEFAULTS, ...taste.defaults, variants: { ...(taste.variants || {}) }, colors: ownColors(taste.colors) }, types, type_names: tname, frames: Object.fromEntries(types.map((t) => [t, frameFor(t)])), dials: out };
}

/** Settings from the page, cut down to real dial positions and follow-ups, before drawing a sample. */
export function cleanSettings(s) {
  const out = { variants: {}, colors: [] };
  if (!s || typeof s !== 'object') return out;
  out.colors = ownColors(s.colors);
  for (const d of dials()) {
    const pos = d.positions.find((p) => p.id === String(s[d.id]));
    if (!pos) continue;
    out[d.id] = pos.id;
    const v = s.variants && s.variants[d.id];
    if (v && (pos.variants || []).some((x) => x.id === v)) out.variants[d.id] = v;
  }
  return out;
}

const sameStep = (x, y) => x.dial === y.dial && x.stage === y.stage && x.a === y.a && x.b === y.b && x.pick === y.pick;
const isPrefix = (x, y) => x.length <= y.length && x.every((e, i) => sameStep(e, y[i]));

export async function startRound(name, { round, port = 8770, path: chosen, only } = {}) {
  const dir = tasteDir(name);
  const taste = loadTaste(name);
  const n = round || (taste.rounds || []).length + 1;
  const specFile = path.join(dir, 'rounds', `r${n}.spec.json`);
  const ansFile = path.join(dir, 'rounds', `r${n}.json`);
  const work = path.join(KIT, '.tdk', name, `r${n}`);
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  if (chosen && !['quick', 'full'].includes(chosen)) throw new Error('--path is quick or full');
  let spec = fs.existsSync(specFile) ? readJson(specFile) : null;
  const saved = () => (fs.existsSync(ansFile) ? readJson(ansFile) : spec && spec.path === 'full' ? { log: [] } : { answers: {} });
  const pageFor = (sp) => (sp.path === 'full' ? 'full.html' : 'quick.html');
  const build = () => {
    const data = (x) => JSON.stringify(x).replace(/</g, '\\u003c');
    if (spec.path === 'full') {
      fs.writeFileSync(path.join(work, 'full.html'), FULL_PAGE.replace('/*PLAN*/null', data({ ...spec, title: taste.title, saved: saved() })).replace('/*REPLAY*/', replay.toString()));
    } else {
      for (const p of spec.pairs) {
        fs.writeFileSync(path.join(work, `${p.id}-a.html`), specimen(p.type, { ...p.base, [p.dial]: p.a }));
        fs.writeFileSync(path.join(work, `${p.id}-b.html`), specimen(p.type, { ...p.base, [p.dial]: p.b }));
      }
      fs.writeFileSync(path.join(work, 'quick.html'), PAGE.replace('/*SPEC*/null', data({ ...spec, title: taste.title, saved: saved() })));
    }
    fs.writeFileSync(path.join(work, 'index.html'), `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${pageFor(spec)}"><title>This or that</title>`);
  };
  const make = (p) => {
    spec = p === 'full' ? planFull(name, n, { only }) : planRound(name, n);
    fs.mkdirSync(path.dirname(specFile), { recursive: true });
    fs.writeFileSync(specFile, JSON.stringify(spec, null, 1));
    build();
  };
  const known = new Set(designTypes().types.map((t) => t.id));
  // a copy of the taste with the types and colours picked on the start page, to count picks before anything is saved
  const tryOn = (ids, colors) => {
    const t = { ...loadTaste(name) };
    const first = !(t.rounds || []).length;
    t.types = first ? Object.fromEntries(ids.map((id) => [id, t.types[id] || {}])) : { ...t.types, ...Object.fromEntries(ids.filter((id) => !t.types[id]).map((id) => [id, {}])) };
    const c = ownColors(colors);
    if (c.length) { t.colors = c; t.defaults = { ...t.defaults, palette: 'own', neutrals: t.defaults.neutrals || 'plain', color_amount: t.defaults.color_amount || 'touch' }; if (t.variants) { t.variants = { ...t.variants }; delete t.variants.palette; } }
    else if (t.colors) { delete t.colors; t.defaults = { ...t.defaults, palette: t.defaults.palette === 'own' ? 'neutral' : t.defaults.palette }; delete t.defaults.neutrals; delete t.defaults.color_amount; }
    return t;
  };
  if (!spec && (chosen || only)) {
    if (!Object.keys(taste.types || {}).length) throw new Error(`${name} doesn't have any design types yet. Run \`tdk taste round ${name}\` without --path and the first page asks what you make.`);
    make(only ? 'full' : chosen);
  } else if (spec) build();
  else { // the start page: what you make, your colours, quick or full
    const dt = designTypes();
    fs.writeFileSync(path.join(work, 'index.html'), START.replace('/*START*/null', JSON.stringify({
      title: taste.title, round: n, chosen: Object.keys(taste.types || {}), locked: (taste.rounds || []).length ? Object.keys(taste.types || {}) : [],
      colors: ownColors(taste.colors), groups: dt.groups, types: dt.types.map((t) => ({ id: t.id, name: t.name, group: t.group, frame: frameFor(t.id) })),
    }).replace(/</g, '\\u003c')));
  }
  await serve(KIT, {
    port, quiet: true,
    routes: {
      // how many picks each path would take, for the types and colours ticked so far
      'GET /api/estimate': (_, url) => {
        const t = tryOn((url.searchParams.get('types') || '').split(',').filter((x) => known.has(x)), (url.searchParams.get('colors') || '').split(','));
        let quick = 0, full = 0;
        try { quick = planRound(name, n, { taste: t }).pairs.length; } catch { /* nothing to ask */ }
        try { full = estimate(planFull(name, n, { taste: t })); } catch { /* nothing to ask */ }
        return { ok: true, quick, full };
      },
      // how someone's colour behaves on light and dark pages: the text that goes on it, and a readable shade for text in it
      'GET /api/colours': (_, url) => {
        const c = ownColors((url.searchParams.get('c') || '').split(','));
        if (!c.length) return { ok: true };
        const m = (mode) => { const l = lookFor({ colors: c, mode }).colors; return { accent: l.accent, on_accent: l.on_accent, accent_text: l.accent_text, surface: l.surface, ink: l.ink }; };
        return { ok: true, light: m('light'), dark: m('dark') };
      },
      'POST /api/start': (body) => {
        if (spec) return { ok: true, url: pageFor(spec) };
        const ids = (Array.isArray(body?.types) ? body.types : []).map(String).filter((x) => known.has(x));
        const mine = Array.isArray(body?.colors) && body.colors.length;
        if (mine && !ownColors(body.colors).length) throw new Error('Write your main colour like #0073e9.');
        const t = tryOn(ids, mine ? body.colors : []);
        if (!Object.keys(t.types).length) throw new Error('Pick at least one thing you make.');
        t.unsettled = (t.unsettled || []).filter((u) => !/\(no rounds yet\)/.test(u));
        fs.writeFileSync(path.join(dir, 'taste.json'), JSON.stringify(t, null, 2) + '\n');
        make(body.path === 'full' ? 'full' : 'quick');
        return { ok: true, url: pageFor(spec) };
      },
      'GET /api/answers': () => saved(),
      'GET /api/specimen': (_, url) => {
        const html = specimen(url.searchParams.get('t'), cleanSettings(JSON.parse(url.searchParams.get('s') || '{}')));
        // still: a thumbnail on the start page, so nothing moves
        return { html: url.searchParams.get('still') ? html.replace('</head>', '<style>*,*::before,*::after{animation:none!important;transition:none!important}</style></head>') : html };
      },
      'POST /api/answers': (body) => {
        if (!spec) throw new Error('Pick quick or full first');
        if (spec.path === 'full') {
          if (!body || !Array.isArray(body.log)) throw new Error('no picks');
          const log = body.log.map((e) => ({ dial: String(e.dial), stage: e.stage === 'variant' ? 'variant' : 'kind', a: String(e.a), b: String(e.b),
            pick: ['a', 'b', 'both', 'neither'].includes(e.pick) ? e.pick : 'neither', note: String(e.note || '').slice(0, 2000), type: String(e.type || '') }));
          const kept = log.slice(0, replay(spec, log).used);
          const old = saved().log || [];
          if (!isPrefix(old, kept) && !body.rewound) throw new Error('This round changed in another tab. Reload the page to pick up from there.');
          fs.writeFileSync(ansFile, JSON.stringify({ round: n, taste: name, path: 'full', saved: new Date().toISOString(), done: !!body.done, log: kept }, null, 1));
          return { ok: true, count: kept.length };
        }
        if (!body || typeof body.answers !== 'object') throw new Error('no answers');
        // merge, never wipe: a second or stale tab can add and change answers but not remove them
        const old = fs.existsSync(ansFile) ? readJson(ansFile).answers || {} : {};
        const clean = { round: n, taste: name, saved: new Date().toISOString(), done: !!body.done, answers: { ...old } };
        for (const p of spec.pairs) {
          const a = body.answers[p.id];
          if (!a) continue;
          const note = String(a.note || '').slice(0, 2000);
          if (['a', 'b', 'both', 'neither'].includes(a.pick)) clean.answers[p.id] = { pick: a.pick, note };
          else if (old[p.id]) clean.answers[p.id] = { ...old[p.id], note }; // a note typed before or after picking
        }
        fs.writeFileSync(ansFile, JSON.stringify(clean, null, 1));
        return { ok: true, count: Object.keys(clean.answers).length };
      },
      // the person pressed "See my taste" on the finished round
      'POST /api/apply': () => {
        const r = applyRound(name, n);
        return { ok: true, preview: `/.tdk/${name}/preview/`, lines: r.lines };
      },
    },
  });
  return { url: `http://127.0.0.1:${port}/.tdk/${name}/r${n}/`, file: ansFile };
}

// ---------------------------------------------------------------- apply answers

const RULES = {
  noScale: 'No text scaling in hover or motion. Move text, don\'t scale it: browsers draw scaled text soft while it moves.',
  idle3d: '3D only while idle. Anything that tilts must face you and lie flat when the pointer or focus reaches it.',
  linked: 'Every menu that controls a picture is linked to it, in depth, both ways.',
  bold: 'Bold is real weight, with the width held steady (a hidden bold copy), never an outline on the letters.',
  calm: 'Calm controls, moving pictures. Ambient motion belongs to previews and visuals, never to buttons or rows.',
};

export function derive(taste) {
  const all = [taste.defaults, ...Object.values(taste.types || {}).map((t) => ({ ...taste.defaults, ...t }))];
  const any = (k, ...v) => all.some((s) => v.includes(String(s[k])));
  const patterns = new Set(taste.patterns || []), rules = new Set(taste.rules || []);
  if (any('depth_interaction', 'linked')) { patterns.add('linked-depth'); patterns.add('steady-bold'); rules.add(RULES.linked); rules.add(RULES.bold); }
  if (any('depth_interaction', 'lift') || any('motion_interface', 'lift')) patterns.add('lift');
  if (any('motion_interface', 'fade')) patterns.add('fade-others');
  if (any('motion_interface', 'playful')) patterns.add('springy');
  if (any('depth_layers', 'layered', 'world')) { patterns.add('idle-tilt'); rules.add(RULES.idle3d); }
  if (any('motion_pictures', 'ambient')) { patterns.add('ambient-preview'); if (!any('motion_interface', 'playful')) rules.add(RULES.calm); }
  if (!any('motion_interface', 'playful')) rules.add(RULES.noScale);
  return { patterns: [...patterns], rules: [...rules] };
}

function summaryOf(taste) {
  const D = Object.fromEntries(dials().map((d) => [d.id, d]));
  // lower-case for the middle of a sentence, but keep names like "3D" as they are
  const n = (k) => String(D[k]?.positions.find((p) => p.id === String(taste.defaults[k]))?.name || taste.defaults[k] || '').split(' ').map((w) => (/[A-Z].*[A-Z]|\d/.test(w) ? w : w.toLowerCase())).join(' ');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const colour = hasOwn(taste) ? `your own colours (${ownColors(taste.colors).join(', ')}) on ${n('neutrals') || 'plain grey'}, ${n('color_amount') || 'a touch'} of it,` : `${n('palette')} colours`;
  return `${cap(n('expression'))} and ${n('density')}, ${colour} in ${n('mode')} mode, ${n('type')} type and ${n('shape')} corners. `
    + `Depth: ${n('depth_layers')}, ${n('depth_interaction') === 'none' ? 'no depth response' : n('depth_interaction') + ' when you point'}. `
    + `Pictures: ${n('motion_pictures')}. Controls: ${n('motion_interface')}. Surfaces: ${n('texture')}. Background: ${n('backdrop')}. Imagery: ${n('imagery')}.`;
}

// what a full round decided, written into the taste: each setting's winner everywhere, plus its follow-up pick
function fullLines(taste, spec, ans, lines, notes, name, n) {
  const r = replay(spec, ans.log || []);
  if (!r.used) throw new Error(`Round ${n} has no picks yet. Make your picks on the round page first (tdk taste round ${name}).`);
  taste.variants = taste.variants || {};
  for (const d of spec.dials) {
    const res = r.results[d.id];
    const kn = (id) => d.kinds.find((k) => k.id === id)?.name || id;
    if (!res || (!res.kind && !res.unsettled)) { lines.push(`  ${d.name}: not reached yet, left as it was`); continue; }
    if (res.notes.length) notes.push(`${d.name}: ${res.notes.join(' / ')}`);
    if (res.unsettled) {
      taste.unsettled = [...new Set([...(taste.unsettled || []), `${d.name}: none of the kinds felt right${res.notes.length ? ` ("${res.notes.join(' / ')}")` : ''}`])];
      lines.push(`  ${d.name}: none felt right, left unsettled`);
      continue;
    }
    taste.defaults[d.id] = res.kind;
    const vn = res.variant && (d.variants[res.kind] || []).find((v) => v.id === res.variant)?.name;
    if (res.variant) taste.variants[d.id] = res.variant; else delete taste.variants[d.id];
    lines.push(`  ${d.name}: ${kn(res.kind)}${vn ? ` (${vn})` : ''}, everywhere${res.also.length ? `. You also liked ${res.also.map(kn).join(', ')}` : ''}`);
  }
  if (!Object.keys(taste.variants).length) delete taste.variants;
}

export function applyRound(name, round) {
  const dir = tasteDir(name);
  const taste = loadTaste(name);
  const rdir = path.join(dir, 'rounds');
  const n = round || Math.max(0, ...(fs.existsSync(rdir) ? fs.readdirSync(rdir) : []).map((f) => +(f.match(/^r(\d+)\.json$/) || [])[1] || 0));
  if (!n || !fs.existsSync(path.join(rdir, `r${n}.json`))) throw new Error(`There are no answers to apply yet. Run a round first: tdk taste round ${name}`);
  const spec = readJson(path.join(dir, 'rounds', `r${n}.spec.json`));
  const ans = readJson(path.join(dir, 'rounds', `r${n}.json`));
  const lines = [], notes = [];
  if (spec.path === 'full') fullLines(taste, spec, ans, lines, notes, name, n);
  else if (!Object.values(ans.answers || {}).some((a) => a && a.pick)) throw new Error(`Round ${n} has no answers yet. Make your picks on the round page first (tdk taste round ${name}).`);
  for (const p of spec.pairs || []) {
    const a = ans.answers[p.id];
    if (!a) { lines.push(`  ${p.id} ${p.differs}: not answered`); continue; }
    const where = p.scope === 'all' ? taste.defaults : (taste.types[p.type] ||= {});
    if ((a.pick === 'a' || a.pick === 'b') && (a.pick === 'a' ? p.a : p.b) != null) {
      where[p.dial] = String(a.pick === 'a' ? p.a : p.b);
      lines.push(`  ${p.differs} on ${p.type_name}: ${a.pick === 'a' ? p.a_name : p.b_name}${p.scope === 'all' ? ' (everywhere)' : ` (${p.type})`}`);
    } else if (a.pick === 'both') {
      if (p.scope !== 'all' && p.base[p.dial] != null) where[p.dial] = String(p.base[p.dial]);
      lines.push(`  ${p.differs} on ${p.type_name}: either is fine (kept ${p.base[p.dial]})`);
    } else {
      taste.unsettled = [...new Set([...(taste.unsettled || []), `${p.type}: ${p.differs} (neither${a.note ? `: "${a.note}"` : ''})`])];
      lines.push(`  ${p.differs} on ${p.type_name}: neither, left unsettled`);
    }
    if (a.note) notes.push(`${p.id}: ${a.note}`);
  }
  // only real open questions stay on the list ("none of these felt right"). Every type sharing one set of settings isn't one.
  taste.unsettled = (taste.unsettled || []).filter((u) => !/\(no rounds yet\)|\(overall settings only\)/.test(u));
  taste.rounds = [...(taste.rounds || []).filter((r) => r.round !== n), { round: n, file: `rounds/r${n}.json`, said: notes.join(' | ') || undefined }].sort((x, y) => x.round - y.round);
  for (const [id, v] of Object.entries(taste.variants || {})) { // a follow-up only makes sense inside its own kind
    const pos = dials().find((x) => x.id === id)?.positions.find((p) => p.id === String(taste.defaults[id]));
    if (!pos || !(pos.variants || []).some((x) => x.id === v)) delete taste.variants[id];
  }
  if (taste.variants && !Object.keys(taste.variants).length) delete taste.variants;
  const d = derive(taste);
  taste.patterns = d.patterns; taste.rules = d.rules;
  taste.summary = summaryOf(taste);
  taste.settled = new Date().toISOString().slice(0, 10);
  const [ma, mi] = taste.version.split('.').map(Number);
  taste.version = `${ma}.${mi + 1}.0`;
  fs.writeFileSync(path.join(dir, 'taste.json'), JSON.stringify(taste, null, 2) + '\n');
  writePreview(name, { changes: lines });
  return { lines: [`Round ${n} applied to ${name} (now v${taste.version}):`, ...lines, `Patterns: ${taste.patterns.join(', ') || 'none'}`, `Not settled: ${taste.unsettled.length} item(s)`], taste };
}

// ---------------------------------------------------------------- the pick page (the kit's own look)

const PAGE = String.raw`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>This or that</title>
<style>
@font-face{font-family:Inter;src:url("/fonts/Inter.woff2") format("woff2");font-weight:100 900;font-display:swap}
:root{--ground:#f4f5f7;--surface:#ffffff;--raised:#eaedf1;--ink:#13161b;--ink2:#4a5260;--ink3:#5c6370;--line:#13161b14;--accent:#0062cc;--tape:#cfe3fb;--win:#0b1220;
--ease:cubic-bezier(.22,1,.36,1);--rest:0 1px 2px rgba(19,22,27,.06),0 2px 8px rgba(19,22,27,.07);--lifted:0 12px 28px rgba(19,22,27,.18)}
*{box-sizing:border-box}html,body{margin:0}body{background:var(--ground);color:var(--ink);font:16px/1.5 Inter,system-ui,"Segoe UI",sans-serif;min-height:100vh}
main{max-width:1320px;margin:0 auto;padding:22px 24px 40px}
header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px 20px;margin-bottom:14px}
h1{font-size:22px;font-weight:600;letter-spacing:-.02em;margin:0}.sub{color:var(--ink3);font-size:14px}
.prog{display:flex;gap:4px}.prog i{width:22px;height:6px;border-radius:3px;background:var(--raised)}.prog i.done{background:var(--done)}.prog i.now{background:var(--accent)}
.q{display:grid;gap:4px;margin:6px 0 14px}.q h2{font-size:26px;letter-spacing:-.02em;margin:0;font-weight:600}.q .differs{color:var(--accent);font-weight:600}
.held{color:var(--ink3);font-size:13px}.try{display:inline-block;margin-left:8px;font-size:14px;background:var(--soft);border-radius:6px;padding:1px 8px}.try:empty{display:none}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:22px}
.side{display:grid;gap:10px}
.win{background:var(--frame);border-radius:14px;padding:8px;box-shadow:var(--rest);transition:transform .3s var(--ease),box-shadow .3s var(--ease),opacity .3s var(--ease);cursor:pointer}
.win .chrome{display:flex;justify-content:space-between;align-items:center;color:var(--frame-ink);font-size:12px;padding:2px 6px 8px}
.win .vp{position:relative;overflow:hidden;border-radius:8px;background:#000}
.win iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#fff}
.pair.pointing .side:not(.on) .win{opacity:.55}.side.on .win{transform:translateY(-3px);box-shadow:var(--lifted)}
.side.picked .win{outline:3px solid var(--tape);outline-offset:3px}
.mark{display:none;background:var(--tape);color:var(--ink);font-weight:700;border-radius:6px;padding:1px 8px}.side.picked .mark{display:inline-block}
.label{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.label b{font-size:18px}.label span{color:var(--ink2);font-size:14px}
.choices{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 10px;position:sticky;bottom:0;z-index:5;padding:10px 0;background:linear-gradient(transparent,var(--ground) 30%)}
button{font:inherit;font-weight:600;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:11px 18px;cursor:pointer;box-shadow:var(--rest);transition:transform .22s var(--ease),box-shadow .22s var(--ease),background .22s}
button:is(:hover,:focus-visible){transform:translateY(-2px);box-shadow:var(--lifted)}button[aria-pressed=true],button.primary{background:var(--win);color:var(--on-win);border-color:var(--win)}button:disabled{opacity:.6;cursor:default}
button.link-on{border-color:var(--accent)}
.howto{margin:0 0 18px;padding:16px 20px;border-radius:14px;background:var(--ask);border:1px solid var(--line)}.howto[hidden]{display:none}.howto b{font-size:17px}
.howto ul{margin:8px 0 12px;padding-left:20px;display:grid;gap:3px;color:var(--ink2)}.howto li::marker{color:var(--accent)}
/* a pick is marked but not moved on from: Next glows until it's pressed */
#next.go{background:var(--accent);color:var(--on-accent,#fff);border-color:var(--accent);animation:halo 1.8s ease-out infinite}
@keyframes halo{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--accent) 50%,transparent),var(--rest)}70%,100%{box-shadow:0 0 0 14px transparent,var(--rest)}}
.k{display:inline-block;min-width:20px;font-size:12px;color:var(--ink3);font-weight:500;margin-left:6px}
textarea{width:100%;min-height:64px;font:inherit;border-radius:10px;border:1px solid var(--line);background:var(--surface);padding:10px 12px;color:var(--ink)}
.nav{display:flex;justify-content:space-between;align-items:center;margin-top:14px;gap:10px}.saved{color:var(--ink3);font-size:13px}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
section.done{display:none}section.done.on{display:block}.done .sub{margin-top:14px}.done table{border-collapse:collapse;width:100%;background:var(--surface);border-radius:12px;overflow:hidden;box-shadow:var(--rest)}
.done td,.done th{text-align:left;padding:10px 14px;border-bottom:1px solid var(--line)}.done code{background:var(--raised);padding:2px 6px;border-radius:5px}
@media (max-width:820px){.pair{gap:12px}.q h2{font-size:21px}.held{display:none}.choices button{padding:9px 12px}}
@media (max-width:560px){.pair{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.win,button{transition:none}.side.on .win,button:is(:hover,:focus-visible){transform:none}#next.go{animation:none;box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 35%,transparent)}}
</style>${kitHead('/brand')}</head><body><main>
<header><div><h1 id="title"></h1><div class="sub" id="sub"></div></div><div class="prog" id="prog" aria-hidden="true"></div></header>
<section id="ask">
 <div class="howto" id="howto" hidden role="note"><b>How to pick</b><ul>
  <li>Each pair changes one thing. It's written in blue above the pictures.</li>
  <li>Click the picture you like and it moves straight on. Or use the buttons, then Next.</li>
  <li>Don't mind, or can't tell them apart? "Either is fine" is a real answer.</li>
  <li>Don't like either? Pick "Neither" and say what's missing.</li>
  <li>Notes count the most. Even "like A but calmer" helps.</li>
  <li>When a pair is about motion or depth, point at the buttons and rows, and watch for a few seconds.</li></ul>
  <button id="gotit" class="primary">Got it</button></div>
 <div class="q"><span class="sub" id="type"></span><h2 id="question"></h2><div><span class="differs" id="differs"></span> <span class="try" id="try"></span></div><div class="held" id="held"></div></div>
 <div class="pair" id="pair">
  <div class="side" data-side="a"><div class="win" data-side="a"><div class="chrome"><span>A <span class="mark">✓ Your pick</span></span><span id="fa"></span></div><div class="vp" id="vpa"><iframe id="fra" title="Version A" tabindex="-1"></iframe></div></div><div class="label"><b id="na"></b><span id="ma"></span></div></div>
  <div class="side" data-side="b"><div class="win" data-side="b"><div class="chrome"><span>B <span class="mark">✓ Your pick</span></span><span id="fb"></span></div><div class="vp" id="vpb"><iframe id="frb" title="Version B" tabindex="-1"></iframe></div></div><div class="label"><b id="nb"></b><span id="mb"></span></div></div>
 </div>
 <div class="choices" role="group" aria-label="Your pick">
  <button data-pick="a">This one: A <span class="k">1</span></button><button data-pick="b">That one: B <span class="k">2</span></button>
  <button data-pick="both">Either is fine <span class="k">3</span></button><button data-pick="neither">Neither <span class="k">4</span></button>
 </div>
 <label for="note" class="sub">What made you pick it? Your notes count the most, so say anything, even "like A but calmer".</label>
 <textarea id="note"></textarea>
 <div class="nav"><button id="prev">Back</button><span class="saved" id="saved">Not saved yet</span><button id="next">Next</button></div>
</section>
<section class="done" id="done"><h2>That's all the picks</h2><p>They're saved. Have a look at what you chose below, then see your taste drawn on the things you make. At the end of that page is your taste as one file to take to your AI.</p>
<p><button id="apply" class="primary">See my taste</button> <span class="saved" id="applied"></span></p><table id="sum"></table>
<p class="sub">Or from a terminal: <code id="cmd"></code>, then <code id="cmd3"></code>. Next round: <code id="cmd2"></code>.</p></section>
</main>
<script>
const S=/*SPEC*/null, P=S.pairs, KEY='tdk:'+S.taste+':r'+S.round+':'+S.made;
let st={i:0,answers:{}};try{st=JSON.parse(localStorage.getItem(KEY))||st}catch(e){}
if(S.saved&&S.saved.answers&&Object.keys(S.saved.answers).length>Object.keys(st.answers).length)st.answers=S.saved.answers;
if(!st.i){const j=P.findIndex(p=>!st.answers[p.id]||!st.answers[p.id].pick);st.i=j<0?0:j} // reopen at the first unanswered pair
const $=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
$('title').textContent='This or that, round '+S.round;$('sub').textContent=S.title+' · '+P.length+' pairs · each pair changes one thing';
const howto=()=>{let seen=false;try{seen=!!localStorage.getItem('tdk:howto')}catch(e){}return seen};
$('howto').hidden=howto()||Object.values(st.answers).some(a=>a&&a.pick);
$('gotit').addEventListener('click',()=>{$('howto').hidden=true;try{localStorage.setItem('tdk:howto','1')}catch(e){}});
$('cmd').textContent='tdk taste apply '+S.taste;$('cmd2').textContent='tdk taste round '+S.taste;$('cmd3').textContent='tdk taste preview '+S.taste;
$('apply').addEventListener('click',()=>{const b=$('apply');b.disabled=true;$('applied').textContent='Applying...';
 fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(r=>r.json()).then(j=>{if(!j.ok)throw new Error(j.error);location.href=j.preview})
 .catch(e=>{b.disabled=false;$('applied').textContent='Not applied: '+(e.message||'is tdk still running?')})});
function fit(){if(!P[st.i])return;['a','b'].forEach(s=>{const p=P[st.i],vp=$('vp'+s),fr=$('fr'+s),w=vp.clientWidth,[fw,fh]=p.frame,k=w/fw;fr.style.width=fw+'px';fr.style.height=fh+'px';fr.style.transform='scale('+k+')';vp.style.height=Math.min(fh*k,innerHeight*(innerWidth<=560?0.34:0.55))+'px'})}
function show(){const p=P[st.i];if(!p)return finish();
 $('type').textContent=p.type_name+(p.scope==='all'?' · this pick changes the whole look':' · this pick is just for '+p.type_name);
 $('question').textContent=p.question;$('differs').textContent='What differs: '+p.differs;$('try').textContent=p.try||'';$('held').textContent='The same in both: '+p.held.join(' · ');
 $('na').textContent='A: '+p.a_name;$('ma').textContent=p.a_means||'';$('nb').textContent='B: '+p.b_name;$('mb').textContent=p.b_means||'';
 $('fa').textContent=$('fb').textContent=p.frame.join(' × ');
 $('fra').src=p.id+'-a.html';$('frb').src=p.id+'-b.html';
 const a=st.answers[p.id]||{};document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(a.pick===b.dataset.pick)));
 document.querySelectorAll('.side').forEach(s=>s.classList.toggle('picked',a.pick===s.dataset.side||a.pick==='both'));
 $('note').value=a.note||'';$('prev').disabled=st.i===0;$('next').textContent=st.i===P.length-1?'Finish':'Next';$('next').classList.toggle('go',!!a.pick);
 $('prog').innerHTML=P.map((q,j)=>'<i class="'+(j===st.i?'now':st.answers[q.id]?'done':'')+'"></i>').join('');
 requestAnimationFrame(fit);persist()}
let timer;function persist(final){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}clearTimeout(timer);timer=setTimeout(()=>{
 fetch('/api/answers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({answers:st.answers,done:!!final})}).then(r=>r.json()).then(j=>{$('saved').textContent=j.ok?'Saved ('+j.count+' of '+P.length+')':'Not saved: '+j.error}).catch(()=>{$('saved').textContent='Saved in this browser only (is tdk still running?)'})},final?0:300)}
function pick(v){const p=P[st.i];st.answers[p.id]={...(st.answers[p.id]||{}),pick:v,note:$('note').value};show()}
document.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>pick(b.dataset.pick)));
$('note').addEventListener('input',()=>{const p=P[st.i];st.answers[p.id]={...(st.answers[p.id]||{pick:null}),note:$('note').value};persist()});
$('prev').addEventListener('click',()=>{if(st.i>0){st.i--;show()}});
function next(){const p=P[st.i],a=st.answers[p.id];if(!a||!a.pick){$('saved').textContent='Pick one first (or "Either is fine")';return}
 if(a.pick==='neither'&&!a.note){$('note').focus();$('saved').textContent='You picked Neither, so say what\'s missing. It shapes the next round.';return}st.i++;show()}
$('next').addEventListener('click',next);
// clicking a picture picks it and moves straight on (a beat later, so you see the tick)
function pickAndGo(side){const i=st.i;pick(side);setTimeout(()=>{if(st.i===i)next()},260)}
// a picture and its choice are linked both ways
document.querySelectorAll('.side').forEach(s=>{const b=document.querySelector('[data-pick="'+s.dataset.side+'"]');
 const on=v=>{$('pair').classList.toggle('pointing',v);s.classList.toggle('on',v);b.classList.toggle('link-on',v)};
 s.addEventListener('pointerenter',()=>on(true));s.addEventListener('pointerleave',()=>on(false));s.querySelector('.win').addEventListener('click',()=>pickAndGo(s.dataset.side));
 b.addEventListener('pointerenter',()=>on(true));b.addEventListener('pointerleave',()=>on(false));b.addEventListener('focus',()=>on(true));b.addEventListener('blur',()=>on(false))});
function onKey(e){if(e.target&&e.target.tagName==='TEXTAREA')return;const m={'1':'a','2':'b','3':'both','4':'neither'}[e.key];if(m)pick(m);if(e.key==='ArrowRight'||(e.key==='Enter'&&e.target.tagName!=='BUTTON'))next();if(e.key==='ArrowLeft')$('prev').click()}
addEventListener('keydown',onKey);
// each picture is a live page in a frame: clicks and keys inside it don't reach this page on their own, so pass them out
['a','b'].forEach(side=>{const fr=$('fr'+side);fr.addEventListener('load',()=>{try{const d=fr.contentDocument;
 d.addEventListener('click',e=>{e.preventDefault();pickAndGo(side)});d.addEventListener('keydown',onKey);d.documentElement.style.cursor='pointer'}catch(e){}})});
addEventListener('resize',fit);
function finish(){$('ask').style.display='none';$('done').classList.add('on');$('prog').innerHTML=P.map(()=>'<i class="done"></i>').join('');
 $('sum').innerHTML='<tr><th>Pair</th><th>What differed</th><th>You chose</th><th>Note</th></tr>'+P.map(p=>{const a=st.answers[p.id]||{};const w={a:'A: '+p.a_name,b:'B: '+p.b_name,both:'Either',neither:'Neither'}[a.pick]||'-';
 return '<tr><td>'+esc(p.type_name)+'</td><td>'+esc(p.differs)+'</td><td>'+esc(w)+'</td><td>'+esc(a.note)+'</td></tr>'}).join('');persist(true)}
show();
// the saved file is the record: pick up anything answered in another tab or before a restart
fetch('/api/answers').then(r=>r.json()).then(j=>{let n=0;for(const[k,v]of Object.entries(j.answers||{}))if(v&&v.pick&&!(st.answers[k]&&st.answers[k].pick)){st.answers[k]=v;n++}
 if(n){if($('done').classList.contains('on'))finish();else{const f=P.findIndex(p=>!st.answers[p.id]||!st.answers[p.id].pick);if(!st.answers[P[st.i].id])st.i=f<0?st.i:f;show()}}}).catch(()=>{});
</script>${badge('/brand')}</body></html>`;

// the kit's own pages share the pick page's look
const KIT_CSS = PAGE.match(/<style>([\s\S]*?)<\/style>/)[1];

// ---------------------------------------------------------------- the start page: what you make, your colours, quick or full

const START = String.raw`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>This or that</title><style>${KIT_CSS}
.top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px 24px}.top h1{font-size:30px;letter-spacing:-.025em;margin:0 0 4px}.top .sub{max-width:640px;font-size:16px;color:var(--ink2);margin:0}
.welcome{margin:22px 0 8px;padding:22px 24px;border-radius:16px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--rest)}.welcome[hidden]{display:none}
.how{list-style:none;margin:0 0 16px;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:18px;counter-reset:how}
.how li{display:grid;gap:4px;align-content:start;counter-increment:how}.how li::before{content:counter(how);display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--soft);color:var(--accent);font-weight:700;font-size:13px;margin-bottom:4px}
.how b{font-size:17px}.how span{color:var(--ink2);font-size:14.5px}.welcome .hint{margin:0 0 14px}
@media (max-width:720px){.how{grid-template-columns:1fr}}
.step{margin:26px 0 8px}.step h2{display:flex;align-items:center;gap:10px;font-size:22px;letter-spacing:-.02em;margin:0 0 4px;font-weight:600}
.step h2 .n{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--win);color:var(--on-win);font-size:14px}
.hint{color:var(--ink3);font-size:14px;margin:0 0 12px}
.group h3{font-size:14px;font-weight:600;color:var(--ink2);margin:14px 0 8px}
.types{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px}
.tcard{position:relative;display:grid;gap:6px;padding:8px;border-radius:12px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--rest);cursor:pointer;transition:transform .25s var(--ease),box-shadow .25s var(--ease),border-color .25s}
.tcard:hover{transform:translateY(-2px);box-shadow:var(--lifted)}.tcard input{position:absolute;opacity:0;pointer-events:none}
.tcard:has(input:checked){border-color:var(--accent);box-shadow:0 0 0 2px var(--accent),var(--rest)}
.tcard:has(input:focus-visible){outline:2px solid var(--accent);outline-offset:3px}
.tcard:has(input:disabled){cursor:default;opacity:.85}
.thumb{position:relative;height:96px;overflow:hidden;border-radius:7px;background:var(--raised)}.thumb iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;pointer-events:none}
.tname{font-size:13px;font-weight:600;line-height:1.25;display:flex;justify-content:space-between;gap:6px}.tick{color:var(--accent);visibility:hidden}.tcard:has(input:checked) .tick{visibility:visible}
.count{font-size:14px;color:var(--ink2);margin-top:10px}
.two,.paths{display:grid;grid-template-columns:1fr 1fr;gap:16px}.two button,.paths button{display:grid;gap:6px;text-align:left;padding:18px 20px;border-radius:14px}
.two b,.paths b{font-size:20px;letter-spacing:-.01em}.two span,.paths span{font-weight:400;color:var(--ink2)}.paths button:disabled span{color:var(--ink3)}
.two .tick{visibility:hidden;color:var(--accent)}.two button[aria-pressed=true] .tick{visibility:visible}.two button[aria-pressed=true]{background:var(--surface);color:var(--ink);border-color:var(--accent);box-shadow:0 0 0 2px var(--accent),var(--rest)}
#mine{margin-top:14px;display:grid;gap:10px}#mine[hidden]{display:none}
.crow{display:grid;grid-template-columns:44px 130px 1fr;gap:10px;align-items:center}
.crow input[type=color]{width:44px;height:38px;padding:2px;border-radius:8px;border:1px solid var(--line);background:var(--surface);cursor:pointer}
.crow input[type=text]{font:15px ui-monospace,Consolas,monospace;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);width:130px}
.crow .role{color:var(--ink2);font-size:14px}
.read{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px}.read:empty{display:none}
.mock{border-radius:12px;padding:14px 16px;border:1px solid var(--line);display:grid;gap:8px}.mock .b{justify-self:start;padding:8px 14px;border-radius:8px;font-weight:600}
.mock small{font-size:13px;opacity:.85}
@media (max-width:720px){.two,.paths,.read{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.tcard{transition:none}.tcard:hover{transform:none}}</style>${kitHead('/brand')}</head><body><main style="max-width:1120px">
<div class="top"><div><h1 id="t"></h1><p class="sub" id="s"></p></div>${kitPicker()}</div>
<section class="welcome" id="welcome" hidden aria-label="How this works">
 <ol class="how">
  <li><b>Pick what you like</b><span>You see two versions of the same page with one thing different, and pick the one you like. A few minutes.</span></li>
  <li><b>See it on your own work</b><span>Your picks get drawn on the kinds of things you make, so you can check it's what you meant.</span></li>
  <li><b>Take it to your AI</b><span>You get one file to paste into Claude, ChatGPT, Cursor or whatever you use, so it designs the way you like.</span></li>
 </ol>
 <p class="hint">No account and nothing to install. It all runs on your computer. First, three quick questions so the pairs are about you.</p>
 <button class="primary" id="go">Let's go</button>
</section>

<section class="step" aria-labelledby="h1s"><h2 id="h1s"><span class="n">1</span> What do you make?</h2>
<p class="hint">Tick what you actually design or build. Every pair gets drawn as one of these, so you're judging the things you really make. Three or four is plenty.</p>
<div id="groups"></div><p class="count" id="count"></p></section>

<section class="step" aria-labelledby="h2s"><h2 id="h2s"><span class="n">2</span> Do you have colours already?</h2>
<p class="hint">Colour changes how everything else feels, so we sort it out first.</p>
<div class="two"><button data-col="mine" aria-pressed="false"><b>Use my colours <span class="tick" aria-hidden="true">✓</span></b><span>Your brand, or one colour you want to try out. Every pick is shown in it, so you see what works with it.</span></button>
<button data-col="pick" aria-pressed="false"><b>Help me pick <span class="tick" aria-hidden="true">✓</span></b><span>We'll show you colour families and accents to choose from.</span></button></div>
<div id="mine" hidden>
 <div class="crow"><input type="color" id="w0" aria-label="Pick your main colour"><input type="text" id="c0" placeholder="#0073e9" maxlength="7" aria-label="Main colour, like #0073e9"><span class="role">Main colour. Buttons, links and highlights.</span></div>
 <div class="crow"><input type="color" id="w1" aria-label="Pick a second colour"><input type="text" id="c1" placeholder="optional" maxlength="7" aria-label="Second colour, optional"><span class="role">Second, if you have one. Backgrounds, charts and art.</span></div>
 <div class="crow"><input type="color" id="w2" aria-label="Pick a third colour"><input type="text" id="c2" placeholder="optional" maxlength="7" aria-label="Third colour, optional"><span class="role">Third, if you have one. It's kept with your colours for your AI.</span></div>
 <div class="read" id="read" aria-live="polite"></div>
 <p class="hint" id="readnote"></p>
</div></section>

<section class="step" aria-labelledby="h3s"><h2 id="h3s"><span class="n">3</span> Quick or full?</h2>
<p class="hint">Quick gets you the big picture. Full goes through every style, so it lands closer. You can always do more later.</p>
<div class="paths"><button data-path="quick" id="q"><b>Quick</b><span id="qs"></span></button><button data-path="full" id="f"><b>Full</b><span id="fs"></span></button></div>
<p class="sub" style="margin-top:12px">Your picks save as you go, so you can stop and come back. You can also go deeper on just one setting later, like fonts: <code>tdk taste round &lt;name&gt; --only fonts</code></p>
<p class="saved" id="err" aria-live="polite"></p></section>
</main>
<script>
const C=/*START*/null,$=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const min=n=>Math.max(1,Math.round(n*20/60)),HEX=/^#[0-9a-f]{6}$/i;
let colMode=C.colors.length?'mine':'pick',counts={quick:0,full:0},busy=false;
const first=C.round===1&&!C.locked.length;
$('t').textContent=first?'Find your design taste':'Round '+C.round+': tune your taste';
$('s').textContent=first?'Pick the designs you like, and walk away with one file that tells your AI how you like things to look.':'Your earlier picks are kept. This round fine-tunes them. Same three questions, already filled in from last time.';
$('welcome').hidden=!first;$('go').addEventListener('click',()=>{const h=$('h1s');h.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});h.setAttribute('tabindex','-1');h.focus({preventScroll:true})});
$('groups').innerHTML=C.groups.map(g=>{const ts=C.types.filter(t=>t.group===g.id);if(!ts.length)return '';
 return '<div class="group"><h3>'+esc(g.name)+'</h3><div class="types">'+ts.map(t=>{const on=C.chosen.includes(t.id),lock=C.locked.includes(t.id);
 return '<label class="tcard"><input type="checkbox" value="'+t.id+'"'+(on?' checked':'')+(lock?' disabled':'')+'><div class="thumb"><iframe loading="lazy" tabindex="-1" aria-hidden="true" data-w="'+t.frame[0]+'" data-h="'+t.frame[1]+'" src="/api/specimen?still=1&t='+t.id+'&s=%7B%7D"></iframe></div><span class="tname"><span>'+esc(t.name)+(lock?' <span class="quiet">(in your taste)</span>':'')+'</span><span class="tick">✓</span></span></label>'}).join('')+'</div></div>'}).join('');
function fitThumbs(){document.querySelectorAll('.thumb iframe').forEach(f=>{const box=f.parentNode,k=box.clientWidth/+f.dataset.w;f.style.width=f.dataset.w+'px';f.style.height=f.dataset.h+'px';f.style.transform='scale('+k+')'})}
addEventListener('resize',fitThumbs);fitThumbs();
const picked=()=>[...document.querySelectorAll('.tcard input:checked')].map(i=>i.value);
const colours=()=>colMode==='mine'?[0,1,2].map(i=>$('c'+i).value.trim()).filter(v=>HEX.test(v)):[];
function ready(){const types=picked().length,main=HEX.test($('c0').value.trim());
 if(!types)return 'Tick at least one thing you make.';if(colMode==='mine'&&!main)return 'Add your main colour, like #0073e9.';return ''}
function paths(){const why=ready();
 $('qs').textContent=counts.quick?'About '+counts.quick+' picks, roughly '+min(counts.quick)+' minutes. One pair for each setting, so you get the big picture fast.':'Nothing to ask on the quick path yet.';
 $('fs').textContent=counts.full?'About '+counts.full+' picks, roughly '+min(counts.full)+' minutes. Every kind of each setting, and your pick stays until something beats it. Then a short follow-up inside the one you picked, like which font.':'Nothing to ask on the full path yet.';
 $('q').disabled=busy||!!why||!counts.quick;$('f').disabled=busy||!!why||!counts.full;$('err').textContent=why}
let et;function estimate(){const n=picked().length;$('count').textContent=n?n+' picked'+(n>5?'. That\'s a lot. Your picks still count everywhere, but fewer is quicker to judge.':''):'';
 clearTimeout(et);et=setTimeout(()=>{fetch('/api/estimate?types='+encodeURIComponent(picked().join(','))+'&colors='+encodeURIComponent(colours().join(','))).then(r=>r.json()).then(j=>{if(j.ok){counts=j;paths()}}).catch(()=>{$('err').textContent='Can\'t reach tdk. Is it still running?'})},150);paths()}
document.querySelectorAll('.tcard input').forEach(i=>i.addEventListener('change',estimate));
function setCol(m){colMode=m;document.querySelectorAll('[data-col]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.col===m)));$('mine').hidden=m!=='mine';if(m==='mine')readout();estimate()}
document.querySelectorAll('[data-col]').forEach(b=>b.addEventListener('click',()=>setCol(b.dataset.col)));
let rt;function readout(){clearTimeout(rt);rt=setTimeout(()=>{const c=colours();if(!c.length){$('read').innerHTML='';$('readnote').textContent='';return}
 fetch('/api/colours?c='+encodeURIComponent(c.join(','))).then(r=>r.json()).then(j=>{if(!j.ok||!j.light)return;
 const card=(m,label)=>'<div class="mock" style="background:'+m.surface+';color:'+m.ink+'"><small>On a '+label+' page</small><span class="b" style="background:'+m.accent+';color:'+m.on_accent+'">A button</span><span>Text with <b style="color:'+m.accent_text+'">a link in your colour</b>.</span></div>';
 $('read').innerHTML=card(j.light,'light')+card(j.dark,'dark');const notes=[];
 notes.push('Text on your colour works best in '+(j.light.on_accent==='#ffffff'?'white':'dark grey')+', so that\'s what buttons use.');
 if(j.light.accent_text!==j.light.accent)notes.push('On a light page, words in your colour are hard to read, so links use a deeper shade ('+j.light.accent_text+'). Buttons keep your exact colour.');
 if(j.dark.accent_text!==j.dark.accent)notes.push('On a dark page, links use a lighter shade ('+j.dark.accent_text+').');
 $('readnote').textContent=notes.join(' ')}).catch(()=>{})},150)}
[0,1,2].forEach(i=>{const t=$('c'+i),w=$('w'+i);if(C.colors[i]){t.value=C.colors[i];w.value=C.colors[i]}else if(i===0)w.value='#0073e9';else w.value='#cccccc';
 w.addEventListener('input',()=>{t.value=w.value;readout();estimate()});
 t.addEventListener('input',()=>{let v=t.value.trim();if(v&&v[0]!=='#')v='#'+v;if(HEX.test(v)){w.value=v.toLowerCase()}readout();estimate()})});
document.querySelectorAll('[data-path]').forEach(b=>b.addEventListener('click',()=>{if(ready())return paths();busy=true;paths();$('err').textContent='Getting your round ready...';
 fetch('/api/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({types:picked(),colors:colMode==='mine'?colours():null,path:b.dataset.path})}).then(r=>r.json()).then(j=>{if(!j.ok)throw new Error(j.error);location.href=j.url})
 .catch(e=>{busy=false;paths();$('err').textContent='That didn\'t work: '+(e.message||'is tdk still running?')})}));
setCol(colMode);
</script>${badge('/brand')}</body></html>`;

// ---------------------------------------------------------------- the full path page

const FULL_PAGE = String.raw`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>This or that</title><style>${KIT_CSS}
.sofar{color:var(--ink3);font-size:13px;margin-top:14px}.sofar b{color:var(--ink2);font-weight:600}</style>${kitHead('/brand')}</head><body><main>
<header><div><h1 id="title"></h1><div class="sub" id="sub"></div></div><div class="prog" id="prog" aria-hidden="true"></div></header>
<section id="ask">
 <div class="howto" id="howto" hidden role="note"><b>How to pick</b><ul>
  <li>Each pair changes one thing. It's written in blue above the pictures.</li>
  <li>Click the picture you like and it moves straight on. Or use the buttons, then Next.</li>
  <li>Don't mind, or can't tell them apart? "Either is fine" is a real answer.</li>
  <li>Don't like either? Pick "Neither" and say what's missing.</li>
  <li>Notes count the most. Even "like A but calmer" helps.</li>
  <li>When a pair is about motion or depth, point at the buttons and rows, and watch for a few seconds.</li></ul>
  <button id="gotit" class="primary">Got it</button></div>
 <div class="q"><span class="sub" id="type"></span><h2 id="question"></h2><div><span class="differs" id="differs"></span> <span class="try" id="try"></span></div><div class="held" id="held"></div></div>
 <div class="pair" id="pair">
  <div class="side" data-side="a"><div class="win" data-side="a"><div class="chrome"><span><span id="ta">A</span> <span class="mark">✓ Your pick</span></span><span id="fa"></span></div><div class="vp" id="vpa"><iframe id="fra" title="Version A" tabindex="-1"></iframe></div></div><div class="label"><b id="na"></b><span id="ma"></span></div></div>
  <div class="side" data-side="b"><div class="win" data-side="b"><div class="chrome"><span>B <span class="mark">✓ Your pick</span></span><span id="fb"></span></div><div class="vp" id="vpb"><iframe id="frb" title="Version B" tabindex="-1"></iframe></div></div><div class="label"><b id="nb"></b><span id="mb"></span></div></div>
 </div>
 <div class="choices" role="group" aria-label="Your pick">
  <button data-pick="a" id="pa">This one: A <span class="k">1</span></button><button data-pick="b">That one: B <span class="k">2</span></button>
  <button data-pick="both">Either is fine <span class="k">3</span></button><button data-pick="neither">Neither <span class="k">4</span></button>
 </div>
 <label for="note" class="sub">If something jumps out, add a note before you hit Next. Notes count the most.</label>
 <textarea id="note"></textarea>
 <div class="nav"><button id="prev">Back</button><span class="saved" id="saved">Not saved yet</span><button id="next">Next</button></div>
 <p class="sofar" id="sofar"></p>
</section>
<section class="done" id="done"><h2>That's all the picks</h2><p>They're saved. Have a look at what you chose below, then see your taste drawn on the things you make. At the end of that page is your taste as one file to take to your AI.</p>
<p><button id="apply" class="primary">See my taste</button> <span class="saved" id="applied"></span></p><table id="sum"></table>
<p class="sub">Or from a terminal: <code id="cmd"></code>, then <code id="cmd3"></code>.</p></section>
</main>
<script>
const PLAN=/*PLAN*/null;
/*REPLAY*/
const KEY='tdk:'+PLAN.taste+':r'+PLAN.round+':'+PLAN.made,D={};PLAN.dials.forEach(d=>D[d.id]=d);
const $=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
let log=(PLAN.saved&&PLAN.saved.log)||[],cur=null,rewound=false,staged=null;
try{const l=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(l)&&l.length>log.length)log=l}catch(e){}
const kindName=(d,id)=>(d.kinds.find(k=>k.id===id)||{name:id}).name;
const label=(d,stage,id,kind)=>stage==='kind'?(d.kinds.find(k=>k.id===id)||{name:id}):((d.variants[kind]||[]).find(v=>v.id===id)||{name:id});
const src=(t,s)=>'/api/specimen?t='+encodeURIComponent(t)+'&s='+encodeURIComponent(JSON.stringify(s));
{let seen=false;try{seen=!!localStorage.getItem('tdk:howto')}catch(e){}$('howto').hidden=seen||log.length>0}
$('gotit').addEventListener('click',()=>{$('howto').hidden=true;try{localStorage.setItem('tdk:howto','1')}catch(e){}});
$('title').textContent='This or that, the full path';$('cmd').textContent='tdk taste apply '+PLAN.taste;$('cmd3').textContent='tdk taste preview '+PLAN.taste;
function fit(){if(!cur||cur.done)return;const[fw,fh]=PLAN.frames[cur.next.type];['a','b'].forEach(s=>{const vp=$('vp'+s),fr=$('fr'+s),k=vp.clientWidth/fw;fr.style.width=fw+'px';fr.style.height=fh+'px';fr.style.transform='scale('+k+')';vp.style.height=Math.min(fh*k,innerHeight*(innerWidth<=560?0.34:0.55))+'px'})}
function sofar(r){const bits=PLAN.dials.filter(d=>r.results[d.id]&&(r.results[d.id].kind||r.results[d.id].unsettled)).map(d=>{const x=r.results[d.id];
 if(x.unsettled)return '<b>'+esc(d.name)+'</b> none yet';const v=x.variant?' ('+esc(label(d,'variant',x.variant,x.kind).name)+')':'';return '<b>'+esc(d.name)+'</b> '+esc(kindName(d,x.kind))+v});
 return bits.length?'So far: '+bits.join(' · '):'Each pick carries forward, so later pictures already wear what you chose.'}
function show(){const r=replay(PLAN,log);log=log.slice(0,r.used);cur=r;if(r.done)return finish(r);
 const m=r.next,d=D[m.dial],kind=m.stage==='variant'?r.settings[m.dial]:null,A=label(d,m.stage,m.a,kind),B=label(d,m.stage,m.b,kind);
 $('sub').textContent=PLAN.title+' · '+d.name+', setting '+(m.dialIndex+1)+' of '+m.dialCount;
 $('type').textContent=PLAN.type_names[m.type]+' · '+(m.stage==='kind'?'pick '+m.pick+' of '+m.picks:'follow-up '+m.pick+' of '+m.picks);
 $('question').textContent=m.stage==='kind'?d.ask:'Which version of '+kindName(d,kind)+'?';
 $('differs').textContent='What differs: '+A.name+' vs '+B.name;$('try').textContent=d.try||'';
 $('held').textContent=m.held?'Your pick so far is on the left. It stays until something beats it.':'Pick the one you like. The winner stays and meets the next one.';
 $('ta').textContent=m.held?'A, your pick so far':'A';$('na').textContent='A: '+A.name;$('ma').textContent=A.means||'';$('nb').textContent='B: '+B.name;$('mb').textContent=B.means||'';
 $('fa').textContent=$('fb').textContent=PLAN.frames[m.type].join(' × ');
 const sa=src(m.type,m.settingsA),sb=src(m.type,m.settingsB);if($('fra').getAttribute('src')!==sa)$('fra').setAttribute('src',sa);if($('frb').getAttribute('src')!==sb)$('frb').setAttribute('src',sb);
 $('prog').innerHTML=PLAN.dials.map((x,i)=>'<i class="'+(i<m.dialIndex?'done':i===m.dialIndex?'now':'')+'"></i>').join('');
 $('sofar').innerHTML=sofar(r);$('prev').disabled=!log.length;mark(null);requestAnimationFrame(fit)}
// a pick is marked first (buttons, keys 1-4) and Next moves on. Next glows while a pick is waiting.
function mark(v){staged=v;document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(v===b.dataset.pick)));
 document.querySelectorAll('.side').forEach(s=>s.classList.toggle('picked',v===s.dataset.side||v==='both'));$('next').classList.toggle('go',!!v)}
let timer;function persist(final){try{localStorage.setItem(KEY,JSON.stringify(log))}catch(e){}clearTimeout(timer);timer=setTimeout(()=>{const sent=rewound;
 fetch('/api/answers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({log:log,done:!!final,rewound:sent})}).then(r=>r.json()).then(j=>{if(j.ok){if(sent)rewound=false;$('saved').textContent='Saved ('+j.count+' picks)'}else $('saved').textContent='Not saved: '+j.error})
 .catch(()=>{$('saved').textContent='Saved in this browser only (is tdk still running?)'})},final?0:250)}
function pick(v){if(!cur||cur.done)return;mark(v);if(v==='neither'&&!$('note').value.trim()){$('note').focus();$('saved').textContent='You picked Neither, so say what\'s missing, then Next. It shapes what comes next.'}}
function next(){if(!cur||cur.done)return;const m=cur.next,v=staged,note=$('note').value.trim();
 if(!v){$('saved').textContent='Pick one first (or "Either is fine")';return}
 if(v==='neither'&&!note){$('note').focus();$('saved').textContent='You picked Neither, so say what\'s missing first. It shapes what comes next.';return}
 log.push({dial:m.dial,stage:m.stage,a:m.a,b:m.b,pick:v,note:note,type:m.type});$('note').value='';show();persist()}
function pickAndGo(side){const n=log.length;pick(side);setTimeout(()=>{if(log.length===n&&staged===side)next()},260)}
$('next').addEventListener('click',next);
document.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>pick(b.dataset.pick)));
$('prev').addEventListener('click',()=>{const e=log.pop();if(!e)return;rewound=true;show();$('note').value=e.note||'';persist()});
document.querySelectorAll('.side').forEach(s=>{const b=document.querySelector('[data-pick="'+s.dataset.side+'"]');
 const on=v=>{$('pair').classList.toggle('pointing',v);s.classList.toggle('on',v);b.classList.toggle('link-on',v)};
 s.addEventListener('pointerenter',()=>on(true));s.addEventListener('pointerleave',()=>on(false));s.querySelector('.win').addEventListener('click',()=>pickAndGo(s.dataset.side));
 b.addEventListener('pointerenter',()=>on(true));b.addEventListener('pointerleave',()=>on(false));b.addEventListener('focus',()=>on(true));b.addEventListener('blur',()=>on(false))});
function onKey(e){if(e.target&&e.target.tagName==='TEXTAREA')return;const m={'1':'a','2':'b','3':'both','4':'neither'}[e.key];if(m)pick(m);if(e.key==='ArrowRight'||(e.key==='Enter'&&e.target.tagName!=='BUTTON'))next();if(e.key==='ArrowLeft')$('prev').click()}
addEventListener('keydown',onKey);
['a','b'].forEach(side=>{const fr=$('fr'+side);fr.addEventListener('load',()=>{try{const d=fr.contentDocument;
 d.addEventListener('click',e=>{e.preventDefault();pickAndGo(side)});d.addEventListener('keydown',onKey);d.documentElement.style.cursor='pointer'}catch(e){}})});
addEventListener('resize',fit);
$('apply').addEventListener('click',()=>{const b=$('apply');b.disabled=true;$('applied').textContent='Applying...';
 fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(r=>r.json()).then(j=>{if(!j.ok)throw new Error(j.error);location.href=j.preview})
 .catch(e=>{b.disabled=false;$('applied').textContent='Not applied: '+(e.message||'is tdk still running?')})});
function finish(r){$('ask').style.display='none';$('done').classList.add('on');$('sub').textContent=PLAN.title+' · every setting done';$('prog').innerHTML=PLAN.dials.map(()=>'<i class="done"></i>').join('');
 $('sum').innerHTML='<tr><th>Setting</th><th>You picked</th><th>Also liked</th><th>Notes</th></tr>'+PLAN.dials.map(d=>{const x=r.results[d.id]||{also:[],notes:[]};
 const p=x.unsettled?'None felt right':esc(kindName(d,x.kind))+(x.variant?' ('+esc(label(d,'variant',x.variant,x.kind).name)+')':'');
 return '<tr><td>'+esc(d.name)+'</td><td>'+p+'</td><td>'+esc((x.also||[]).map(a=>kindName(d,a)).join(', '))+'</td><td>'+esc((x.notes||[]).join(' / '))+'</td></tr>'}).join('');persist(true)}
show();
fetch('/api/answers').then(r=>r.json()).then(j=>{const s=j.log||[];if(s.length>log.length&&log.every((e,i)=>s[i]&&s[i].dial===e.dial&&s[i].a===e.a&&s[i].b===e.b&&s[i].pick===e.pick)){log=s;show()}}).catch(()=>{});
</script>${badge('/brand')}</body></html>`;
