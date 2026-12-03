// Effets sonores synthétisés (WebAudio) : gratuits, sans fichier, désactivables.
// Si theme.json fournit un fichier pour un son, ce fichier est utilisé à la place.
// iOS/iPadOS : le contexte audio ne démarre qu'après un geste de l'utilisateur → unlock() est appelé au premier toucher.
import { themeConfig } from './theme.js';
import { store } from './store.js';

let ctx = null, unlocked = false;
const AC = window.AudioContext || window.webkitAudioContext;
function ac() { if (!ctx && AC) ctx = new AC(); return ctx; }

export function unlock() {
  if (unlocked) return; const c = ac(); if (!c) return;
  const go = () => { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); unlocked = true; };
  c.state === 'suspended' ? c.resume().then(go).catch(() => {}) : go();
}
['pointerdown', 'touchend', 'keydown'].forEach(e => window.addEventListener(e, unlock, { passive: true }));

function tone(freq, start, dur, type = 'sine', vol = 0.18, slideTo) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + start;
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
const SYNTH = {
  tap:     () => tone(520, 0, 0.07, 'triangle', 0.12),
  flip:    () => tone(380, 0, 0.09, 'triangle', 0.1, 620),
  coin:    () => { tone(988, 0, 0.09, 'square', 0.09); tone(1319, 0.08, 0.22, 'square', 0.09); },
  wrong:   () => tone(220, 0, 0.22, 'sawtooth', 0.08, 140),
  success: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.16)),
  fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, i > 4 ? 0.5 : 0.2, 'triangle', 0.17))
};

export function play(name) {
  if (!store.settings.sfx) return;
  const file = themeConfig().sounds.files[name];
  if (file) { const a = new Audio('theme/sounds/' + file); a.play().catch(() => {}); return; }
  try { if (SYNTH[name]) { const c = ac(); if (c && c.state === 'suspended') c.resume(); SYNTH[name](); } } catch (e) { /* silencieux */ }
}
