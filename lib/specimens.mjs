// Specimens: one adjustable sample per layout family, rendered from dial settings. Two specimens that differ in
// one dial show exactly that difference. Offline only: the kit's own fonts, CSS and inline SVG, nothing from the web.
// Content is a fictional product (Acme, a screen-recording-to-clips app) so nothing real is implied.
import { lookFor, lookCss, settings, fontFaces } from './looks.mjs';
import { designTypes } from './pack.mjs';

export const FRAME = { page: [1280, 800], app: [1280, 800], mobile: [430, 880], chart: [1280, 800], slide: [1280, 720],
  brand: [1280, 800], social: [1080, 1350], motion: [540, 960], scene3d: [1280, 720], game: [1280, 720] };
const SOCIAL_FRAME = { post: [1080, 1350], ad: [1200, 628], thumbnail: [1280, 720], poster: [900, 1260] };

export function frameFor(typeId) {
  const t = designTypes().types.find((x) => x.id === typeId);
  if (!t) throw new Error(`Unknown design type ${typeId}`);
  return t.layout === 'social' ? SOCIAL_FRAME[t.variant] : FRAME[t.layout];
}

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const PAPER = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.035 .6' numOctaves='3'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .35 0 0 0 0 .2 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)'/%3E%3C/svg%3E")`;

