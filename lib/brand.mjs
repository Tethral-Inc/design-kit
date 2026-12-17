// The kit's own look: the page backgrounds people pick from, the Tethral marks over them, and the
// "by Tethral, Inc." badge in the bottom right. All of it sits outside the sample pages, so it never sways a pick.
// See TRADEMARKS.md.

/** The backgrounds people can pick for the kit's pages. The first is the default. */
export const KIT_THEMES = [
  { id: 'white', name: 'White' },
  { id: 'grey', name: 'Grey' },
  { id: 'sand', name: 'Sand' },
  { id: 'black', name: 'Black' },
  { id: 'glow', name: 'Glow' },
];

// Each theme sets the same variables, so every kit page follows it. --mark is the colour of the Tethral marks,
// one even strength, picked to sit quietly on that background.
const LIGHT_INK = '--ink:#13161b;--ink2:#4a5260;--ink3:#5c6370;--line:#13161b14;--accent:#0062cc;--soft:#0062cc1f;--tape:#cfe3fb;--done:#7fb0ea;--ask:#eef5fe;'
  + '--frame:#0b1220;--frame-ink:#9aa3b0;--win:#0b1220;--on-win:#ffffff;--rest:0 1px 2px rgba(19,22,27,.06),0 2px 8px rgba(19,22,27,.07);--lifted:0 12px 28px rgba(19,22,27,.18);';
const THEME_CSS = `
html[data-kit=white]{${LIGHT_INK}--ground:#ffffff;--surface:#f8f9fb;--raised:#eceef2;--mark:rgba(19,22,27,.05)}
html[data-kit=grey]{${LIGHT_INK}--ground:#f4f5f7;--surface:#ffffff;--raised:#eaedf1;--mark:rgba(19,22,27,.075)}
html[data-kit=sand]{${LIGHT_INK}--ground:#f7f4ee;--surface:#fdfbf7;--raised:#efe9df;--ink:#1f1b16;--ink2:#5e554a;--ink3:#6f665b;--line:#1f1b1614;--ask:#f5efe2;--mark:rgba(120,90,50,.1)}
html[data-kit=glow]{${LIGHT_INK}--ground:#f5f7fb;--surface:#ffffff;--raised:#eaeef5;--mark:rgba(0,70,150,.07)}
html[data-kit=glow] body{background:radial-gradient(60% 50% at 8% 0,#d6e6fb 0,transparent 70%),radial-gradient(50% 50% at 100% 100%,#d8efec 0,transparent 70%),var(--ground);background-attachment:fixed}
html[data-kit=black]{--ground:#0b0d11;--surface:#151920;--raised:#222833;--ink:#eef1f5;--ink2:#bcc4cf;--ink3:#9aa3af;--line:#ffffff1a;--accent:#5aa2ff;--soft:#5aa2ff26;
--on-accent:#0b0d11;--tape:#1d3a5f;--done:#3f78bf;--ask:#14233a;--frame:#232a35;--frame-ink:#a7b0bc;--win:#eef1f5;--on-win:#0b0d11;
--rest:0 1px 2px rgba(0,0,0,.4),0 2px 8px rgba(0,0,0,.35);--lifted:0 12px 28px rgba(0,0,0,.55);--mark:rgba(255,255,255,.055);color-scheme:dark}`;

/** Goes in each kit page's head: the themes, the saved choice (default White) and the marks. */
export const kitHead = (base) => `<script>try{document.documentElement.dataset.kit=localStorage.getItem('tdk:kit')||'white'}catch(e){document.documentElement.dataset.kit='white'}</script>
<style>${THEME_CSS}
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:var(--mark);
-webkit-mask:url(${base}/backdrop.png) 0 0/128px 128px repeat;mask:url(${base}/backdrop.png) 0 0/128px 128px repeat}
@media print{body::before{display:none}}</style>`;

/** Swatches that switch the kit's background, saved for every kit page. */
export const kitPicker = () => `<div class="kitpick" role="radiogroup" aria-label="Background for these pages"><span>Background for these pages</span>${KIT_THEMES.map((t) => `<button type="button" role="radio" data-kit="${t.id}" title="${t.name}" aria-label="${t.name}"><i></i>${t.name}</button>`).join('')}</div>
<style>.kitpick{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px;color:var(--ink3)}.kitpick span{margin-right:4px}
.kitpick button{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:13px;font-weight:500;color:var(--ink2);background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:4px 10px 4px 5px;cursor:pointer;box-shadow:none}
.kitpick button:hover{transform:none;box-shadow:var(--rest)}.kitpick button[aria-checked=true]{border-color:var(--accent);color:var(--ink);box-shadow:0 0 0 1px var(--accent)}
.kitpick i{width:16px;height:16px;border-radius:50%;border:1px solid rgba(128,128,128,.35)}
.kitpick [data-kit=white] i{background:#fff}.kitpick [data-kit=grey] i{background:#e4e7ec}.kitpick [data-kit=sand] i{background:#efe6d4}.kitpick [data-kit=black] i{background:#0b0d11}
.kitpick [data-kit=glow] i{background:radial-gradient(circle at 30% 30%,#bcd6f7,#d8efec 70%)}</style>
<script>(function(){const set=k=>{document.documentElement.dataset.kit=k;try{localStorage.setItem('tdk:kit',k)}catch(e){}
document.querySelectorAll('.kitpick button').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.kit===k)))};
document.querySelectorAll('.kitpick button').forEach(b=>b.addEventListener('click',()=>set(b.dataset.kit)));set(document.documentElement.dataset.kit||'white')})()</script>`;

/** The badge's HTML and CSS. `base` is the URL of the kit's brand/ folder from the page. */
export const badge = (base) => `<style>.tdk-by{position:fixed;right:14px;bottom:14px;z-index:1000;display:inline-flex;align-items:center;gap:8px;padding:6px 12px 6px 7px;border-radius:999px;
background:color-mix(in srgb,var(--surface,#fff) 92%,transparent);border:1px solid var(--line,rgba(19,22,27,.1));box-shadow:var(--rest);color:var(--ink2,#4a5260);
font:600 12px/1 Inter,system-ui,"Segoe UI",sans-serif;text-decoration:none;backdrop-filter:blur(8px);transition:box-shadow .25s,transform .25s}
.tdk-by:hover{transform:translateY(-1px);box-shadow:var(--lifted)}.tdk-by:focus-visible{outline:2px solid var(--accent,#0062cc);outline-offset:3px}.tdk-by img{width:20px;height:20px;display:block}
@media (prefers-reduced-motion:reduce){.tdk-by{transition:none}.tdk-by:hover{transform:none}}@media print{.tdk-by{position:static;margin:16px}}</style>
<a class="tdk-by" href="https://tethral.ai" target="_blank" rel="noopener" title="Taste Design Kit by Tethral, Inc."><img src="${base}/tethral-mark.png" alt="" width="20" height="20">by Tethral, Inc.</a>`;
