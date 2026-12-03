// Accès aux éléments de design (emplacements d'art). Aucun style ici : tout vient de theme.json et theme.css.
import { getJSON } from './i18n.js';
let cfg = { slots: {}, sounds: { files: {} }, confetti: { colors: ['#286449', '#d5a133'], count: 100 } };

export async function loadTheme() {
  try { cfg = Object.assign(cfg, await getJSON('theme/theme.json')); } catch (e) { console.warn('theme.json absent : valeurs par défaut'); }
}
export const themeConfig = () => cfg;

// Retourne un élément (image ou emoji) pour un emplacement du thème.
export function slot(name, cls) {
  const s = cfg.slots[name] || { emoji: '' };
  return visual(s.img ? { img: 'theme/' + s.img } : { emoji: s.emoji }, cls);
}
// spec = { emoji } | { img: 'chemin complet' }
export function visual(spec, cls) {
  let el;
  if (spec.img) { el = new Image(); el.src = spec.img; el.alt = ''; el.draggable = false; el.loading = 'lazy'; }
  else { el = document.createElement('span'); el.textContent = spec.emoji || ''; el.setAttribute('aria-hidden', 'true'); }
  el.classList.add('vis'); if (cls) el.classList.add(...cls.split(' '));
  return el;
}
export function stars(n, max = 3) {
  const w = document.createElement('span'); w.className = 'stars'; w.setAttribute('role', 'img');
  w.setAttribute('aria-label', n + ' / ' + max);
  for (let i = 0; i < max; i++) w.append(slot(i < n ? 'star' : 'starEmpty', 'star' + (i < n ? ' on' : '')));
  return w;
}
