// ambient-preview: cycles keys through api.set(key) while idle. Holds while the pointer or focus is inside root.
export function ambient(root, api, keys, { dwell = 3000, resumeAfter = 2500, pauseButton } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0, timer = null, resume = null, held = false, stopped = reduce;
  const tick = () => { if (held || stopped || document.hidden) return; i = (i + 1) % keys.length; api.set(keys[i]); };
  const start = () => { clearInterval(timer); timer = setInterval(tick, dwell); };
  root.addEventListener('pointerenter', () => { clearTimeout(resume); held = true; });
  root.addEventListener('pointerleave', () => { clearTimeout(resume); resume = setTimeout(() => { held = false; }, resumeAfter); });
  root.addEventListener('focusin', () => { held = true; });
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) held = false; });
  const label = () => { pauseButton.textContent = stopped ? 'Play preview' : 'Pause preview'; pauseButton.setAttribute('aria-pressed', String(stopped)); };
  if (pauseButton) { label(); pauseButton.addEventListener('click', () => { stopped = !stopped; label(); }); }
  api.set(keys[0]);
  start();
}
