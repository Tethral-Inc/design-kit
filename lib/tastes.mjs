// Taste profiles: create, list, check, install into a project, and the gallery page.
import fs from 'node:fs';
import path from 'node:path';
import { KIT, writePack, dials, designTypes, patternDef } from './pack.mjs';
import { validate } from './validate.mjs';
import { lookFor, fontFaces, DIAL_DEFAULTS } from './looks.mjs';
import { badge, kitHead } from './brand.mjs';

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
export const TASTES = path.join(KIT, 'tastes');
export const tasteDir = (name) => (fs.existsSync(name) && fs.existsSync(path.join(name, 'taste.json')) ? path.resolve(name) : path.join(TASTES, name));
export const loadTaste = (name) => {
  const f = path.join(tasteDir(name), 'taste.json');
  if (!fs.existsSync(f)) throw new Error(`There's no taste called "${name}". \`tdk taste list\` shows the ones you have, and \`tdk taste new ${name}\` starts one.`);
  return readJson(f);
};
export const repoUrl = () => {
  const pkg = readJson(path.join(KIT, 'package.json'));
  return ((pkg.repository && (pkg.repository.url || pkg.repository)) || '').replace(/^git\+/, '').replace(/\.git$/, '') || null;
};

export function list() {
  return fs.readdirSync(TASTES, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_') && fs.existsSync(path.join(TASTES, d.name, 'taste.json')))
    .map((d) => readJson(path.join(TASTES, d.name, 'taste.json')));
}

export function create(name, { title, author, types } = {}) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new Error('Use lowercase letters, numbers and dashes for the name, like "calm-tools".');
  const dir = path.join(TASTES, name);
  if (fs.existsSync(dir)) throw new Error(`tastes/${name} already exists.`);
  const known = designTypes().types.map((t) => t.id);
  const groups = designTypes().groups.map((g) => g.id);
  let chosen = [];
  for (const t of (types || '').split(',').map((x) => x.trim()).filter(Boolean)) {
    if (t === 'all') chosen.push(...known);
    else if (groups.includes(t)) chosen.push(...designTypes().types.filter((x) => x.group === t).map((x) => x.id));
    else if (known.includes(t)) chosen.push(t);
    else throw new Error(`Unknown design type or group "${t}". Types: ${known.join(', ')}. Groups: ${groups.join(', ')}, or all.`);
  }
  chosen = [...new Set(chosen)];
  const taste = {
    schema: 'tdk/taste@1', name, title: title || name, author: { name: author || 'Anonymous' }, version: '0.1.0', settled: null,
    summary: 'Not settled yet: run `tdk taste round ' + name + '`.', for: '', defaults: { ...DIAL_DEFAULTS }, types: Object.fromEntries(chosen.map((t) => [t, {}])),
    unsettled: chosen.map((t) => `${t} (no rounds yet)`), rules: [], patterns: [], floor: 'tdk/floor@1',
    precedence: ['floor', 'project-brand', 'taste', 'tool-defaults'], rounds: [],
  };
  fs.mkdirSync(path.join(dir, 'rounds'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'taste.json'), JSON.stringify(taste, null, 2) + '\n');
  return { dir, taste };
}

const PACK_FILES = ['taste.json', 'TASTE.md', 'SKILL.md', 'DESIGN.md', 'tokens.json', 'tokens.css', 'interactions.md', 'interactions.json', 'dependencies.json', 'checks/check.mjs', 'floor.md', 'LICENSE'];

