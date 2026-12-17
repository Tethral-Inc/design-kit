// The result preview: after a round, show the taste drawn on a few of its design types and ask
// "is this what you meant?". Live pages, so pointing, depth and motion can be tried, not just looked at.
import fs from 'node:fs';
import path from 'node:path';
import { KIT, dials, designTypes, tasteMd } from './pack.mjs';
import { badge, kitHead } from './brand.mjs';
import { tasteDir, loadTaste } from './tastes.mjs';
import { specimen, frameFor } from './specimens.mjs';
import { serve } from './server.mjs';

const MAX = 6;
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
export const previewDir = (name) => path.join(KIT, '.tdk', name, 'preview');

/** Settings for one design type: the taste's defaults with that type's own settings on top. */
export function settingsFor(taste, typeId) {
  const own = Object.fromEntries(Object.entries(taste.types?.[typeId] || {}).filter(([k]) => k !== 'notes'));
  return { ...taste.defaults, ...own, variants: { ...(taste.variants || {}) }, colors: taste.colors };
}

/** Up to six types: the ones the latest round asked about first, then one per kind of layout, so the preview is varied. */
export function previewTypes(taste, dir) {
  const all = designTypes().types;
  const chosen = Object.keys(taste.types || {}).filter((t) => all.some((x) => x.id === t));
  const last = (taste.rounds || []).at(-1);
  const specFile = last && path.join(dir, last.file.replace(/\.json$/, '.spec.json'));
  const sp = specFile && fs.existsSync(specFile) ? readJson(specFile) : null;
  const asked = !sp ? [] : sp.pairs ? [...new Set(sp.pairs.map((p) => p.type))] : sp.types || [];
  const layout = (id) => all.find((x) => x.id === id).layout;
  const out = [], seen = new Set();
  for (const pass of [asked, chosen]) for (const t of pass) {
    if (out.length >= MAX || out.includes(t) || !chosen.includes(t) || seen.has(layout(t))) continue;
    out.push(t); seen.add(layout(t));
  }
  for (const t of [...asked, ...chosen]) if (out.length < MAX && !out.includes(t) && chosen.includes(t)) out.push(t);
  return out;
}