function baseCss(s, look) {
  return `${fontFaces(look, '/fonts')}
${lookCss(look)}
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{background:var(--ground);color:var(--ink);font:var(--size-body)/1.55 var(--font-text);overflow:hidden;position:relative;--sp:var(--space)}
h1,h2,h3,.display{font-synthesis:none;font-family:var(--font-display);font-weight:var(--weight-display);letter-spacing:var(--tracking-display);margin:0;line-height:1.05}
.display{font-size:var(--size-display)}h2{font-size:var(--size-h1)}h3{font-size:18px;letter-spacing:-.01em}
p{margin:0}.muted{color:var(--ink2)}.quiet{color:var(--ink3);font-size:var(--size-small)}.data{font-family:var(--font-mono);font-size:var(--size-small)}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md)}
.btn{display:inline-flex;align-items:center;gap:8px;font:600 15px/1 var(--font-text);padding:12px 18px;border-radius:var(--r-sm);border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer}
.btn.primary{background:var(--accent);border-color:transparent;color:var(--on-accent)}
.chip{display:inline-block;font-size:12px;padding:2px 9px;border-radius:999px;background:var(--raised);color:var(--ink2)}
.bar{height:8px;border-radius:999px;background:var(--raised);overflow:hidden}.bar i{display:block;height:100%;background:var(--accent);border-radius:inherit}
/* depth: layers */
body[data-depth=flat] .panel,body[data-depth=flat] .btn{box-shadow:none}
body[data-depth=raised] .panel,body[data-depth=layered] .panel,body[data-depth=world] .panel{box-shadow:var(--tdk-shadow-rest)}
.world{position:absolute;inset:0;pointer-events:none;display:none}body[data-depth=world] .world{display:block}
.window{border-radius:var(--r-lg);overflow:hidden}body[data-depth=layered] .window,body[data-depth=world] .window{box-shadow:var(--tdk-shadow-window)}
body[data-depth=layered] .tilt,body[data-depth=world] .tilt{transform:perspective(1600px) rotateX(5deg) rotateY(-7deg);transition:transform var(--tdk-dur-move) var(--tdk-ease-out)}
body[data-depth=layered] .tilt:hover,body[data-depth=world] .tilt:hover{transform:none}
/* 3D kinds: isometric and a 3D scene (the tilted window is the default) */
body[data-depth=world][data-dv=iso],body[data-depth=world][data-dv=scene]{isolation:isolate}
body[data-depth=world][data-dv=iso] .world,body[data-depth=world][data-dv=scene] .world{display:none}
body[data-depth=world][data-dv=iso]::before{content:"";position:absolute;inset:0;z-index:-1;background:repeating-linear-gradient(30deg,transparent 0 46px,color-mix(in srgb,var(--ink) 14%,transparent) 46px 48px),repeating-linear-gradient(150deg,transparent 0 46px,color-mix(in srgb,var(--ink) 14%,transparent) 46px 48px)}
body[data-depth=world][data-dv=iso] .tilt{transform:rotateX(50deg) rotateZ(-38deg) scale(.82);box-shadow:-14px 14px 0 color-mix(in srgb,var(--accent) 45%,var(--raised)),-28px 28px 50px rgba(0,0,0,.18)}
body[data-depth=world][data-dv=scene]::before{content:"";position:absolute;left:-50%;right:-50%;bottom:-30%;height:80%;z-index:-1;transform:perspective(700px) rotateX(72deg);transform-origin:50% 100%;background:repeating-linear-gradient(90deg,color-mix(in srgb,var(--ink) 22%,transparent) 0 3px,transparent 3px 90px),repeating-linear-gradient(0deg,color-mix(in srgb,var(--ink) 22%,transparent) 0 3px,transparent 3px 90px),color-mix(in srgb,var(--accent) 16%,var(--raised));mask-image:linear-gradient(transparent 0,#000 45%)}
body[data-depth=world][data-dv=scene] .tilt{transform:perspective(1100px) translateZ(60px) rotateY(-16deg) rotateX(6deg);box-shadow:0 60px 60px -30px rgba(0,0,0,.35)}
body[data-depth=world][data-dv] .tilt:hover{transform:none}
/* texture */
body[data-tex=grain]::after,body[data-tex=paper]::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:50;opacity:.5;mix-blend-mode:multiply}
body[data-tex=grain]::after{background:${GRAIN};opacity:.35}body[data-mode=dark][data-tex=grain]::after{mix-blend-mode:screen;opacity:.18}
body[data-tex=paper]::after{background:${PAPER}}
body[data-amount=blocks]{isolation:isolate}.cblock{position:absolute;right:0;top:12%;bottom:0;width:42%;background:var(--accent);border-top-left-radius:var(--r-lg);z-index:-1}body[data-tex=paper]{background-color:color-mix(in srgb,var(--ground) 88%,#d9c7a3)}
body[data-tex=glass] .panel{background:color-mix(in srgb,var(--surface) 55%,transparent);backdrop-filter:blur(16px) saturate(1.3);border-color:color-mix(in srgb,var(--ink) 12%,transparent);box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 70%,transparent),var(--tdk-shadow-rest)}
/* background: what's behind the page. One choice of its own, so a glow is never a side effect of another pick */
body[data-bg=pattern]{background-image:radial-gradient(color-mix(in srgb,var(--ink) 9%,transparent) 1.2px,transparent 1.6px);background-size:22px 22px}
body[data-bg=pattern][data-bgv=grid]{background-image:linear-gradient(color-mix(in srgb,var(--ink) 9%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--ink) 9%,transparent) 1px,transparent 1px);background-size:28px 28px}
body[data-bg=pattern][data-bgv=lines]{background-image:repeating-linear-gradient(135deg,color-mix(in srgb,var(--ink) 9%,transparent) 0 1px,transparent 1px 14px);background-size:auto}
body[data-bg=glow]{background-image:radial-gradient(60% 55% at 18% 12%,color-mix(in srgb,var(--accent) 35%,var(--ground)) 0,transparent 70%),radial-gradient(55% 60% at 92% 95%,color-mix(in srgb,var(--accent2) 40%,var(--ground)) 0,transparent 70%)}
/* motion: interface (applied to .row and .btn by class) */
.mui-lift{transition:transform var(--tdk-dur-fade) var(--tdk-ease-out),box-shadow var(--tdk-dur-fade) var(--tdk-ease-out)}
.mui-lift:hover{transform:translateY(-3px);box-shadow:var(--tdk-shadow-lifted)}
.mui-spring{transition:transform var(--tdk-dur-spring) var(--tdk-ease-spring)}.mui-spring:hover{transform:translateY(-4px) rotate(-1deg)}
.mui-slide{background-image:linear-gradient(color-mix(in srgb,var(--ink) 11%,transparent),color-mix(in srgb,var(--ink) 11%,transparent));background-repeat:no-repeat;background-size:0% 100%;transition:background-size var(--tdk-dur-move) var(--tdk-ease-out)}
.mui-slide:hover{background-size:100% 100%}
.mui-group .mui-item{transition:opacity var(--tdk-dur-fade) var(--tdk-ease-out)}.mui-group:hover .mui-item{opacity:.38}.mui-group .mui-item:hover{opacity:1}
/* depth: interaction (linked) */
.lnk-item{transition:transform var(--tdk-dur-move) var(--tdk-ease-out),opacity var(--tdk-dur-move) var(--tdk-ease-out)}
.lnk-stage{position:relative;perspective:1200px}.lnk-vis{position:absolute;inset:0;transition:transform var(--tdk-dur-move) var(--tdk-ease-out),opacity var(--tdk-dur-move) var(--tdk-ease-out)}
.lnk-vis:not(.on){opacity:0}
body[data-dint=linked] .lnk-vis:not(.on){opacity:.3;transform:translateZ(-90px) translateY(-14px)}
body[data-dint=linked] .lnk.has-on .lnk-item:not(.on){opacity:.5}body[data-dint=linked] .lnk-item.on{transform:translateY(-3px);font-weight:700}
body[data-dint=lift] .lnk-item.on{transform:translateY(-3px);box-shadow:var(--tdk-shadow-lifted)}
.lnk-item.on{border-color:var(--accent)}
/* illustration kinds: line drawing and hand-drawn */
body[data-iv=line] .vis-ill *{fill:none!important;stroke:var(--ink);stroke-width:3px}
body[data-iv=hand] .vis-ill g.art{filter:url(#rough)}body[data-iv=hand] .vis-ill *:not(g):not(filter):not(feTurbulence):not(feDisplacementMap){stroke:var(--ink);stroke-width:3px;fill-opacity:.55}
/* motion: pictures */
@keyframes arrive{from{opacity:0;translate:0 24px}to{opacity:1;translate:0 0}}
@keyframes drift{0%,100%{translate:0 0}50%{translate:0 -10px}}
@keyframes fill{from{width:8%}to{width:92%}}
body[data-mpic=moment] .pic{animation:arrive calc(900ms * var(--pace,1)) var(--tdk-ease-out) both}
body[data-mpic=ambient] .pic{animation:drift calc(6s * var(--pace,1)) ease-in-out infinite}
body[data-mpic=ambient] .bar.live i{animation:fill calc(5s * var(--pace,1)) linear infinite}
body[data-mui=instant] *{transition:none!important}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
}

// ---------------------------------------------------------------- shared pieces

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function worldSvg() { // layered hills for depth_layers = world
  return `<svg class="world" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<path d="M0 520 C200 430 360 470 520 420 S860 380 1040 440 1280 400 1280 400V800H0Z" fill="var(--accent2)" opacity=".45"/>
<path d="M0 600 C240 520 420 590 640 530 S1000 500 1280 560V800H0Z" fill="var(--accent)" opacity=".38"/>
<path d="M0 690 C300 630 520 700 820 650 S1160 640 1280 670V800H0Z" fill="var(--ink)" opacity=".22"/>
</svg>`;
}

function visual(kind, label = 'Acme') { // the imagery dial
  switch (kind) {
    case 'none': return '';
    case 'type': return `<div class="pic vis-type" style="font:var(--weight-display) clamp(80px,14vw,190px)/.85 var(--font-display);letter-spacing:-.05em;color:var(--accent-text)">${esc(label)}</div>`;
    case 'illustration': return `<svg class="pic vis-ill" viewBox="0 0 400 300" style="width:100%;height:100%" role="img" aria-label="An illustration"><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter><g class="art"><circle cx="300" cy="90" r="56" fill="var(--accent2)"/><path d="M40 250 Q140 120 230 200 T380 170 V300 H40Z" fill="var(--accent)" opacity=".85"/><rect x="90" y="120" width="120" height="90" rx="var(--r-md)" fill="var(--surface)" stroke="var(--ink)" stroke-width="3"/><path d="M118 150h64M118 172h40" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/><circle cx="214" cy="118" r="16" fill="var(--ink)"/></g></svg>`;
    case 'photo': return `<div class="pic" role="img" aria-label="A photograph would go here" style="width:100%;height:100%;border-radius:var(--r-md);background:linear-gradient(160deg,#7f9cb5 0,#c9b58f 55%,#6b5a43 100%);position:relative;overflow:hidden"><div style="position:absolute;inset:auto 0 0 0;height:45%;background:linear-gradient(180deg,transparent,#2b241b)"></div><span class="chip" style="position:absolute;left:12px;top:12px">photo placeholder</span></div>`;
    case '3d': return `<div class="pic" style="width:100%;height:100%;display:grid;place-items:center;perspective:700px"><div style="width:150px;height:150px;transform:rotateX(-22deg) rotateY(38deg);transform-style:preserve-3d;position:relative">${['translateZ(75px)', 'rotateY(90deg) translateZ(75px)', 'rotateX(90deg) translateZ(75px)'].map((t, i) => `<div style="position:absolute;inset:0;transform:${t};border-radius:var(--r-sm);background:color-mix(in srgb,var(--accent) ${[100, 70, 85][i]}%,#000)"></div>`).join('')}</div></div>`;
    default: return productShot(); // product
  }
}

function productShot() { // the product working, in a small window
  const rows = [['Set up two-factor login', '14:32', 'Exported'], ['Invite a teammate', '06:10', 'Ready'], ['Connect a bank account', '21:47', 'Finding steps']];
  return `<div class="pic window panel tilt" style="background:var(--surface);width:100%;height:100%;display:flex;flex-direction:column">
<div style="display:flex;gap:6px;padding:10px 12px;border-bottom:1px solid var(--line)"><i style="width:9px;height:9px;border-radius:50%;background:var(--raised)"></i><i style="width:9px;height:9px;border-radius:50%;background:var(--raised)"></i><i style="width:9px;height:9px;border-radius:50%;background:var(--raised)"></i></div>
<div style="padding:14px;display:grid;gap:10px;flex:1">${rows.map(([a, b, c], i) => `<div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><span>${a}</span><span class="data quiet">${b}</span><span class="chip">${c}</span></div>${i === 2 ? '<div class="bar live"><i style="width:62%"></i></div>' : ''}`).join('')}
<div style="margin-top:auto;display:flex;gap:6px">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<i style="flex:1;height:26px;border-radius:4px;background:${n === 3 ? 'var(--accent2)' : 'var(--raised)'}"></i>`).join('')}</div></div></div>`;
}

