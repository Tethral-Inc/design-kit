import fs from 'node:fs';
// Dial positions -> a concrete look (colours, type, radius, shadows, motion, spacing).
// Used twice: to render this-or-that specimens, and to fill a new taste's "look" when its pack is written.
// Fonts come from the kit's own fonts/ folder, so specimens and packs work offline and look the same everywhere.

const PALETTES = {
  neutral: {
    light: { ground: '#f6f6f5', surface: '#ffffff', raised: '#ededeb', ink: '#18181b', ink2: '#52525b', ink3: '#6b6b73', line: '#18181b17', accent: '#2563eb', accent2: '#0f172a' },
    dark: { ground: '#111113', surface: '#1a1a1d', raised: '#232327', ink: '#f4f4f5', ink2: '#b4b4bb', ink3: '#8e8e96', line: '#ffffff1a', accent: '#60a5fa', accent2: '#e4e4e7' },
  },
  warm: {
    light: { ground: '#f7f4ee', surface: '#fdfbf7', raised: '#efe9df', ink: '#1f1b16', ink2: '#5e554a', ink3: '#6f665b', line: '#1f1b1614', accent: '#b45309', accent2: '#e9c46a' },
    dark: { ground: '#161513', surface: '#1f1c19', raised: '#2a2621', ink: '#efe9de', ink2: '#bdb4a7', ink3: '#9a9184', line: '#ffffff17', accent: '#e9a54a', accent2: '#e9c46a' },
  },
  cool: {
    light: { ground: '#f3f6fa', surface: '#ffffff', raised: '#e6edf5', ink: '#0f1b2d', ink2: '#45556b', ink3: '#5b6b80', line: '#0f1b2d17', accent: '#2563eb', accent2: '#0ea5e9' },
    dark: { ground: '#0b1220', surface: '#121b2c', raised: '#1a2540', ink: '#e8eef8', ink2: '#a9b6c9', ink3: '#8796ab', line: '#ffffff1a', accent: '#60a5fa', accent2: '#38bdf8' },
  },
  vivid: {
    light: { ground: '#fff8ec', surface: '#ffffff', raised: '#ffe9c7', ink: '#1a1033', ink2: '#4a3d66', ink3: '#5e517a', line: '#1a103322', accent: '#e5397a', accent2: '#3b5bff' },
    dark: { ground: '#140b2e', surface: '#1f1442', raised: '#2b1d5c', ink: '#fff5e6', ink2: '#d8c9f0', ink3: '#b7a6d6', line: '#ffffff22', accent: '#ff4f93', accent2: '#ffd23f' },
  },
  pastel: {
    light: { ground: '#fbf7fb', surface: '#ffffff', raised: '#f1e8f4', ink: '#2b2433', ink2: '#5d5468', ink3: '#6e6579', line: '#2b243314', accent: '#8b5cf6', accent2: '#f9a8d4' },
    dark: { ground: '#1d1a24', surface: '#26222f', raised: '#302b3b', ink: '#f5eef9', ink2: '#cbbfd6', ink3: '#a89cb5', line: '#ffffff17', accent: '#c4b5fd', accent2: '#f9a8d4' },
  },
  earth: {
    light: { ground: '#f4f1e8', surface: '#fbf9f3', raised: '#e8e3d3', ink: '#22261c', ink2: '#525a45', ink3: '#636b55', line: '#22261c17', accent: '#a0522d', accent2: '#5f7a3a' },
    dark: { ground: '#171a13', surface: '#20241a', raised: '#2b3022', ink: '#eceadf', ink2: '#bcbca8', ink3: '#9a9b86', line: '#ffffff17', accent: '#d9895b', accent2: '#9cbd6b' },
  },
};

