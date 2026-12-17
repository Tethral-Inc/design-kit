// idle-tilt: flat while the pointer or focus is inside; on touch, flat until 4 s without touch.
export function idleTilt(win) {
  let t;
  const face = (on) => win.classList.toggle('is-facing', on);
  win.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') face(true); });
  win.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') face(false); });
  win.addEventListener('focusin', () => face(true));
  win.addEventListener('focusout', (e) => { if (!win.contains(e.relatedTarget)) face(false); });
  win.addEventListener('touchstart', () => { face(true); clearTimeout(t); t = setTimeout(() => face(false), 4000); }, { passive: true });
}