function linkedMenu(items) { // depth_interaction: a menu linked to its visuals
  return `<div class="lnk" style="display:grid;grid-template-columns:minmax(180px,.8fr) 1.4fr;gap:calc(var(--sp)*3);align-items:center">
<div style="display:grid;gap:8px">${items.map(([k, t, d], i) => `<button class="lnk-item panel btn${i === 0 ? ' on' : ''}" data-k="${k}" style="justify-content:flex-start;flex-direction:column;align-items:flex-start;gap:2px;text-align:left"><span>${esc(t)}</span><span class="quiet" style="font-weight:400">${esc(d)}</span></button>`).join('')}</div>
<div class="lnk-stage" style="height:230px">${items.map(([k, t], i) => `<div class="lnk-vis panel window${i === 0 ? ' on' : ''}" data-k="${k}" style="display:grid;place-items:center;background:color-mix(in srgb,var(--accent) ${18 + i * 14}%,var(--surface))"><h3>${esc(t)}</h3></div>`).join('')}</div></div>`;
}

const RECORDINGS = [['Set up two-factor login', '14:32', '9', 'Exported 3 clips'], ['Invite a teammate', '06:10', '4', 'Ready to export'],
  ['Connect a bank account', '21:47', '12', 'Finding steps (62%)'], ['Change billing plan', '03:58', '3', 'Exported 1 clip'],
  ['Reset a password', '02:41', '2', 'Ready to export'], ['Export a report to CSV', '11:05', '7', 'Needs review: 2 captions']];

// the class that gives buttons and rows their pointer motion
const mui = (s) => ({ playful: 'mui-spring', lift: 'mui-lift', slide: 'mui-slide' }[s.motion_interface] || 'mui-lift');
const rowMui = (s) => ({ fade: 'mui-item', lift: 'mui-lift', slide: 'mui-slide', playful: 'mui-spring' }[s.motion_interface] || '');

// ---------------------------------------------------------------- layouts

const L = {};