// Fonts ship with the kit (catalog/fonts.json, fonts/*.woff2), so a sample looks the same on every computer and works offline.
export const FONT_LIST = JSON.parse(fs.readFileSync(new URL('../catalog/fonts.json', import.meta.url), 'utf8')).fonts;
const fontById = (id) => FONT_LIST.find((f) => f.id === id);
const TRACK = { grotesk: '-0.02em', geometric: '-0.02em', humanist: '-0.01em', serif: '-0.01em', contrast: '-0.01em', slab: '-0.01em', mono: '-0.02em', display: '0' };
const stack = (f) => `"${f.name}", ${f.fallback}`;
const MONO_FONT = 'jetbrains-mono';
/** The font for a type kind: the chosen variant if it belongs to that kind, otherwise the kind's first font. */
export function fontFor(kind, variant) {
  const all = FONT_LIST.filter((f) => f.kind === kind);
  const list = all.length ? all : FONT_LIST.filter((f) => f.kind === 'grotesk');
  return list.find((f) => f.id === variant) || list[0];
}
const fontEntry = (f) => ({ family: stack(f), name: f.name, id: f.id, file: f.file, bold_file: f.bold_file, weights: f.weights, source: 'bundled', license: f.license });
const ACCENTS = { // per palette, light and dark: the first is the palette's own accent
  neutral: { blue: ['#2563eb', '#60a5fa'], graphite: ['#3f3f46', '#d4d4d8'], green: ['#047857', '#34d399'] },
  warm: { amber: ['#b45309', '#e9a54a'], terracotta: ['#c2410c', '#fb923c'], rose: ['#be123c', '#fb7185'] },
  cool: { blue: ['#2563eb', '#60a5fa'], teal: ['#0f766e', '#2dd4bf'], indigo: ['#4338ca', '#a5b4fc'] },
  vivid: { pink: ['#e5397a', '#ff4f93'], electric: ['#3b5bff', '#7c93ff'], lime: ['#4d7c0f', '#bef264'] },
  pastel: { lavender: ['#8b5cf6', '#c4b5fd'], peach: ['#fb923c', '#fdba74'], mint: ['#10b981', '#6ee7b7'] },
  earth: { clay: ['#a0522d', '#d9895b'], moss: ['#5f7a3a', '#9cbd6b'], ochre: ['#a16207', '#eab308'] },
};
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const onColour = (bg) => (contrast('#ffffff', bg) >= contrast('#111111', bg) ? '#ffffff' : '#111111');
const hex2 = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
/** t of colour a mixed into b (both #rrggbb). */
export const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => hex2(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t))).join('');
/** The colour itself if it reads as text on bg, otherwise the nearest shade toward ink that does (4.5:1). */
export function readable(color, bg, ink) {
  for (let t = 0; t <= 1.0001; t += 0.05) { const c = mix(ink, color, t); if (contrast(c, bg) >= 4.5) return c; }
  return ink;
}
export const HEX = /^#[0-9a-f]{6}$/i;
/** Someone's own colours: up to three #rrggbb values, lower-cased. */
export const ownColors = (list) => (Array.isArray(list) ? list.filter((c) => typeof c === 'string' && HEX.test(c)).map((c) => c.toLowerCase()).slice(0, 3) : []);
const NEUTRALS = { plain: 'neutral', warm: 'warm', cool: 'cool' };
const AMOUNT_USE = { touch: 'actions', blocks: 'blocks', wash: 'everywhere' };

const EXPRESSION = { // headline size (px at 1440 wide), headline weight, how much accent colour is used
  1: { h: 34, w: 500, accent: 'thin' }, 2: { h: 46, w: 600, accent: 'thin' }, 3: { h: 60, w: 650, accent: 'actions' },
  4: { h: 78, w: 800, accent: 'blocks' }, 5: { h: 104, w: 900, accent: 'everywhere' },
};
const DENSITY = { airy: 1.35, balanced: 1, dense: 0.68 };
const RADIUS = { sharp: [0, 0, 2], soft: [6, 10, 14], round: [12, 18, 24], pill: [999, 20, 28] };
const MOTION = {
  instant: { fade: 0, move: 0 }, fade: { fade: 250, move: 420 }, lift: { fade: 220, move: 300 }, slide: { fade: 240, move: 360 }, playful: { fade: 200, move: 380 },
};
const PACE = { calm: 1.5, steady: 1, punchy: 0.55 };
const SPEED = { quick: 0.6, slow: 1.7 };

