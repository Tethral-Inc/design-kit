#!/usr/bin/env node
// Taste pack self-check (Taste Design Kit, MIT). Copied into every pack as checks/check.mjs.
// Usage: node checks/check.mjs <page.html> [more.html ...]
// Reads the page, its inline <style> and its local stylesheets, then checks the floor and this taste's rules.
// It reads files only: no network, no browser. It can't see everything; look at the page in use as well.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const tasteFile = [path.join(here, '..', 'taste.json'), path.join(here, 'taste.json')].find((p) => fs.existsSync(p));
const taste = tasteFile ? JSON.parse(fs.readFileSync(tasteFile, 'utf8')) : { rules: [], look: null, defaults: {} };
// A taste without its own "look" gets one from its settings; tokens.json next to it holds that look's colours and fonts.
if (!taste.look && tasteFile) {
  const tok = path.join(path.dirname(tasteFile), 'tokens.json');
  if (fs.existsSync(tok)) {
    const t = JSON.parse(fs.readFileSync(tok, 'utf8'));
    taste.look = {
      colors: Object.fromEntries(Object.entries(t.color || {}).map(([k, v]) => [k, v.$value?.hex]).filter(([, v]) => v)),
      fonts: Object.fromEntries(Object.entries(t.font || {}).map(([k, v]) => [k, { family: [].concat(v.$value).join(', ') }])),
    };
  }
}
const ruleText = (taste.rules || []).join(' ').toLowerCase();
const has = (s) => ruleText.includes(s);

function gather(file) {
  const html = fs.readFileSync(file, 'utf8');
  let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  for (const m of html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)) {
    const href = (m[0].match(/href=["']([^"']+)["']/) || [])[1];
    if (!href || /^(https?:)?\/\//.test(href)) continue;
    const p = path.resolve(path.dirname(file), href.split('?')[0]);
    if (fs.existsSync(p)) css += '\n' + fs.readFileSync(p, 'utf8');
  }
  const inlineStyles = [...html.matchAll(/style="([^"]*)"/gi)].map((m) => m[1]).join(';');
  return { html, css, all: css + '\n' + inlineStyles };
}

function rules(css) { // flat list of [selector, declarations]; nested @media blocks come out as their inner rules
  const out = [];
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) out.push([m[1].trim(), m[2]]);
  return out;
}