L.page = (v, s) => {
  const nav = `<header style="display:flex;justify-content:space-between;align-items:center;padding:calc(var(--sp)*2.5) calc(var(--sp)*6)"><b style="font-family:var(--font-display);font-size:20px">Acme</b><nav style="display:flex;gap:22px;align-items:center" class="mui-group">${['How it works', 'Pricing', 'Docs'].map((x) => `<a class="mui-item muted" style="text-decoration:none">${x}</a>`).join('')}<span class="btn primary">Download the beta</span></nav></header>`;
  const pad = 'padding:calc(var(--sp)*4) calc(var(--sp)*6)';
  if (v === 'docs') return `${nav}<div style="display:grid;grid-template-columns:220px 1fr;gap:calc(var(--sp)*5);${pad}">
<aside class="mui-group" style="display:grid;gap:6px;align-content:start">${['Getting started', 'Import a recording', 'Find steps', 'Trim pauses automatically', 'Edit captions', 'Export formats', 'Command line'].map((x, i) => `<a class="mui-item ${i === 3 ? '' : 'muted'}" style="${i === 3 ? 'font-weight:700;color:var(--accent-text)' : ''}">${x}</a>`).join('')}</aside>
<article style="max-width:680px;display:grid;gap:calc(var(--sp)*2)"><h2>Trim pauses automatically</h2><p class="muted">Acme removes silences and idle moments between steps. Every cut can be undone in the timeline.</p>
<div class="panel" style="padding:4px 0"><table style="width:100%;border-collapse:collapse" class="mui-group">${[['Minimum pause', '0.4 s', 'Shorter pauses are kept'], ['Padding', '0.1 s', 'Time left around each cut'], ['Keep breaths', 'On', 'Speech sounds natural'], ['Idle screen', '2.0 s', 'Cuts screen time with no input']].map(([a, b, c]) => `<tr class="mui-item"><td style="padding:10px 14px;border-bottom:1px solid var(--line)">${a}</td><td class="data" style="padding:10px 14px;border-bottom:1px solid var(--line)">${b}</td><td class="muted" style="padding:10px 14px;border-bottom:1px solid var(--line)">${c}</td></tr>`).join('')}</table></div>
<pre class="panel data" style="padding:14px;margin:0;background:var(--raised)">acme trim --min-pause 0.4 --padding 0.1 recording.mp4</pre>
<p class="panel" style="padding:12px 14px;border-left:4px solid var(--accent2)">If music plays under the voice, raise Minimum pause to 0.8 s.</p></article></div>`;
  if (v === 'pricing') return `${nav}<div style="${pad};display:grid;gap:calc(var(--sp)*4);justify-items:center"><h2 class="display" style="font-size:var(--size-h1)">Simple pricing</h2>
<div style="display:grid;grid-template-columns:repeat(2,340px);gap:calc(var(--sp)*3)">${[['Free', '$0', ['Clips up to 60 seconds', 'A small Acme mark']], ['Pro', '$8 a month', ['No mark', 'Batch export', 'Or $72 a year']]].map(([n, p, f], i) => `<div class="panel ${mui(s)}" style="padding:calc(var(--sp)*3);display:grid;gap:12px;${i ? 'border-color:var(--accent)' : ''}"><h3>${n}</h3><b style="font:var(--weight-display) 36px var(--font-display)">${p}</b><ul class="muted" style="margin:0;padding-left:18px">${f.map((x) => `<li>${x}</li>`).join('')}</ul><span class="btn ${i ? 'primary' : ''}">${i ? 'Go Pro' : 'Download the beta'}</span></div>`).join('')}</div></div>`;
  if (v === 'email') return `<div style="padding:calc(var(--sp)*4);display:grid;justify-content:center"><div class="panel" style="width:600px;overflow:hidden"><div style="padding:22px 28px;border-bottom:1px solid var(--line)"><b style="font-family:var(--font-display);font-size:20px">Acme</b></div>
<div style="padding:28px;display:grid;gap:16px"><h2>Your clips are ready</h2><p class="muted">"Invite a teammate" was cut into 4 clips. Check the captions, then export.</p><div style="height:160px">${visual(s.imagery)}</div><span class="btn primary" style="justify-self:start">Open the project</span><p class="quiet">You get this because you made a project in Acme. Turn these emails off in Settings.</p></div></div></div>`;
  if (v === 'editorial') return `${nav}<article style="max-width:760px;margin:0 auto;padding:calc(var(--sp)*3) 24px;display:grid;gap:calc(var(--sp)*2.5)"><span class="chip" style="justify-self:start">Field notes</span><h1 class="display" style="font-size:calc(var(--size-h1)*1.5)">What a two-minute how-to clip leaves out</h1><p class="muted">Long recordings hide the steps people came for. A note on cutting them down without losing the thread.</p><div style="height:240px">${visual(s.imagery, 'Cut')}</div><p style="font-size:19px;line-height:1.7">Most screen recordings are mostly waiting: the cursor hovering, a page loading, a sentence started twice. Taking those out is easy. Keeping the moment that explains the step is the part that takes care.</p></article>`;
  if (v === 'store') return `${nav}<div style="${pad};display:grid;grid-template-columns:1.1fr 1fr;gap:calc(var(--sp)*5);align-items:center"><div style="height:440px">${visual(s.imagery === 'none' ? 'product' : s.imagery)}</div>
<div style="display:grid;gap:calc(var(--sp)*2)"><span class="chip" style="justify-self:start">Public beta 0.9</span><h2 class="display" style="font-size:calc(var(--size-h1)*1.3)">Acme Pro</h2><b style="font:var(--weight-display) 30px var(--font-display)">$8 a month</b><p class="muted">No mark on your clips, and batch export for whole folders of recordings.</p>
<div style="display:flex;gap:10px">${['Monthly', 'Yearly ($72)'].map((x, i) => `<span class="btn ${mui(s)}" style="${i ? '' : 'border-color:var(--accent)'}">${x}</span>`).join('')}</div><span class="btn primary" style="justify-self:start">Start Pro</span></div></div>`;
  if (v === 'portfolio') return `${nav}<div style="${pad};display:grid;gap:calc(var(--sp)*3)"><h1 class="display" style="font-size:var(--size-h1)">Selected work</h1>${linkedMenu([['a', 'Onboarding clips', 'For a banking app'], ['b', 'Support answers', 'Twelve short how-tos'], ['c', 'Release notes', 'Every version, in video']])}</div>`;
  // landing
  const linked = s.depth_interaction !== 'none' && s.imagery === 'product';
  return `${worldSvg()}<div style="position:relative">${nav}<section style="${pad};display:grid;grid-template-columns:1fr 1.1fr;gap:calc(var(--sp)*6);align-items:center;min-height:560px">
<div style="display:grid;gap:calc(var(--sp)*2.5)"><h1 class="display">Turn long screen recordings into short how-to clips</h1><p class="muted" style="font-size:19px;max-width:520px">Acme finds the steps, trims the pauses and adds captions. You check every cut, then export MP4.</p>
<div style="display:flex;gap:12px"><span class="btn primary ${mui(s)}">Download the beta</span><span class="btn ${mui(s)}">See pricing</span></div><p class="data quiet">Public beta 0.9 · Windows and macOS · Works offline</p></div>
<div style="height:400px">${linked ? linkedMenu([['a', 'Drop a recording', 'Acme finds the steps'], ['b', 'Trim the pauses', 'Silences cut'], ['c', 'Export clips', '9:16, 1:1, 16:9']]) : visual(s.imagery)}</div></section></div>`;
};