export const DIAL_DEFAULTS = {
  expression: '2', density: 'balanced', mode: 'light', palette: 'neutral', type: 'grotesk', shape: 'soft',
  depth_layers: 'raised', depth_interaction: 'none', motion_pictures: 'moment', motion_interface: 'lift',
  texture: 'clean', backdrop: 'plain', imagery: 'product', pace: 'steady', direction_source: 'derived', surface_fit: 'fitted', enforcement: 'self-check',
};

export function settings(d = {}) { return { ...DIAL_DEFAULTS, ...d, variants: { ...(d.variants || {}) }, colors: ownColors(d.colors) }; }

/** A full look for a set of dial positions. */
export function lookFor(dials) {
  const s = settings(dials);
  const mode = s.mode === 'dark' ? 'dark' : 'light';
  const own = s.colors;
  let c, accentUse;
  if (own.length) { // their colours, kept exactly; the greys and how much colour shows are the choices
    const base = PALETTES[NEUTRALS[s.neutrals] || 'neutral'][mode];
    c = { ...base, accent: own[0], accent2: own[1] || mix(own[0], base.surface, 0.45) };
    if (own[2]) c.accent3 = own[2];
    // as much of their colour as asked for, but never so much that the quiet text on it stops being readable
    // (quiet text sits on grounds and surfaces, secondary text on raised chips and bars)
    const tint = (bg, t, ink) => { for (; t > 0.02; t -= 0.02) { const x = mix(own[0], bg, t); if (contrast(ink, x) >= 4.5) return x; } return bg; };
    if (s.color_amount === 'blocks') Object.assign(c, { surface: tint(base.surface, 0.12, base.ink3), raised: tint(base.surface, 0.45, base.ink2) });
    if (s.color_amount === 'wash') Object.assign(c, { ground: tint(base.ground, mode === 'dark' ? 0.3 : 0.24, base.ink3), surface: tint(base.surface, 0.05, base.ink3), raised: tint(base.raised, 0.2, base.ink2) });
    accentUse = AMOUNT_USE[s.color_amount] || 'actions';
  } else {
    const pal = PALETTES[s.palette] ? s.palette : 'neutral';
    const acc = ACCENTS[pal][s.variants.palette] || Object.values(ACCENTS[pal])[0];
    c = { ...PALETTES[pal][mode], accent: acc[mode === 'dark' ? 1 : 0] };
  }
  c.accent_text = readable(c.accent, c.surface, c.ink); // links and coloured words stay readable whatever the accent
  const kind = TRACK[s.type] ? s.type : 'grotesk';
  const fd = fontFor(kind, s.variants.type), ft = fontById(fd.text) || fd, fm = fontById(MONO_FONT);
  const speed = SPEED[s.variants.motion_interface] || 1;
  const e = EXPRESSION[s.expression] || EXPRESSION[2];
  const r = RADIUS[s.shape] || RADIUS.soft;
  const m = MOTION[s.motion_interface] || MOTION.lift;
  const shadowA = mode === 'dark' ? '0,0,0' : '31,27,22';
  const depth = s.depth_layers;
  const shadow = depth === 'flat' ? { rest: [], lifted: [], window: [] } : {
    rest: [{ x: 0, y: 1, blur: 2, spread: 0, color: `rgba(${shadowA},.06)` }, { x: 0, y: 2, blur: 8, spread: 0, color: `rgba(${shadowA},.07)` }],
    lifted: [{ x: 0, y: 10, blur: 24, spread: 0, color: `rgba(${shadowA},.16)` }],
    window: [{ x: 0, y: 30, blur: 80, spread: 0, color: 'rgba(0,0,0,.35)' }],
  };
  return {
    colors: { ...c, on_accent: onColour(c.accent), positive: mode === 'dark' ? '#4ade80' : '#15803d', negative: mode === 'dark' ? '#f87171' : '#b91c1c' },
    fonts: { display: fontEntry(fd), text: fontEntry(ft), mono: fontEntry(fm) },
    type: { display: e.h, h1: Math.round(e.h * 0.55), body: 16, small: 13, weight_display: Math.min(Math.max(e.w, fd.weights[0]), fd.weights[1]), tracking_display: TRACK[kind], accent_use: accentUse || e.accent },
    radius: { sm: r[0], md: r[1], lg: r[2] },
    spacing: { base: 8, scale: DENSITY[s.density] || 1 },
    shadow,
    motion: {
      duration: { fade: Math.round(m.fade * speed), move: Math.round(m.move * speed), spring: Math.round(380 * speed), dwell: Math.round(3000 * (PACE[s.pace] || 1)) },
      easing: { out: [0.22, 1, 0.36, 1], spring: [0.34, 1.56, 0.64, 1] },
    },
  };
}

