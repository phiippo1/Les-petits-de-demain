// Progression d'un livre : chapitres, missions, étoiles, position de lecture. Sauvegarde automatique (localStorage).
// Forme : { chapters: { <id>: { done, stars, page } }, games: { "<pageId>:<n>": stars }, last: "<chapterId>" }
import { store } from './store.js';

export function starsFor(mistakes, perfect = 0, good = 1) { return mistakes <= perfect ? 3 : mistakes <= good ? 2 : 1; }

export class Progress {
  constructor(book) {
    this.book = book;
    this.d = store.book(book.id) || this._migrate();
    store.setBook(book.id, this.d);
  }
  _migrate() {   // v3 → v5 : conserve la progression existante
    const d = { chapters: {}, games: {}, last: null }, old = store.legacy(this.book.id);
    if (old) this.book.chapters.forEach(ch => {
      const idx = this.book.pages.findIndex(p => p.id === ch.pages[ch.pages.length - 1]);
      if (old.done || idx < old.page) d.chapters[ch.id] = { done: true, stars: 1, page: 0 };
      else if (ch.pages.some(id => this.book.pages.findIndex(p => p.id === id) <= old.page) && old.page > 0) { d.chapters[ch.id] = { done: false, stars: 0, page: Math.max(0, ch.pages.findIndex(id => this.book.pages.findIndex(p => p.id === id) === old.page)) }; d.last = ch.id; }
    });
    return d;
  }
  save() { store.setBook(this.book.id, this.d); }
  ch(id) { return this.d.chapters[id] || { done: false, stars: 0, page: 0 }; }
  isUnlocked(i) { return i === 0 || this.ch(this.book.chapters[i - 1].id).done || this.ch(this.book.chapters[i].id).done || this.ch(this.book.chapters[i].id).page > 0; }
  savePage(chId, page) { const c = this.ch(chId); this.d.chapters[chId] = Object.assign({}, c, { page }); this.d.last = chId; this.save(); }
  recordGame(key, stars) { if (stars > (this.d.games[key] || 0)) { this.d.games[key] = stars; this.save(); } }
  gameStars(key) { return this.d.games[key] || 0; }
  gameKeys(ch) { const keys = []; ch.pages.forEach(pid => { const pg = this.book.pages.find(p => p.id === pid); (pg.interactions || (pg.interaction ? [pg.interaction] : [])).forEach((_, n) => keys.push(pid + ':' + n)); }); return keys; }
  chapterStars(ch) {   // moyenne des jeux du chapitre (un jeu non réussi compte 0) ; 3 s'il n'y a aucun jeu
    const keys = this.gameKeys(ch); if (!keys.length) return 3;
    const avg = keys.reduce((a, k) => a + this.gameStars(k), 0) / keys.length;
    return Math.max(1, Math.round(avg));
  }
  complete(chId) {
    const ch = this.book.chapters.find(c => c.id === chId), prev = this.ch(chId);
    const stars = Math.max(prev.stars, this.chapterStars(ch));
    this.d.chapters[chId] = { done: true, stars, page: 0 }; this.d.last = chId; this.save();
    return { stars, first: !prev.done };
  }
  totalStars() { return this.book.chapters.reduce((a, c) => a + this.ch(c.id).stars, 0); }
  maxStars() { return this.book.chapters.length * 3; }
  allDone() { return this.book.chapters.every(c => this.ch(c.id).done); }
  lastChapter() { return this.d.last && this.book.chapters.find(c => c.id === this.d.last); }
}
