// Stockage local minimal (réglages + progression). Aucune donnée personnelle, rien n'est envoyé.
const KEY = 'lpdd:v1';
const DEFAULTS = { locale: null, listenLocale: null, bilingual: false, mode: 'manual', rate: 0.85, sfx: true };
let memory = { settings: {}, progress: {}, books: {} };
try { const raw = localStorage.getItem(KEY); if (raw) memory = JSON.parse(raw); } catch (e) { /* mode privé */ }
memory.settings = Object.assign({}, DEFAULTS, memory.settings);
memory.progress = memory.progress || {};   // ancien format v3 { page, done } : migré par progress.js
memory.books = memory.books || {};
function save() { try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) { /* ignoré */ } }

export const store = {
  get settings() { return memory.settings; },
  setSettings(patch) { Object.assign(memory.settings, patch); save(); },
  legacy(id) { return memory.progress[id]; },
  book(id) { return memory.books[id]; },
  setBook(id, data) { memory.books[id] = data; save(); }
};