const hexes = (s) => [...s.matchAll(/#([0-9a-f]{6})\b/gi)].map((m) => m[1].toLowerCase());
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const near = (a, b) => rgb(a).reduce((s, v, i) => s + Math.abs(v - rgb(b)[i]), 0) <= 24;

export function check(file) {
  const { html, css, all } = gather(file);
  const R = rules(css);
  const found = [];
  const fail = (id, msg) => found.push({ level: 'FAIL', id, msg });
  const warn = (id, msg) => found.push({ level: 'WARN', id, msg });
  const hoverish = R.filter(([s]) => /:hover|:focus|:active|\.is-active|\.is-facing/.test(s));

  // ---- the floor
  if (!/<meta[^>]+name=["']viewport["']/i.test(html)) fail('floor.phones', 'No viewport meta tag: phones will render it zoomed out.');
  const moves = /transition|animation/.test(all);
  if (moves && !/prefers-reduced-motion/.test(css)) fail('floor.reduced-motion', 'It animates but has no prefers-reduced-motion rule.');
  if (/transition\s*:\s*all\b/.test(all) && !has('transition: all')) fail('floor.transition-all', '"transition: all" found; name the properties that move.');
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].filter((m) => !/\balt=/.test(m[0]));
  if (imgs.length) fail('floor.alt', `${imgs.length} image(s) without alt text.`);
  if (/background-clip\s*:\s*text/.test(all) && /gradient/.test(all) && !has('gradient')) warn('default.gradient-text', 'Gradient-filled text (an "AI look" default; allowed only if the taste says why).');
  if (/<(audio|video)\b[^>]*autoplay(?![^>]*muted)[^>]*>/i.test(html)) fail('floor.sound', 'Media autoplays with sound.');
  if (/outline\s*:\s*(none|0)\b/.test(all) && !/:focus-visible/.test(css)) warn('floor.focus', 'Outlines removed with no :focus-visible style: keyboard users lose their place.');

  // ---- this taste's rules
  if (has('no text scaling')) {
    const bad = hoverish.filter(([, d]) => /scale\(/.test(d));
    if (bad.length) fail('taste.no-text-scale', `scale() on pointer/focus in: ${bad.slice(0, 3).map(([s]) => s).join(' | ')}. Move it instead (translateY).`);
  }
  if (has('real weight')) {
    const bad = hoverish.filter(([, d]) => /-webkit-text-stroke|text-shadow/.test(d));
    if (bad.length) fail('taste.real-bold', `Faked bold (text-stroke or text-shadow) in: ${bad.slice(0, 3).map(([s]) => s).join(' | ')}. Use a real weight with a hidden bold copy (patterns/steady-bold).`);
  }
  if (has('3d only while idle') && /rotate[XY3]|rotate3d/.test(all)) {
    const flat = R.some(([s, d]) => /:hover|:focus-within|\.is-facing/.test(s) && /transform\s*:\s*none/.test(d));
    const scripted = /rotate[XY]\(\s*var\(/.test(all);
    if (!flat && scripted) warn('taste.tilt-flat', 'The tilt is driven by a script (CSS variables), so this check can\'t see it go flat: point at it and confirm it faces you.');
    else if (!flat) fail('taste.tilt-flat', 'Something tilts but nothing returns it to "transform: none" in use (patterns/idle-tilt).');
  }
  if (has('calm controls')) {
    const bad = R.filter(([s, d]) => /\b(button|a|tr|li|\.btn)\b/.test(s) && /animation\s*:[^;]*infinite/.test(d));
    if (bad.length) fail('taste.calm-controls', `Controls animate on their own: ${bad.slice(0, 3).map(([s]) => s).join(' | ')}.`);
  }
  if (has('monospace for')) {
    const bad = R.filter(([s, d]) => /(^|,)\s*(body|p|li)\b/.test(s) && /font-family\s*:[^;]*(mono|consolas|courier)/i.test(d));
    if (bad.length) warn('taste.mono-prose', `Monospace on prose: ${bad.slice(0, 3).map(([s]) => s).join(' | ')}.`);
  }
  if (has('linked to it') && /class=["'][^"']*\b(menu|steps|scenes|tabs)\b/i.test(html) && !/data-link=|tdk-linked/.test(html)) {
    warn('taste.linked-menu', 'A menu was found but nothing links it to its visual (patterns/linked-depth). Ignore if it controls no picture.');
  }

  // ---- the look
  if (taste.look && taste.look.colors) {
    const pal = Object.values(taste.look.colors).filter((v) => v.startsWith('#')).map((v) => v.slice(1, 7).toLowerCase());
    const off = [...new Set(hexes(all))].filter((h) => !pal.some((p) => near(p, h)));
    if (off.length > 3) warn('look.palette', `${off.length} colours aren't in the taste's palette, e.g. ${off.slice(0, 5).map((h) => '#' + h).join(', ')}. Use tokens.css.`);
    const fams = Object.values(taste.look.fonts || {}).map((f) => (f.name || f.family.split(',')[0]).replace(/"/g, '').toLowerCase());
    const used = [...new Set([...all.matchAll(/font-family\s*:\s*([^;}{]+)/gi)].map((m) => m[1].split(',')[0].replace(/["']/g, '').trim().toLowerCase()))]
      .filter((f) => f && !f.startsWith('var(') && !['inherit', 'system-ui', 'sans-serif', 'serif', 'monospace', 'ui-monospace'].includes(f));
    const strange = used.filter((f) => !fams.some((x) => x.includes(f) || f.includes(x)));
    if (strange.length) warn('look.fonts', `Fonts outside the taste: ${strange.join(', ')}.`);
  }
  return found;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const files = process.argv.slice(2);
  if (!files.length) { console.log('Usage: node checks/check.mjs <page.html> [more.html ...]'); process.exit(2); }
  let fails = 0;
  for (const f of files) {
    const res = check(f);
    console.log(`${f}: ${res.filter((r) => r.level === 'FAIL').length} fail, ${res.filter((r) => r.level === 'WARN').length} warn`);
    for (const r of res) console.log(`  ${r.level} ${r.id}: ${r.msg}`);
    fails += res.filter((r) => r.level === 'FAIL').length;
  }
  console.log(`\nTaste: ${taste.title || '(no taste.json found)'}. The check reads files only; also look at the page in use.`);
  process.exit(fails ? 1 : 0);
}