export const shadowCss = (list) => (list && list.length ? list.map((s) => `${s.x}px ${s.y}px ${s.blur}px ${s.spread}px ${s.color}`).join(', ') : 'none');

/** CSS custom properties for a look, including the --tdk-* names the interaction patterns read. */
export function lookCss(look, sel = ':root') {
  const c = look.colors, m = look.motion;
  const v = {
    '--ground': c.ground, '--surface': c.surface, '--raised': c.raised, '--ink': c.ink, '--ink2': c.ink2, '--ink3': c.ink3,
    '--line': c.line, '--accent': c.accent, '--on-accent': c.on_accent || '#ffffff', '--accent-text': c.accent_text || c.accent, '--accent2': c.accent2, '--positive': c.positive, '--negative': c.negative,
    '--font-display': look.fonts.display.family, '--font-text': look.fonts.text.family, '--font-mono': look.fonts.mono.family,
    '--size-display': `${look.type.display}px`, '--size-h1': `${look.type.h1}px`, '--size-body': `${look.type.body}px`, '--size-small': `${look.type.small}px`,
    '--weight-display': look.type.weight_display, '--tracking-display': look.type.tracking_display,
    '--r-sm': `${look.radius.sm}px`, '--r-md': `${look.radius.md}px`, '--r-lg': `${look.radius.lg}px`,
    '--space': `${look.spacing.base * look.spacing.scale}px`,
    '--tdk-shadow-rest': shadowCss(look.shadow.rest), '--tdk-shadow-lifted': shadowCss(look.shadow.lifted), '--tdk-shadow-window': shadowCss(look.shadow.window),
    '--tdk-dur-fade': `${m.duration.fade}ms`, '--tdk-dur-move': `${m.duration.move}ms`, '--tdk-dur-spring': `${m.duration.spring}ms`,
    '--tdk-ease-out': `cubic-bezier(${m.easing.out.join(',')})`, '--tdk-ease-spring': `cubic-bezier(${m.easing.spring.join(',')})`,
  };
  return `${sel}{${Object.entries(v).map(([k, x]) => `${k}:${x}`).join(';')}}`;
}

/** @font-face rules for a look's bundled fonts. `base` is the URL of the fonts folder. */
export function fontFaces(look, base) {
  const seen = new Set(), out = [];
  for (const f of Object.values(look.fonts)) {
    if (f.source !== 'bundled' || seen.has(f.id)) continue;
    seen.add(f.id);
    const w = f.weights[0] === f.weights[1] ? f.weights[0] : `${f.weights[0]} ${f.weights[1]}`;
    out.push(`@font-face{font-family:"${f.name}";src:url("${base}/${f.file}") format("woff2");font-weight:${w};font-display:swap}`);
    if (f.bold_file) out.push(`@font-face{font-family:"${f.name}";src:url("${base}/${f.bold_file}") format("woff2");font-weight:700;font-display:swap}`);
  }
  return out.join('\n');
}