L.app = (v, s) => {
  const side = `<aside style="border-right:1px solid var(--line);padding:calc(var(--sp)*2.5);display:grid;gap:6px;align-content:start;background:var(--raised)"><b style="font-family:var(--font-display);font-size:18px;margin-bottom:12px">Acme</b>${['Projects', 'Exports', 'Settings'].map((x, i) => `<span class="btn" style="border:0;background:${(v === 'settings' ? i === 2 : i === 0) ? 'var(--surface)' : 'transparent'};justify-content:flex-start;font-weight:${(v === 'settings' ? i === 2 : i === 0) ? 700 : 500}">${x}</span>`).join('')}
<div style="margin-top:auto;padding-top:300px"><p class="quiet">Local disk used</p><p class="data">41.2 GB of 500 GB</p><div class="bar" style="margin-top:6px"><i style="width:8%"></i></div></div></aside>`;
  const rowCls = rowMui(s);
  let main;
  if (v === 'settings') {
    main = `<div style="display:grid;gap:calc(var(--sp)*2.5);max-width:640px"><h2>Settings</h2>${[['Minimum pause', '0.4 s'], ['Padding', '0.1 s'], ['Idle screen', '2.0 s']].map(([a, b]) => `<label class="panel" style="display:flex;justify-content:space-between;align-items:center;padding:14px 16px"><span>${a}</span><span class="data panel" style="padding:6px 10px;background:var(--ground)">${b}</span></label>`).join('')}
<label class="panel" style="display:flex;justify-content:space-between;align-items:center;padding:14px 16px"><span>Keep breaths</span><span style="width:44px;height:26px;border-radius:999px;background:var(--accent);position:relative"><i style="position:absolute;right:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff"></i></span></label>
<div style="display:flex;gap:10px"><span class="btn primary ${rowCls === 'mui-item' ? '' : rowCls}">Save</span><span class="btn ${rowCls === 'mui-item' ? '' : rowCls}">Cancel</span></div></div>`;
  } else if (v === 'onboarding') {
    main = `<div style="display:grid;place-items:center;height:100%"><div class="panel" style="width:520px;padding:calc(var(--sp)*4);display:grid;gap:18px"><span class="quiet">Step 2 of 3</span><div class="bar live"><i style="width:66%"></i></div><h2>Drop your first recording</h2><p class="muted">Acme finds the steps, trims the pauses and adds captions. Nothing is uploaded.</p>
<div class="panel pic" style="border-style:dashed;padding:34px;text-align:center;background:var(--ground)">Drop a recording here<br><span class="quiet">MP4, MOV or MKV</span></div><div style="display:flex;justify-content:space-between"><span class="btn ${rowCls === 'mui-item' ? '' : rowCls}">Back</span><span class="btn primary ${rowCls === 'mui-item' ? '' : rowCls}">Continue</span></div></div></div>`;
  } else {
    main = `<div class="lnk" style="display:grid;grid-template-columns:1fr 300px;gap:calc(var(--sp)*3);align-items:start"><div style="display:grid;gap:calc(var(--sp)*2)"><div style="display:flex;justify-content:space-between;align-items:center"><h2>Projects</h2><span class="btn primary">New project</span></div>
<div class="panel" style="overflow:hidden"><table style="width:100%;border-collapse:collapse"><thead><tr>${['Name', 'Length', 'Steps', 'Status'].map((x) => `<th class="quiet" style="text-align:left;font-weight:500;padding:calc(var(--sp)*1.2) 14px;border-bottom:1px solid var(--line)">${x}</th>`).join('')}</tr></thead>
<tbody class="${rowCls === 'mui-item' ? 'mui-group' : ''}">${RECORDINGS.map(([a, b, c, d], i) => `<tr class="${rowCls}${i < 3 ? ` lnk-item${i ? '' : ' on'}" data-k="r${i}` : ''}" style="background:var(--surface)"><td style="padding:calc(var(--sp)*1.4) 14px;border-bottom:1px solid var(--line)">${a}</td><td class="data" style="padding:0 14px;border-bottom:1px solid var(--line)">${b}</td><td class="data" style="padding:0 14px;border-bottom:1px solid var(--line)">${c}</td><td style="padding:0 14px;border-bottom:1px solid var(--line)"><span class="chip">${d}</span></td></tr>`).join('')}</tbody></table></div></div>
<div style="display:grid;gap:10px"><h3>Preview</h3><p class="quiet">Point at a project</p><div class="lnk-stage" style="height:220px">${RECORDINGS.slice(0, 3).map(([a, b], i) => `<div class="lnk-vis panel window${i ? '' : ' on'}" data-k="r${i}" style="display:grid;align-content:end;padding:14px;background:linear-gradient(160deg,color-mix(in srgb,var(--accent) ${20 + i * 18}%,var(--surface)),var(--surface))"><b>${a}</b><span class="data quiet">${b}</span></div>`).join('')}</div></div></div>`;
  }
  return `<div style="display:grid;grid-template-columns:230px 1fr;height:100%"> ${side}<main style="padding:calc(var(--sp)*4)">${main}</main></div>`;
};

L.mobile = (v, s) => {
  const rowCls = rowMui(s);
  if (v === 'widget') return `<div style="padding:28px;display:grid;grid-template-columns:1fr 1fr;gap:18px;height:100%;align-content:start;background:${s.mode === 'dark' ? 'var(--ground)' : 'color-mix(in srgb,var(--accent2) 30%,var(--ground))'}">
<div class="panel" style="grid-column:span 2;padding:18px;border-radius:calc(var(--r-lg) + 8px);display:grid;gap:10px"><span class="quiet">Acme · exporting</span><h3 style="font-size:22px">Invite a teammate</h3><div class="bar live"><i style="width:40%"></i></div><span class="data quiet">40% · vertical</span></div>
<div class="panel" style="padding:16px;border-radius:calc(var(--r-lg) + 8px);aspect-ratio:1;display:grid;align-content:space-between"><span class="quiet">Ready</span><b style="font:var(--weight-display) 44px var(--font-display)">2</b><span class="quiet">projects</span></div>
<div class="panel" style="padding:16px;border-radius:calc(var(--r-lg) + 8px);aspect-ratio:1;display:grid;align-content:space-between;background:var(--accent);color:var(--on-accent)"><span>Drop a</span><b style="font:var(--weight-display) 26px var(--font-display)">recording</b><span>to start</span></div></div>`;
  return `<div style="padding:22px 18px;display:grid;gap:14px;align-content:start;height:100%"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:28px">Projects</h2><span class="btn primary" style="padding:10px 14px">New</span></div>
<div class="panel" style="padding:10px 12px" ><span class="quiet">Search recordings</span></div><div style="display:grid;gap:10px" class="${rowCls === 'mui-item' ? 'mui-group' : ''}">${RECORDINGS.slice(0, 5).map(([a, b, , d]) => `<div class="panel ${rowCls}" style="padding:14px;display:grid;gap:4px"><b>${a}</b><span class="quiet"><span class="data">${b}</span> · ${d}</span></div>`).join('')}</div>
<nav class="panel" style="position:absolute;left:14px;right:14px;bottom:14px;display:flex;justify-content:space-around;padding:12px">${['Projects', 'Exports', 'Settings'].map((x, i) => `<span style="font-weight:${i ? 400 : 700};color:${i ? 'var(--ink2)' : 'var(--accent)'}">${x}</span>`).join('')}</nav></div>`;
};