/** Write the preview pages. `changes` is what the latest apply did, line by line (kept for later previews). */
export function writePreview(name, { changes } = {}) {
  const dir = tasteDir(name);
  const taste = loadTaste(name);
  const out = previewDir(name);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const changesFile = path.join(KIT, '.tdk', name, 'last-apply.json');
  if (changes) fs.writeFileSync(changesFile, JSON.stringify({ changes, at: new Date().toISOString() }, null, 1));
  const lastChanges = changes || (fs.existsSync(changesFile) ? readJson(changesFile).changes : []);
  const types = previewTypes(taste, dir);
  const D = Object.fromEntries(dials().map((d) => [d.id, d]));
  const tname = Object.fromEntries(designTypes().types.map((t) => [t.id, t.name]));
  for (const t of types) fs.writeFileSync(path.join(out, `${t}.html`), specimen(t, settingsFor(taste, t), taste.look));

  const look = taste.look;
  const sw = look ? ['ground', 'surface', 'ink', 'accent', 'accent2'].map((k) => look.colors[k]).filter(Boolean) : null;
  const overrides = types.map((t) => {
    const own = Object.entries(taste.types?.[t] || {}).filter(([k]) => k !== 'notes' && String(taste.defaults[k]) !== String(taste.types[t][k]));
    return own.length ? `${tname[t]}: ${own.map(([k, v]) => `${D[k]?.name || k} ${D[k]?.positions.find((p) => p.id === String(v))?.name || v}`).join(', ')}` : '';
  }).filter(Boolean);
  const roundNo = (taste.rounds || []).at(-1)?.round;
  const lastRound = (taste.rounds || []).at(-1);
  const ansFile = lastRound && path.join(dir, lastRound.file);
  const specFile = ansFile && ansFile.replace(/\.json$/, '.spec.json');
  const roundSpec = ansFile && fs.existsSync(ansFile) && fs.existsSync(specFile) ? readJson(specFile) : null;
  const said = !roundSpec ? [] : roundSpec.pairs
    ? roundSpec.pairs.map((p) => [p, readJson(ansFile).answers?.[p.id]]).filter(([, a]) => a && a.note).map(([p, a]) => `${p.differs} (${tname[p.type]}): "${a.note}"`)
    : (readJson(ansFile).log || []).filter((e) => e.note).map((e) => `${D[e.dial]?.name || e.dial} (${tname[e.type] || e.type}): "${e.note}"`);
  const data = { name, frames: Object.fromEntries(types.map((t) => [t, frameFor(t)])) };
  // the result people take away: one file to paste into their AI or save in their project
  const md = tasteMd(taste);
  fs.writeFileSync(path.join(out, 'TASTE.md'), md);
  const open = (taste.unsettled || []).filter((u) => !/\(no rounds yet\)|\(overall settings only\)/.test(u));

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(taste.title)}: is this what you meant?</title>
<style>
@font-face{font-family:Inter;src:url("/fonts/Inter.woff2") format("woff2");font-weight:100 900;font-display:swap}
:root{--ground:#f4f5f7;--surface:#ffffff;--raised:#eaedf1;--ink:#13161b;--ink2:#4a5260;--ink3:#5c6370;--line:#13161b14;--accent:#0062cc;--tape:#cfe3fb;--win:#0b1220;
--ease:cubic-bezier(.22,1,.36,1);--rest:0 1px 2px rgba(19,22,27,.06),0 2px 8px rgba(19,22,27,.07);--lifted:0 12px 28px rgba(19,22,27,.18)}
*{box-sizing:border-box}body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.5 Inter,system-ui,"Segoe UI",sans-serif}
main{max-width:1320px;margin:0 auto;padding:24px 24px 48px}h1{font-size:28px;letter-spacing:-.02em;margin:0 0 6px;font-weight:600}
.sum{font-size:18px;color:var(--ink2);max-width:880px;margin:0 0 18px}
.top{display:grid;grid-template-columns:1.2fr 1fr;gap:18px;margin-bottom:20px}
.box{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px 18px;box-shadow:var(--rest)}
.box h2{font-size:16px;margin:0 0 8px}.box ul{margin:0;padding-left:18px}.box li{margin:2px 0}.box p{margin:6px 0}
.ask{border-color:var(--tape);background:var(--ask)}.ask code,.box code{font:13px ui-monospace,Consolas,monospace;background:var(--raised);padding:1px 6px;border-radius:5px}
.sw{display:flex;gap:6px;margin-top:10px}.sw i{width:24px;height:24px;border-radius:6px;border:1px solid var(--line)}
.hint{color:var(--ink3);font-size:14px;margin:0 0 10px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:18px}
.card{background:var(--frame);border-radius:14px;padding:8px;box-shadow:var(--rest);transition:transform .3s var(--ease),box-shadow .3s var(--ease)}
.card:hover{transform:translateY(-3px);box-shadow:var(--lifted)}
.bar{display:flex;justify-content:space-between;align-items:center;color:var(--frame-ink);font-size:13px;padding:2px 6px 8px}.bar a{color:#e8ecf2}
.vp{position:relative;overflow:hidden;border-radius:8px;background:#000}.vp iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0}
.box a{color:var(--accent);font-weight:600}details{margin-top:8px}summary{cursor:pointer;color:var(--accent);font-weight:600}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.take{margin-top:24px}.take pre{max-height:420px;overflow:auto;white-space:pre-wrap;font:13px/1.5 ui-monospace,Consolas,monospace;background:var(--raised);border-radius:10px;padding:14px 16px;margin:12px 0}
.acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.take button,.take .btn{font:600 15px/1 Inter,system-ui,sans-serif;padding:11px 16px;border-radius:9px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;text-decoration:none;box-shadow:var(--rest)}
.take button.primary{background:var(--win);color:var(--on-win);border-color:var(--win)}
@media (max-width:820px){.top{grid-template-columns:1fr}.grid{grid-template-columns:1fr}h1{font-size:23px}}
@media (prefers-reduced-motion:reduce){.card{transition:none}.card:hover{transform:none}}
</style>${kitHead('/brand')}</head><body><main>
<h1>${esc(taste.title)}${roundNo ? `, after round ${roundNo}` : ''}</h1>
<p class="sum">${esc(taste.summary)}</p>
<div class="top">
 <div class="box">${lastChanges.length ? `<h2>What changed${roundNo ? ` in round ${roundNo}` : ''}</h2><ul>${lastChanges.map((l) => `<li>${esc(l.trim())}</li>`).join('')}</ul>`
   : `<h2>The settings</h2><ul>${Object.entries(taste.defaults).filter(([k]) => D[k] && !['direction_source', 'surface_fit', 'enforcement'].includes(k)).map(([k, v]) => `<li>${esc(D[k].name)}: ${esc(D[k].positions.find((p) => p.id === String(v))?.name || v)}</li>`).join('')}</ul>`}
 ${said.length ? `<h2 style="margin-top:12px">In your words</h2><ul>${said.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="hint">Notes don't change settings by themselves. If one asks for something your picks didn't cover, do another round or tell your AI.</p>` : ''}
 ${overrides.length ? `<p class="hint" style="margin-top:10px">Set differently for one kind of design: ${overrides.map(esc).join('; ')}</p>` : ''}
 ${sw ? `<div class="sw">${sw.map((c) => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</div>` : ''}</div>
 <div class="box ask"><h2>Is this what you meant?</h2>
  <p><b>If it is,</b> <a href="#take">take your taste with you</a>. It's one file you paste into your AI.</p>
  <p><b>If it's close but something's off,</b> run another round with <code>tdk taste round ${esc(name)}</code>. It starts from these settings. Or just tell your AI in your own words ("calmer", "fade the other buttons") and it can turn that into a setting or a rule.</p>
  ${overrides.length ? '' : '<p class="hint">Everything you make uses the same settings. If you want one of them to look different, like the slides calmer than the landing page, a quick round tunes each one on its own.</p>'}
  ${open.length ? `<details><summary>Still open (${open.length})</summary><ul>${open.map((u) => `<li>${esc(u)}</li>`).join('')}</ul><p class="hint">You picked "Neither" for these. Your AI will ask you about them, or you can try them again in another round.</p></details>` : ''}
 </div>
</div>
<p class="hint">These are live pages, so point at the rows, menus and buttons, and give anything that moves a few seconds. Open one full size to get a closer look.</p>
<div class="grid">${types.map((t) => `<div class="card"><div class="bar"><span>${esc(tname[t])}</span><a href="${t}.html" target="_blank" rel="noopener">Open full size</a></div><div class="vp"><iframe src="${t}.html" title="${esc(tname[t])} in this taste" data-t="${t}" loading="lazy"></iframe></div></div>`).join('')}</div>
<section class="box take" id="take"><h2>Take your taste with you</h2>
<p>This is your whole taste in one file. <b>Copy it and paste it into Claude, ChatGPT, Cursor or whatever AI you use</b>, and ask it to design in your taste. Or save it in your project as <code>TASTE.md</code> so your AI finds it every time.</p>
<p class="acts"><button id="copy" class="primary">Copy my taste</button> <a class="btn" href="TASTE.md" download="TASTE.md">Download TASTE.md</a> <span class="hint" id="copied" aria-live="polite"></span></p>
<pre id="md" tabindex="0" aria-label="Your taste as Markdown">${esc(md)}</pre>
<p class="hint">If you code, the full pack has the fonts, working demos of each interaction and a self-check: <code>tdk taste pack ${esc(name)}</code>, then <code>tdk taste use ${esc(name)} --into &lt;your project&gt;</code>.</p></section>
</main>
<script>document.getElementById('copy').addEventListener('click',()=>{const t=document.getElementById('md').textContent,o=document.getElementById('copied');
navigator.clipboard.writeText(t).then(()=>{o.textContent='Copied. Now paste it into your AI.'},()=>{const r=document.createRange();r.selectNodeContents(document.getElementById('md'));const s=getSelection();s.removeAllRanges();s.addRange(r);o.textContent='Selected. Press Ctrl+C (or Cmd+C) to copy.'})});
const F=${JSON.stringify(data.frames)};
function fit(){document.querySelectorAll('iframe[data-t]').forEach(f=>{const [w,h]=F[f.dataset.t],vp=f.parentNode,k=vp.clientWidth/w;f.style.width=w+'px';f.style.height=h+'px';f.style.transform='scale('+k+')';vp.style.height=Math.min(h*k,innerHeight*.7)+'px'})}
addEventListener('resize',fit);fit();</script>
${badge('/brand')}</body></html>`;
  fs.writeFileSync(path.join(out, 'index.html'), html);
  return { dir: out, types };
}

export async function startPreview(name, { port = 8772 } = {}) {
  writePreview(name);
  await serve(KIT, { port, quiet: true });
  return { url: `http://127.0.0.1:${port}/.tdk/${name}/preview/` };
}