/** Problems with a taste pack, as a list of strings (empty = fine). */
export function checkPack(name) {
  const dir = tasteDir(name);
  const errs = [];
  const taste = loadTaste(name);
  errs.push(...validate(readJson(path.join(KIT, 'schemas/taste.schema.json')), taste).map((e) => `taste.json ${e}`));
  if (path.basename(dir) !== taste.name) errs.push(`folder "${path.basename(dir)}" and taste.json name "${taste.name}" differ`);
  const dialIds = Object.fromEntries(dials().map((d) => [d.id, d.positions.map((p) => p.id)]));
  const typeIds = designTypes().types.map((t) => t.id);
  const checkDials = (obj, where) => {
    for (const [k, v] of Object.entries(obj)) {
      if (k === 'notes') continue;
      if (!dialIds[k]) errs.push(`${where}: unknown dial "${k}"`);
      else if (!dialIds[k].includes(String(v))) errs.push(`${where}: "${v}" isn't a position of ${k} (${dialIds[k].join(', ')})`);
    }
  };
  checkDials(taste.defaults || {}, 'defaults');
  if (taste.colors !== undefined && (!Array.isArray(taste.colors) || !taste.colors.length || taste.colors.length > 3 || taste.colors.some((c) => !/^#[0-9a-fA-F]{6}$/.test(c))))
    errs.push('colors: one to three colours, each written like #0073e9');
  for (const [k, v] of Object.entries(taste.variants || {})) { // a follow-up pick must belong to the kind that was picked
    const pos = dials().find((d) => d.id === k)?.positions.find((p) => p.id === String(taste.defaults?.[k]));
    if (!pos) errs.push(`variants: unknown setting "${k}"`);
    else if (!(pos.variants || []).some((x) => x.id === v)) errs.push(`variants.${k}: "${v}" isn't one of ${pos.name}'s (${(pos.variants || []).map((x) => x.id).join(', ') || 'it has none'})`);
  }
  for (const [t, v] of Object.entries(taste.types || {})) {
    if (!typeIds.includes(t)) errs.push(`types: unknown design type "${t}"`);
    checkDials(v, `types.${t}`);
  }
  for (const p of taste.patterns || []) {
    if (!fs.existsSync(path.join(KIT, 'patterns', p, 'pattern.json'))) errs.push(`patterns: no pattern "${p}" in the library`);
  }
  for (const f of PACK_FILES) if (!fs.existsSync(path.join(dir, f))) errs.push(`missing ${f} (run \`tdk taste pack ${taste.name}\`)`);
  if (fs.existsSync(path.join(dir, 'dependencies.json'))) {
    errs.push(...validate(readJson(path.join(KIT, 'schemas/dependencies.schema.json')), readJson(path.join(dir, 'dependencies.json'))).map((e) => `dependencies.json ${e}`));
  }
  for (const p of taste.patterns || []) if (!fs.existsSync(path.join(dir, 'patterns', p, 'demo.html'))) errs.push(`patterns/${p}/demo.html missing in the pack`);
  if (fs.existsSync(path.join(dir, 'SKILL.md')) && !/^---\nname: [a-z0-9-]+\ndescription: /m.test(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'))) errs.push('SKILL.md has no Agent Skills front matter (name, description)');
  for (const r of taste.rounds || []) if (!fs.existsSync(path.join(dir, r.file))) errs.push(`rounds: ${r.file} missing`);
  return errs;
}

export function checkPatterns() {
  const schema = readJson(path.join(KIT, 'schemas/pattern.schema.json'));
  const errs = [];
  for (const d of fs.readdirSync(path.join(KIT, 'patterns'), { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const def = patternDef(d.name);
    errs.push(...validate(schema, def).map((e) => `patterns/${d.name}: ${e}`));
    if (def.id !== d.name) errs.push(`patterns/${d.name}: id "${def.id}" differs from its folder`);
    for (const f of Object.values(def.files)) if (!fs.existsSync(path.join(KIT, 'patterns', d.name, f))) errs.push(`patterns/${d.name}: ${f} missing`);
    for (const x of def.dependencies || []) if (!fs.existsSync(path.join(KIT, 'patterns', x))) errs.push(`patterns/${d.name}: needs unknown pattern ${x}`);
  }
  return errs;
}

// Where each tool reads project skills, per its docs (checked 2026-12-17): Codex reads .agents/skills; Cursor reads
// .agents/skills, .cursor/skills and also .claude/skills; Claude Code reads .claude/skills.
const AGENT_DIRS = { claude: '.claude/skills', agents: '.agents/skills', codex: '.agents/skills', cursor: '.cursor/skills' };

/** Install a pack into a project so its AI reads it. */
export function use(name, { into = '.', agents = ['agents', 'claude'], designMd = false, pointer = true } = {}) {
  const src = tasteDir(name);
  const taste = loadTaste(name);
  const errs = checkPack(name);
  if (errs.length) throw new Error(`The pack isn't complete:\n  ${errs.join('\n  ')}`);
  const project = path.resolve(into);
  if (!fs.existsSync(project)) throw new Error(`Can't find the folder ${project}`);
  const skill = `taste-${taste.name}`;
  const done = [];
  for (const a of agents) if (!AGENT_DIRS[a]) throw new Error(`--agent is one of ${Object.keys(AGENT_DIRS).join(', ')} (or all)`);
  for (const d of [...new Set(agents.map((a) => AGENT_DIRS[a]))]) {
    const a = Object.keys(AGENT_DIRS).find((k) => AGENT_DIRS[k] === d);
    const dest = path.join(project, AGENT_DIRS[a], skill);
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(src, dest, { recursive: true, filter: (p) => path.relative(src, p).split(path.sep)[0] !== 'rounds' });
    done.push(path.relative(project, dest) || dest);
  }
  if (designMd) {
    const target = path.join(project, 'DESIGN.md');
    if (fs.existsSync(target)) done.push('DESIGN.md already exists: left as it is (your project brand wins; see the pack\'s precedence)');
    else { fs.copyFileSync(path.join(src, 'DESIGN.md'), target); done.push('DESIGN.md'); }
  }
  if (pointer) {
    const line = `\n## Design taste\n\nFollow the design taste in \`${AGENT_DIRS[agents[0]]}/${skill}/SKILL.md\` for anything visual (pages, screens, decks, graphics, video, 3D).\n`;
    for (const f of ['AGENTS.md', 'CLAUDE.md']) {
      const p = path.join(project, f);
      if (!fs.existsSync(p)) continue;
      const s = fs.readFileSync(p, 'utf8');
      if (s.includes(`/${skill}/SKILL.md`)) { done.push(`${f} already points at it`); continue; }
      if (s.trim() === '@AGENTS.md') continue; // CLAUDE.md that only includes AGENTS.md
      fs.appendFileSync(p, line);
      done.push(`${f}: added a pointer`);
    }
  }
  return { skill, done };
}

// ---------------------------------------------------------------- gallery

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function gallery() {
  const all = list();
  const repo = repoUrl();
  const dname = Object.fromEntries(dials().map((d) => [d.id, d]));
  const tname = Object.fromEntries(designTypes().types.map((t) => [t.id, t.name]));
  const cards = all.map((t) => {
    const look = t.look || lookFor({ ...t.defaults, variants: t.variants, colors: t.colors });
    const sw = ['ground', 'surface', 'ink', 'accent', 'accent2'].map((k) => look.colors[k]).filter(Boolean);
    const shot = fs.existsSync(path.join(TASTES, t.name, 'reference')) ? fs.readdirSync(path.join(TASTES, t.name, 'reference')).find((f) => /\.(png|jpg)$/.test(f)) : null;
    const chips = ['expression', 'depth_layers', 'depth_interaction', 'motion_interface', 'palette', 'mode'].filter((k) => t.defaults[k])
      .map((k) => `<span class="chip">${esc(dname[k]?.name)}: ${esc(dname[k]?.positions.find((p) => p.id === String(t.defaults[k]))?.name || t.defaults[k])}</span>`).join('');
    const where = repo ? `${repo}/tree/main/tastes/${t.name}` : `tastes/${t.name} in this repository`;
    const prompt = `Use the design taste pack at ${where}: install it as a skill in this project and follow its SKILL.md for anything visual.`;
    return `<article class="card" tabindex="0">
  ${shot ? `<img src="../tastes/${esc(t.name)}/reference/${esc(shot)}" alt="A page in the ${esc(t.title)} taste" loading="lazy">` : `<div class="noshot" style="background:${esc(look.colors.ground)};color:${esc(look.colors.ink)}"><b style="font-family:${esc(look.fonts.display.family)}">Aa</b></div>`}
  <div class="body">
    <div class="sw">${sw.map((c) => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</div>
    <h2>${esc(t.title)}</h2>
    <p class="by">${esc(t.name)} · by ${esc(t.author.name)} · v${esc(t.version)}${t.settled ? ` · settled ${esc(t.settled)}` : ' · draft'}</p>
    <p>${esc(t.summary)}</p>
    <div class="chips">${chips}</div>
    <p class="types">Settled for: ${Object.keys(t.types || {}).map((x) => esc(tname[x] || x)).join(', ') || 'no types yet'}</p>
    <details><summary>Use this taste</summary>
      <p>From a clone of the kit:</p><code>node bin/tdk.mjs taste use ${esc(t.name)} --into &lt;your project&gt;</code>
      <p>Or tell your AI:</p><code class="prompt">${esc(prompt)}</code>
      <button type="button" data-copy="${esc(prompt)}">Copy the prompt</button>
    </details>
  </div>
</article>`;
  }).join('\n');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Taste gallery · Taste Design Kit</title>
<style>
${fontFaces({ fonts: { kit: { source: 'bundled', id: 'inter', name: 'Inter', file: 'Inter.woff2', weights: [100, 900] } } }, '../fonts')}
${all.map((t) => fontFaces(t.look || lookFor({ ...t.defaults, variants: t.variants, colors: t.colors }), '../fonts')).join('\n')}
:root{--ground:#f4f5f7;--surface:#ffffff;--ink:#13161b;--ink2:#4a5260;--ink3:#5c6370;--line:#13161b14;--accent:#0062cc;--tape:#cfe3fb;
--ease:cubic-bezier(.22,1,.36,1);--shadow:0 1px 2px rgba(19,22,27,.06),0 2px 8px rgba(19,22,27,.07);--lifted:0 10px 24px rgba(19,22,27,.16)}
*{box-sizing:border-box}body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.55 Inter,system-ui,"Segoe UI",sans-serif}
main{max-width:1180px;margin:0 auto;padding:40px 24px 72px}h1{font-size:40px;letter-spacing:-.03em;margin:0 0 6px;font-weight:600}
.lead{color:var(--ink2);max-width:720px;margin:0 0 28px}.lead code{font:13px ui-monospace,Consolas,monospace;background:var(--raised);padding:1px 5px;border-radius:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:20px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:14px;overflow:hidden;box-shadow:var(--shadow);transition:transform .22s var(--ease),box-shadow .22s var(--ease)}
.card:is(:hover,:focus-within){transform:translateY(-3px);box-shadow:var(--lifted)}.card:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.card img,.noshot{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;object-position:top left;border-bottom:1px solid var(--line)}
.noshot{display:grid;place-items:center;font-size:72px}.body{padding:16px 18px 18px}
.sw{display:flex;gap:6px;margin-bottom:10px}.sw i{width:22px;height:22px;border-radius:6px;border:1px solid rgba(128,128,128,.4)}
h2{font-size:19px;margin:0;font-weight:600;letter-spacing:-.01em}.by{color:var(--ink3);font-size:13px;margin:2px 0 8px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.chip{font-size:12.5px;color:var(--ink2);background:var(--raised);border-radius:999px;padding:2px 9px}
.types{font-size:13px;color:var(--ink3)}details{margin-top:10px;border-top:1px solid var(--line);padding-top:10px}
summary{cursor:pointer;font-weight:600;color:var(--accent)}details code{display:block;font:12.5px/1.5 ui-monospace,Consolas,monospace;background:var(--frame);color:#e8ecf2;border-radius:8px;padding:9px 11px;white-space:pre-wrap;word-break:break-word}
details p{margin:10px 0 4px;font-size:14px;color:var(--ink2)}button{margin-top:8px;font:inherit;font-size:14px;font-weight:600;border:0;border-radius:8px;padding:8px 12px;background:var(--win);color:var(--on-win);cursor:pointer;transition:transform .22s var(--ease)}
button:is(:hover,:focus-visible){transform:translateY(-2px)}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.add{margin-top:36px;color:var(--ink2)}
@media (prefers-reduced-motion:reduce){.card,button{transition:none}.card:is(:hover,:focus-within),button:is(:hover,:focus-visible){transform:none}}
</style>${kitHead('../brand')}</head><body><main>
<h1>Taste gallery</h1>
<p class="lead">These are design tastes people found by picking "this or that". Open one and hand it to your AI. Each one is a
taste pack, which is a folder with a skill, a DESIGN.md, design tokens, working demos of how things move, and a quick self-check.
To find your own, run <code>node bin/tdk.mjs taste new &lt;name&gt;</code>.</p>
<div class="grid">${cards || '<p>No tastes yet.</p>'}</div>
<p class="add">${all.length} taste${all.length === 1 ? '' : 's'}. Want to add yours? CONTRIBUTING.md explains how.</p>
</main>
<script>document.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;navigator.clipboard.writeText(b.dataset.copy).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy the prompt',1500)},()=>{b.textContent='Select the text above to copy'})});</script>
${badge('../brand')}</body></html>`;
  const out = path.join(KIT, 'gallery', 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  return { out, count: all.length };
}

// ---------------------------------------------------------------- pre-publish scan

const SKIP = new Set(['.git', 'node_modules', '_archive', 'runs', '.tdk']);
const SECRET = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'], [/\bAKIA[0-9A-Z]{16}\b/, 'an AWS key'], [/\bgh[pousr]_[A-Za-z0-9]{30,}\b/, 'a GitHub token'],
  [/\bsk-[A-Za-z0-9_-]{20,}\b/, 'an API key (sk-...)'], [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, 'a Slack token'], [/\bhf_[A-Za-z0-9]{30,}\b/, 'a Hugging Face token'],
  [/\bEAA[A-Za-z0-9]{40,}\b/, 'a Meta access token'], [/(password|passwd|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*["'][^"'\s]{8,}["']/i, 'a hard-coded secret'],
];
const LOCAL_PATH = /\b[A-Za-z]:\\(Users|Documents and Settings)\\|\b[A-Za-z]:\/Users\/|\/Users\/[a-z]+\/|\/home\/[a-z]+\//;

export function scan(root = KIT, maxBytes = 2 * 1024 * 1024) {
  const problems = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue;
      const p = path.join(d, e.name);
      const rel = path.relative(root, p).replace(/\\/g, '/');
      if (e.isDirectory()) { walk(p); continue; }
      const st = fs.statSync(p);
      if (st.size > maxBytes) problems.push(`${rel}: ${(st.size / 1048576).toFixed(1)} MB (over ${maxBytes / 1048576} MB)`);
      if (/^\.env|\.pem$|\.key$|salt$/i.test(e.name)) problems.push(`${rel}: looks like a secrets file`);
      if (!/\.(md|json|mjs|js|css|html|txt|yml|yaml|svg)$/i.test(e.name) && e.name !== 'LICENSE' && e.name !== '.gitignore') continue;
      const s = fs.readFileSync(p, 'utf8');
      for (const [re, what] of SECRET) if (re.test(s) && !rel.startsWith('lib/tastes.mjs')) problems.push(`${rel}: ${what}`);
      const m = s.match(LOCAL_PATH);
      if (m && !rel.startsWith('lib/tastes.mjs')) problems.push(`${rel}: a local path ("${m[0]}")`);
    }
  };
  walk(root);
  return problems;
}
