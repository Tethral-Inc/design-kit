// linked-depth: links every [data-link] inside .tdk-linked. Pointing at or focusing any of them activates the pair.
export function linkDepth(root, { initial } = {}) {
  const all = () => root.querySelectorAll('[data-link]');
  const set = (key) => {
    if (key) root.dataset.active = key; else delete root.dataset.active;
    all().forEach((el) => el.classList.toggle('is-active', el.dataset.link === key));
    root.querySelectorAll('.tdk-l-item').forEach((el) => el.setAttribute('aria-current', el.dataset.link === key ? 'true' : 'false'));
  };
  root.addEventListener('pointerover', (e) => { const el = e.target.closest('[data-link]'); if (el) set(el.dataset.link); });
  root.addEventListener('focusin', (e) => { const el = e.target.closest('[data-link]'); if (el) set(el.dataset.link); });
  root.addEventListener('pointerleave', () => set(initial || null));
  root.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const items = [...root.querySelectorAll('.tdk-l-item')];
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
  });
  set(initial || null);
  return { set };
}