L.chart = (v, s) => {
  const bars = [32, 48, 41, 66, 58, 74, 69, 88];
  const chart = (h = 220) => `<svg viewBox="0 0 400 ${h}" style="width:100%;height:${h}px" aria-label="Clips exported per week (sample data)">${bars.map((b, i) => `<rect class="pic" x="${12 + i * 48}" y="${h - 20 - b * (h - 40) / 100}" width="30" height="${b * (h - 40) / 100}" rx="calc(var(--r-sm) / 2)" fill="${i === bars.length - 1 ? 'var(--accent)' : 'color-mix(in srgb,var(--accent) 35%,var(--raised))'}"/>`).join('')}<line x1="0" x2="400" y1="${h - 20}" y2="${h - 20}" stroke="var(--line)"/></svg>`;
  if (v === 'map') return `<div style="padding:calc(var(--sp)*4);display:grid;gap:16px;height:100%"><h2>Where clips were watched (sample)</h2><svg viewBox="0 0 800 420" class="panel" style="width:100%;height:560px;background:var(--surface)" aria-label="A stylised map with sample points">
<path d="M80 120 Q160 60 260 100 T420 90 Q500 140 470 220 T360 330 Q240 360 170 300 T80 120Z" fill="var(--raised)" stroke="var(--line)"/><path d="M520 140 Q600 90 690 130 T740 250 Q690 330 600 300 T520 140Z" fill="var(--raised)" stroke="var(--line)"/>
${[[200, 160, 22], [330, 210, 14], [260, 280, 10], [610, 190, 18], [680, 250, 9]].map(([x, y, r]) => `<circle class="pic" cx="${x}" cy="${y}" r="${r}" fill="var(--accent)" opacity=".8"/>`).join('')}</svg></div>`;
  if (v === 'story') return `<div style="padding:calc(var(--sp)*5) calc(var(--sp)*8);display:grid;grid-template-columns:1fr 1.2fr;gap:calc(var(--sp)*6);align-items:center;height:100%"><div style="display:grid;gap:18px"><span class="chip" style="justify-self:start">Sample data</span><h1 class="display" style="font-size:calc(var(--size-h1)*1.4)">Short clips get finished</h1><p class="muted" style="font-size:18px">In this made-up example, weekly exports almost triple as recordings are cut into steps. Scroll on and each bar explains itself.</p></div><div class="panel" style="padding:20px">${chart(300)}</div></div>`;
  if (v === 'chart') return `<div style="padding:calc(var(--sp)*5);display:grid;place-items:center;height:100%"><div class="panel" style="padding:24px;width:820px;display:grid;gap:12px"><h3>Clips exported per week</h3><p class="quiet">Sample data</p>${chart(320)}<div style="display:flex;gap:16px" class="quiet"><span>■ This week</span><span style="opacity:.6">■ Earlier weeks</span></div></div></div>`;
  return `<div style="padding:calc(var(--sp)*4);display:grid;gap:calc(var(--sp)*2.5)"><div style="display:flex;justify-content:space-between"><h2>Overview</h2><span class="chip">Sample data</span></div>
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:calc(var(--sp)*2)" class="${s.motion_interface === 'fade' ? 'mui-group' : ''}">${[['Projects', '8'], ['Ready to export', '2'], ['Clips exported', '6'], ['Disk used', '41.2 GB']].map(([a, b]) => `<div class="panel ${s.motion_interface === 'fade' ? 'mui-item' : s.motion_interface === 'lift' ? 'mui-lift' : ''}" style="padding:18px"><p class="quiet">${a}</p><b style="font:var(--weight-display) 34px var(--font-display)">${b}</b></div>`).join('')}</div>
<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:calc(var(--sp)*2)"><div class="panel" style="padding:18px"><h3>Exports per week</h3>${chart()}</div><div class="panel" style="padding:18px;display:grid;gap:10px;align-content:start"><h3>Queue</h3>${['Invite a teammate', 'Reset a password'].map((x, i) => `<div><p>${x}</p><div class="bar ${i ? '' : 'live'}"><i style="width:${i ? 4 : 40}%"></i></div></div>`).join('')}</div></div></div>`;
};

L.slide = (v, s) => {
  if (v === 'report' || v === 'print') return `<div style="display:grid;place-items:center;height:100%;padding:24px"><div class="panel" style="width:520px;height:680px;padding:44px;display:grid;gap:16px;align-content:start;border-radius:${v === 'print' ? '2px' : 'var(--r-sm)'}">
<span class="quiet">Acme · ${v === 'print' ? 'Printed guide' : 'One-page summary'}</span><h1 class="display" style="font-size:calc(var(--size-h1)*1.2)">Cutting how-to videos down to the steps</h1><div style="height:160px">${visual(s.imagery, 'Steps')}</div>
<p class="muted">Acme is a desktop app for Windows and macOS that turns long screen recordings into short, captioned clips. It works offline; nothing is uploaded.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${[['Free', 'Clips up to 60 s'], ['Pro', '$8 a month']].map(([a, b]) => `<div class="panel" style="padding:12px;background:var(--raised)"><b>${a}</b><p class="quiet">${b}</p></div>`).join('')}</div></div></div>`;
  return `<div style="height:100%;display:grid;grid-template-columns:1.1fr 1fr;gap:calc(var(--sp)*5);align-items:center;padding:calc(var(--sp)*8)"><div style="display:grid;gap:20px"><span class="quiet">03 / 12</span><h1 class="display">Every recording hides a few short clips</h1><p class="muted" style="font-size:22px">Acme finds the steps and cuts the waiting.</p></div><div style="height:400px">${visual(s.imagery, '3x')}</div></div>`;
};

