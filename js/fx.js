// Effets visuels : pièce qui vole vers la tirelire, confettis, apparition d'étoiles.
// Respecte « réduire les animations » du système (prefers-reduced-motion).
import { themeConfig } from './theme.js';
const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Anime un clone de `node` de `from` vers `to` (éléments DOM). Retourne une promesse résolue à l'arrivée.
export function fly(node, from, to, ms = 650) {
  if (reduced() || !from || !to || !node.animate) return Promise.resolve();
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const el = node.cloneNode(true); el.classList.add('flying');
  el.style.left = (a.left + a.width / 2) + 'px'; el.style.top = (a.top + a.height / 2) + 'px';
  document.body.append(el);
  const dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
  const anim = el.animate([
    { transform: 'translate(-50%,-50%) scale(1)', offset: 0 },
    { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 70}px)) scale(1.25) rotate(180deg)`, offset: 0.5 },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6) rotate(360deg)`, offset: 1 }
  ], { duration: ms, easing: 'cubic-bezier(.4,.1,.3,1)' });
  return anim.finished.catch(() => {}).then(() => el.remove());
}
// Petit « bond » d'un élément (ex. la tirelire qui reçoit une pièce).
export function bump(el) { if (!reduced() && el && el.animate) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); }
export function shake(el) { if (!reduced() && el && el.animate) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 320 }); }

let canvas = null, raf = 0;
export function confetti(durationMs = 1800) {
  if (reduced()) return;
  const cfg = themeConfig().confetti; cancelAnimationFrame(raf); canvas && canvas.remove();
  canvas = document.createElement('canvas'); canvas.className = 'confetti'; document.body.append(canvas);
  const dpr = Math.min(window.devicePixelRatio || 1, 2), W = canvas.width = innerWidth * dpr, H = canvas.height = innerHeight * dpr;
  const g = canvas.getContext('2d');
  const parts = Array.from({ length: cfg.count }, () => ({
    x: Math.random() * W, y: -Math.random() * H * 0.4, w: (6 + Math.random() * 8) * dpr, h: (8 + Math.random() * 10) * dpr,
    vx: (Math.random() - .5) * 3 * dpr, vy: (2 + Math.random() * 4) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
    c: cfg.colors[Math.floor(Math.random() * cfg.colors.length)]
  }));
  const t0 = performance.now();
  (function frame(now) {
    const k = now - t0; g.clearRect(0, 0, W, H);
    parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.04 * dpr; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - k / (durationMs + 600)); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); });
    if (k < durationMs + 600) raf = requestAnimationFrame(frame); else { canvas.remove(); canvas = null; }
  })(t0);
}
