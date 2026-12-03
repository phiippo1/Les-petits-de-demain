// Narration : fichiers audio prégénérés en priorité, sinon voix du navigateur (Web Speech).
// Un seul contrôleur → jamais deux voix en même temps. Aucune clé d'API côté navigateur.
const hasTTS = 'speechSynthesis' in window;
let voices = [];
function refreshVoices() { if (hasTTS) voices = speechSynthesis.getVoices() || []; }
refreshVoices();
if (hasTTS) speechSynthesis.onvoiceschanged = refreshVoices;

const norm = l => String(l || '').replace('_', '-');
const LATAM = ['MX', 'US', 'AR', 'CO', 'CL', 'PE', 'VE', 'UY', 'EC', 'GT', 'CU', 'BO', 'DO', 'HN', 'PY', 'SV', 'NI', 'CR', 'PA', 'PR'];

export function scoreVoice(v, target) {
  const [vb, vr] = norm(v.lang).split('-'); const [tb, tr] = norm(target).split('-');
  if (vb.toLowerCase() !== tb.toLowerCase()) return -1;      // jamais une autre langue (corrige « français à l'accent anglais »)
  let s = 40;
  if (norm(v.lang).toLowerCase() === norm(target).toLowerCase()) s += 100;
  else if (tr === '419' && vr && LATAM.includes(vr.toUpperCase())) s += 60;
  if (/premium|enhanced|natural|neural|siri/i.test(v.name)) s += 15;
  if (/google/i.test(v.name)) s += 8;
  if (v.localService) s += 3;
  if (/compact|eloquence|novelty/i.test(v.name)) s -= 20;
  return s;
}
export function pickVoice(target) {
  if (!voices.length) refreshVoices();
  let best = null, bs = -1;
  voices.forEach(v => { const s = scoreVoice(v, target); if (s > bs) { bs = s; best = v; } });
  return best;
}
export const ttsSupported = hasTTS;
export function splitSentences(line) { return line.match(/[^.!?…]+[.!?…]*[»”)]*\s*/g) || []; }
const clean = s => s.replace(/^[\s—–-]+/, '').replace(/\s+/g, ' ').trim();

export class Narrator {
  constructor() { this.state = 'idle'; this.token = 0; this.audio = null; this.job = null; this.idx = 0; this.h = {}; }
  on(evt, fn) { this.h[evt] = fn; return this; }
  _emit(evt, v) { if (this.h[evt]) this.h[evt](v); }
  _set(s) { if (this.state !== s) { this.state = s; this._emit('state', s); } }

  stop() {
    this.token++;
    if (this.audio) { this.audio.onended = this.audio.onerror = null; this.audio.pause(); this.audio = null; }
    if (hasTTS && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
    this.idx = 0; this._set('idle'); this._emit('sentence', -1);
  }
  // job = { sentences: [...], locale: 'fr-CA', audioSrc: url|null, rate }
  async play(job) {
    this.stop(); this.job = job;
    const tok = this.token;
    return job.audioSrc ? this._playAudio(tok) : this._speak(tok);
  }
  repeat() { return this.job ? this.play(this.job) : null; }

  async _playAudio(tok) {
    const a = new Audio(this.job.audioSrc); a.playbackRate = this.job.rate; this.audio = a;
    a.onended = () => { if (tok === this.token) { this.audio = null; this._set('idle'); } };
    a.onerror = () => { if (tok === this.token) { this.audio = null; this.job.audioSrc = null; this._speak(tok); } };
    try { await a.play(); this._set('playing'); return { ok: true }; }
    catch (e) {
      this.audio = null;
      if (e && e.name === 'NotAllowedError') { this._set('idle'); return { ok: false, reason: 'blocked' }; }
      return this._speak(tok);
    }
  }
  _speak(tok) {
    if (!hasTTS) { this._set('idle'); return { ok: false, reason: 'unsupported' }; }
    const voice = pickVoice(this.job.locale);
    if (!voice) { this._set('idle'); return { ok: false, reason: 'no-voice' }; }
    this._set('playing'); this._next(tok, voice); return { ok: true };
  }
  _next(tok, voice) {
    if (tok !== this.token) return;
    const list = this.job.sentences;
    while (this.idx < list.length && !clean(list[this.idx])) this.idx++;
    if (this.idx >= list.length) { this.idx = 0; this._set('idle'); this._emit('sentence', -1); return; }
    const u = new SpeechSynthesisUtterance(clean(list[this.idx]));
    u.voice = voice; u.lang = voice.lang; u.rate = this.job.rate;
    u.onstart = () => { if (tok === this.token) this._emit('sentence', this.idx); };
    u.onend = () => { if (tok !== this.token || this.state !== 'playing') return; this.idx++; this._next(tok, voice); };
    u.onerror = e => {
      if (tok !== this.token || e.error === 'canceled' || e.error === 'interrupted') return;
      this._set('idle'); this._emit('error', e.error);
    };
    speechSynthesis.speak(u);
  }
  pause() {
    if (this.state !== 'playing') return;
    if (this.audio) this.audio.pause();
    else { this.token++; speechSynthesis.cancel(); }   // pause() natif peu fiable sur Android : reprise à la phrase
    this._set('paused');
  }
  resume() {
    if (this.state !== 'paused') return;
    if (this.audio) { this.audio.play(); this._set('playing'); return; }
    const voice = pickVoice(this.job.locale); if (!voice) return;
    const tok = ++this.token; this._set('playing'); this._next(tok, voice);
  }
  setRate(r) {
    if (!this.job) return;
    this.job.rate = r;
    if (this.audio) this.audio.playbackRate = r;
    else if (this.state === 'playing') { this.pause(); this.resume(); }
  }
}