L.brand = (v, s) => {
  const c = ['ground', 'surface', 'raised', 'ink', 'ink2', 'accent', 'accent2'];
  if (v === 'system') return `<div style="padding:calc(var(--sp)*5);display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--sp)*5);height:100%"><div style="display:grid;gap:14px;align-content:start"><h2>Colour</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">${c.map((k) => `<div><div class="panel" style="height:84px;background:var(--${k})"></div><p class="data quiet" style="margin-top:6px">${k}</p></div>`).join('')}</div></div>
<div style="display:grid;gap:12px;align-content:start"><h2>Type</h2><p class="display">Aa Display</p><h2>Heading level one</h2><p style="font-size:18px">Body text for reading, with a <span style="color:var(--accent-text)">link</span>.</p><p class="data">Data 14:32 · 41.2 GB</p></div></div>`;
  if (v === 'icons') {
    const w = { 1: 1.4, 2: 1.8, 3: 2.2, 4: 2.8, 5: 3.4 }[s.expression] || 2;
    const cap = s.shape === 'sharp' ? 'square' : 'round';
    const icons = ['M4 7h16M4 12h10M4 17h7', 'M12 4v16M4 12h16', 'M5 12l5 5 9-10', 'M6 6h12v12H6z', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M4 18l6-6 4 4 6-8', 'M7 4v16l11-8z', 'M4 6h16v10H8l-4 4z'];
    return `<div style="padding:calc(var(--sp)*5);display:grid;gap:20px;height:100%;align-content:center;justify-items:center"><h2>Icons</h2><div style="display:grid;grid-template-columns:repeat(4,120px);gap:20px">${icons.map((d) => `<div class="panel ${mui(s)}" style="height:120px;display:grid;place-items:center"><svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="var(--ink)" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="${cap === 'round' ? 'round' : 'miter'}"><path d="${d}"/></svg></div>`).join('')}</div></div>`;
  }
  if (v === 'illustration') return `<div style="padding:calc(var(--sp)*4);height:100%;display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:center"><div class="panel" style="height:560px;overflow:hidden">${visual('illustration')}</div><div style="display:grid;gap:16px"><h2>Illustration style</h2><p class="muted">Shapes from the palette, outlines in ink, corners that follow the shape dial.</p><div style="height:200px" class="panel">${visual('illustration')}</div></div></div>`;
  const mark = s.shape === 'sharp' ? '<rect x="8" y="8" width="48" height="48" fill="var(--accent)"/>' : s.shape === 'round' ? '<circle cx="32" cy="32" r="26" fill="var(--accent)"/>' : '<rect x="8" y="8" width="48" height="48" rx="12" fill="var(--accent)"/>';
  return `<div style="padding:calc(var(--sp)*5);display:grid;gap:calc(var(--sp)*3);height:100%;align-content:center"><div style="display:flex;align-items:center;gap:20px"><svg viewBox="0 0 64 64" width="110" height="110">${mark}<path d="M22 20v24M22 32l14-12M26 30l12 14" stroke="#fff" stroke-width="6" stroke-linecap="${s.shape === 'sharp' ? 'square' : 'round'}" fill="none"/></svg><span class="display" style="font-size:110px">Acme</span></div>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px">${['var(--surface)', 'var(--ink)', 'var(--accent)'].map((bg, i) => `<div class="panel" style="height:200px;background:${bg};display:grid;place-items:center"><span style="font:var(--weight-display) 44px var(--font-display);color:${i ? 'var(--surface)' : 'var(--ink)'}">Acme</span></div>`).join('')}</div></div>`;
};

L.social = (v, s) => {
  const loud = +s.expression >= 4;
  if (v === 'ad') return `<div style="height:100%;display:grid;grid-template-columns:1.2fr 1fr;align-items:center;gap:30px;padding:40px 50px"><div style="display:grid;gap:16px"><h1 class="display" style="font-size:calc(var(--size-h1)*1.4)">Cut the waiting out of your how-tos</h1><span class="btn primary" style="justify-self:start">Download the beta</span></div><div style="height:440px">${visual(s.imagery, 'Acme')}</div></div>`;
  if (v === 'thumbnail') return `<div style="height:100%;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:50px;gap:30px"><h1 class="display" style="font-size:${loud ? 120 : 84}px;line-height:.92">20 min → <span style="color:var(--accent-text)">4 clips</span></h1><div style="height:520px">${visual(s.imagery, '4')}</div></div>`;
  if (v === 'poster') return `<div style="height:100%;padding:70px;display:grid;align-content:space-between"><span class="quiet" style="font-size:22px">Acme · public beta</span><div style="height:620px">${visual(s.imagery, 'K')}</div><h1 class="display" style="font-size:${loud ? 150 : 100}px;line-height:.9">Shorter how-tos.</h1></div>`;
  return `<div style="height:100%;padding:80px;display:grid;gap:40px;align-content:center"><span class="chip" style="justify-self:start;font-size:24px;padding:8px 18px">1 / 5</span><h1 class="display" style="font-size:${loud ? 140 : 96}px;line-height:.95">Your 20-minute recording has 4 clips hiding in it</h1><div style="height:560px">${visual(s.imagery, '4')}</div></div>`;
};

L.motion = (v, s) => {
  const words = { reel: ['Long', 'recording?', 'Four', 'clips.'], captions: ['you', 'drop', 'the', 'recording'], graphics: ['Find', 'Trim', 'Caption', 'Export'], explainer: ['Step 1', 'Step 2', 'Step 3', 'Done'], transition: ['Before', 'After', 'Before', 'After'] }[v];
  const n = words.length;
  return `<style>
.mstage{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden}
.w{position:absolute;opacity:0;font:var(--weight-display) ${v === 'captions' ? 46 : 92}px/1 var(--font-display);letter-spacing:var(--tracking-display);text-align:center;padding:0 40px;animation:wshow calc(${n} * 1.2s * var(--pace,1)) infinite}
${words.map((_, i) => `.w:nth-child(${i + 1}){animation-delay:calc(${i} * 1.2s * var(--pace,1))}`).join('')}
@keyframes wshow{0%{opacity:0;transform:translateY(30px)}4%{opacity:1;transform:none}${Math.floor(100 / n) - 2}%{opacity:1}${Math.floor(100 / n)}%,100%{opacity:0}}
body[data-pace=punchy] .w{animation-timing-function:steps(1,end)}
.cap{position:absolute;left:40px;right:40px;bottom:120px;text-align:center}
.wipe{position:absolute;inset:0;background:var(--accent);transform:translateX(-100%);animation:wipe calc(2.4s * var(--pace,1)) var(--tdk-ease-out) infinite}
@keyframes wipe{0%{transform:translateX(-100%)}45%,55%{transform:none}100%{transform:translateX(100%)}}
</style>
<div class="mstage" style="background:${v === 'transition' ? 'var(--raised)' : 'var(--ground)'}">${v === 'transition' ? '<div class="wipe"></div>' : ''}
${v === 'captions' ? `<div style="position:absolute;inset:0;background:linear-gradient(160deg,#5f7389,#a48c6d 60%,#3a2f22)"></div><div class="cap">${words.map((w) => `<span class="w" style="position:relative;display:inline-block;background:var(--surface);color:var(--ink);padding:6px 14px;border-radius:var(--r-sm);margin:0 4px">${w}</span>`).join('')}</div>` : words.map((w, i) => `<span class="w" style="color:${i % 2 ? 'var(--accent)' : 'var(--ink)'}">${w}</span>`).join('')}
${v === 'explainer' ? `<div style="position:absolute;bottom:90px;left:60px;right:60px" class="bar live"><i></i></div>` : ''}
<span class="quiet" style="position:absolute;top:22px;left:24px">${esc({ reel: 'Short video', captions: 'Captions', graphics: 'Motion graphics', explainer: 'Explainer', transition: 'Transition' }[v])} · loops</span></div>`;
};

L.scene3d = (v, s) => {
  const spin = `@keyframes spin{to{transform:rotateX(-20deg) rotateY(360deg)}}`;
  const obj = v === 'product'
    ? `<div style="width:260px;height:160px;transform-style:preserve-3d;transform:rotateX(-20deg) rotateY(30deg);animation:spin calc(14s * var(--pace,1)) linear infinite;position:relative">${[['translateZ(60px)', 260, 160], ['rotateY(180deg) translateZ(60px)', 260, 160], ['rotateY(90deg) translateZ(130px)', 120, 160], ['rotateY(-90deg) translateZ(130px)', 120, 160], ['rotateX(90deg) translateZ(80px)', 260, 120], ['rotateX(-90deg) translateZ(80px)', 260, 120]].map(([t, w, h], i) => `<div style="position:absolute;left:50%;top:50%;width:${w}px;height:${h}px;margin:-${h / 2}px 0 0 -${w / 2}px;transform:${t};border-radius:var(--r-md);background:color-mix(in srgb,var(--accent) ${[100, 80, 70, 70, 88, 60][i]}%,#000);border:1px solid #fff2"></div>`).join('')}</div>`
    : `<div style="transform-style:preserve-3d;transform:rotateX(14deg) rotateY(-18deg);position:relative;width:520px;height:300px">${[0, 1, 2, 3].map((i) => `<div class="pic panel" style="position:absolute;width:200px;height:130px;left:${i * 100}px;top:${(i % 2) * 90}px;transform:translateZ(${i * 50}px);background:color-mix(in srgb,var(--accent) ${20 + i * 15}%,var(--surface));display:grid;place-items:center"><span class="quiet">Clip ${i + 1}</span></div>`).join('')}</div>`;
  return `<style>${spin}</style>${worldSvg()}<div style="position:absolute;inset:0;display:grid;${v === 'hero' ? 'grid-template-columns:1fr 1fr;' : ''}place-items:center;perspective:1000px;padding:60px">
${v === 'hero' ? `<div style="display:grid;gap:18px;justify-self:start"><h1 class="display">Every step, in its own clip</h1><span class="btn primary" style="justify-self:start">Download the beta</span></div>` : ''}${obj}</div>`;
};

L.game = (v, s) => {
  const btn = s.motion_interface === 'instant' || s.motion_interface === 'fade' ? '' : mui(s);
  return `<div style="position:absolute;inset:0;background:radial-gradient(70% 60% at 50% 40%,color-mix(in srgb,var(--accent2) 40%,var(--ground)),var(--ground))"></div>
<div style="position:absolute;inset:0;padding:28px;display:grid;grid-template-rows:auto 1fr auto">
<div style="display:flex;justify-content:space-between;align-items:center"><div class="panel" style="padding:10px 14px;display:grid;gap:6px;width:280px"><span class="quiet">Energy</span><div class="bar live"><i style="width:72%"></i></div></div><div class="panel" style="padding:10px 18px"><b class="data" style="font-size:22px">LEVEL 3</b></div></div>
<div style="display:grid;place-items:center"><h1 class="display pic" style="font-size:calc(var(--size-display)*1.1)">Ready?</h1></div>
<div style="display:flex;gap:14px;justify-content:center">${['Play', 'Upgrades', 'Settings'].map((x, i) => `<span class="btn ${i ? '' : 'primary'} ${btn}" style="font-size:20px;padding:16px 28px">${x}</span>`).join('')}</div></div>`;
};

// ---------------------------------------------------------------- the document

/** One sample page for a design type. `look` (optional) is a taste's own hand-set look; otherwise it comes from the dials. */
export function specimen(typeId, dials, lookOverride) {
  const t = designTypes().types.find((x) => x.id === typeId);
  if (!t) throw new Error(`Unknown design type ${typeId}`);
  const s = settings(dials);
  const look = lookOverride || lookFor(s);
  const [w, h] = frameFor(typeId);
  const pace = { calm: 1.5, steady: 1, punchy: 0.55 }[s.pace] || 1;
  const body = L[t.layout](t.variant, s);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=${w}">
<title>${esc(t.name)} specimen</title><style>${baseCss(s, look)} body{width:${w}px;height:${h}px;--pace:${pace}}</style></head>
<body data-mode="${s.mode}" data-depth="${s.depth_layers}" data-dint="${s.depth_interaction}" data-mpic="${s.motion_pictures}" data-mui="${s.motion_interface}" data-tex="${s.texture}" data-bg="${s.backdrop}"${s.backdrop === 'pattern' && ['grid', 'lines'].includes(s.variants.backdrop) ? ` data-bgv="${s.variants.backdrop}"` : ''} data-img="${s.imagery}" data-pace="${s.pace}"${s.depth_layers === 'world' && ['iso', 'scene'].includes(s.variants.depth_layers) ? ` data-dv="${s.variants.depth_layers}"` : ''}${s.imagery === 'illustration' && ['line', 'hand'].includes(s.variants.imagery) ? ` data-iv="${s.variants.imagery}"` : ''}${s.colors.length ? ` data-amount="${esc(s.color_amount || 'touch')}"` : ''}>
${s.colors.length && s.color_amount === 'blocks' ? '<div class="cblock" aria-hidden="true"></div>' : ''}${body}
<script>
// linked menus: point at an item or its visual and the pair comes forward together; while idle with ambient pictures, step through
document.querySelectorAll('.lnk').forEach(function(root){
  var set=function(k){root.classList.add('has-on');root.querySelectorAll('[data-k]').forEach(function(e){e.classList.toggle('on',e.dataset.k===k)})};
  root.addEventListener('pointerover',function(e){var el=e.target.closest('[data-k]');if(el)set(el.dataset.k)});
  if(document.body.dataset.mpic==='ambient'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){var keys=[].map.call(root.querySelectorAll('.lnk-item'),function(e){return e.dataset.k}),i=0,held=false;
    root.addEventListener('pointerenter',function(){held=true});root.addEventListener('pointerleave',function(){held=false});
    setInterval(function(){if(held)return;i=(i+1)%keys.length;set(keys[i])},${Math.round(3000 * pace)});}
});
</script></body></html>`;
}
