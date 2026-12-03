import { init, t, locale, setLocale, enabledLocales, getJSON, pickBookLang } from './i18n.js';
import { store } from './store.js';
import { Narrator, splitSentences, ttsSupported } from './narrator.js';
import { mountGame } from './games/index.js';
import { Progress } from './progress.js';
import { loadTheme, slot, stars } from './theme.js';
import * as sfx from './sfx.js';
import { confetti } from './fx.js';

const $ = id => document.getElementById(id);
const narrator = new Narrator();
const cache = {};
let lib = null, state = null;   // state = { entry, book, strings, prog, chapter, idx }

const fetchCached = url => cache[url] || (cache[url] = getJSON(url).catch(e => { delete cache[url]; throw e; }));
const VIEWS = ['library', 'cover', 'map', 'reader', 'error'];
const show = v => VIEWS.forEach(x => { $(x).hidden = x !== v; });

function applyStaticText() {
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nLabel)));
  document.title = t('appName'); updateSfxButton();
}
function updateSfxButton() {
  const on = store.settings.sfx, b = $('sfxBtn');
  b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', t(on ? 'sfxOn' : 'sfxOff'));
  $('sfxCheck').checked = on;
}

/* ---------- Routage ---------- */
function route() {
  narrator.stop();
  const m = location.hash.match(/^#\/book\/([\w-]+)/);
  if (m) openBook(m[1]); else showLibrary();
}
function showError(key) { $('errorMsg').textContent = t(key); show('error'); }

/* ---------- Bibliothèque ---------- */
async function showLibrary() {
  state = null; show('library'); $('libraryList').textContent = t('loading');
  try { lib = lib || await fetchCached('content/library.json'); } catch (e) { return showError('loadError'); }
  const code = locale(), host = $('libraryList'); host.replaceChildren();
  lib.books.forEach(b => {
    const lang = pickBookLang(b.languages, b.defaultLanguage, code);
    const a = document.createElement('a'); a.className = 'card'; a.href = '#/book/' + b.id;
    const img = new Image(); img.src = b.path + '/' + ((b.covers && b.covers[lang]) || b.cover); img.alt = (b.coverAlt && b.coverAlt[lang]) || ''; img.loading = 'lazy';
    const d = document.createElement('div');
    const hh = document.createElement('h2'); hh.textContent = b.title[lang];
    const s = document.createElement('p'); s.textContent = b.subtitle[lang];
    const g = document.createElement('small'); g.textContent = t('ageGroup', { range: b.ageGroup.min + '–' + b.ageGroup.max });
    d.append(hh, s, g); a.append(img, d); host.append(a);
  });
}

/* ---------- Livre ---------- */
async function loadStrings(lang) {
  state.strings[lang] = state.strings[lang] || await fetchCached(state.entry.path + '/strings/' + lang + '.json');
  return state.strings[lang];
}
const readLang = () => pickBookLang(state.book.languages, state.book.defaultLanguage, locale());
const S = () => state.strings[readLang()];
function listenInfo() {
  const s = store.settings, code = (s.bilingual && s.listenLocale) ? s.listenLocale : locale();
  return { code, lang: pickBookLang(state.book.languages, state.book.defaultLanguage, code) };
}
const coverKey = () => (state.book.covers && state.book.covers[readLang()]) || state.book.cover;
const pageOf = id => state.book.pages.find(p => p.id === id);
const interactionsOf = pg => pg.interactions || (pg.interaction ? [pg.interaction] : []);

async function openBook(id) {
  show('cover'); $('coverTitle').textContent = t('loading');
  try {
    lib = lib || await fetchCached('content/library.json');
    const entry = lib.books.find(b => b.id === id);
    if (!entry) return showError('notFound');
    const book = await fetchCached(entry.path + '/book.json');
    state = { entry, book, strings: {}, prog: new Progress(book), chapter: null, idx: 0 };
    await refreshBook(true);
  } catch (e) { console.error(e); showError('loadError'); }
}
async function refreshBook(toCover) {
  const L = readLang(), s = await loadStrings(L);
  if (listenInfo().lang !== L) await loadStrings(listenInfo().lang);
  const { book, entry, prog } = state;
  $('coverTitle').textContent = s.meta.title; $('coverSub').textContent = s.meta.subtitle; $('coverDesc').textContent = s.meta.description;
  $('coverImg').src = entry.path + '/' + book.illustrations[coverKey()]; $('coverImg').alt = s.alts[coverKey()];
  $('objectives').replaceChildren(...s.meta.objectives.map(o => Object.assign(document.createElement('li'), { textContent: o })));
  const last = prog.lastChapter(), anyProgress = prog.totalStars() > 0 || !!last;
  const resuming = last && !prog.ch(last.id).done && prog.ch(last.id).page > 0;
  $('start').textContent = resuming ? t('continue', { chapter: s.chapters[last.id].title, n: prog.ch(last.id).page + 1 }) : (anyProgress ? t('openMap') : t('start'));
  $('start').onclick = () => resuming ? startChapter(last, prog.ch(last.id).page) : (anyProgress ? showMap() : startChapter(book.chapters[0], 0));
  $('restart').hidden = !anyProgress; $('openMapBtn').hidden = !anyProgress || !resuming;
  $('coverStars').replaceChildren(slot('star'), document.createTextNode(' ' + prog.totalStars() + ' / ' + prog.maxStars())); $('coverStars').hidden = !anyProgress;
  if (toCover) show('cover');
  else if (!$('reader').hidden) await renderPage(); else if (!$('map').hidden) showMap(); else show('cover');
}

/* ---------- Carte des missions ---------- */
function showMap() {
  narrator.stop(); const { book, prog, entry } = state, s = S(); show('map');
  $('mapTitle').textContent = t('chooseChapter');
  $('mapStars').replaceChildren(slot('star'), document.createTextNode(' ' + t('totalStars', { n: prog.totalStars(), max: prog.maxStars() }).replace('⭐ ', '')));
  const box = $('mapBox'); box.replaceChildren();
  box.style.backgroundImage = book.map && book.map.background ? `url("${entry.path}/${book.map.background}")` : '';
  const pts = book.chapters.map(c => c.map);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('map-path');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  let dd = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], mx = (a.x + b.x) / 2; dd += ` C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`; }
  path.setAttribute('d', dd); path.setAttribute('vector-effect', 'non-scaling-stroke'); svg.append(path); box.append(svg);
  book.chapters.forEach((ch, i) => {
    const st = prog.ch(ch.id), open = prog.isUnlocked(i), info = s.chapters[ch.id];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'node' + (st.done ? ' done' : '') + (!open ? ' locked' : '');
    b.style.left = ch.map.x + '%'; b.style.top = ch.map.y + '%'; b.disabled = !open;
    const ic = document.createElement('span'); ic.className = 'node-icon';
    ic.append(open ? (ch.iconImg ? Object.assign(new Image(), { src: entry.path + '/' + ch.iconImg, alt: '' }) : document.createTextNode(ch.icon || String(i + 1))) : slot('lock'));
    const name = document.createElement('span'); name.className = 'node-title'; name.textContent = info.title;
    const hidden = document.createElement('span'); hidden.className = 'sr'; hidden.textContent = info.mission + ' — ' + (open ? (st.done ? t('stars', { n: st.stars, max: 3 }) : '') : t('locked'));
    b.append(ic, name, st.done ? stars(st.stars) : document.createElement('span'), hidden);
    b.onclick = () => { sfx.play('tap'); startChapter(ch, st.done ? 0 : st.page); };
    box.append(b);
  });
}

/* ---------- Lecteur ---------- */
let dir = 'next';
function startChapter(ch, page) { state.chapter = ch; state.idx = Math.min(page || 0, ch.pages.length - 1); dir = 'next'; return renderPage(); }

async function renderPage() {
  narrator.stop();
  const { book, entry, chapter, prog } = state, pg = pageOf(chapter.pages[state.idx]), L = readLang(), s = state.strings[L];
  const copy = s.pages[pg.id]; show('reader');
  $('mission').textContent = t('mission') + ' : ' + s.chapters[chapter.id].mission;
  $('count').textContent = t('pageOf', { n: state.idx + 1, total: chapter.pages.length });
  const pr = $('progress'); pr.max = chapter.pages.length; pr.value = state.idx + 1;
  $('title').textContent = copy.title;
  const art = $('art'); art.src = entry.path + '/' + book.illustrations[pg.illustration]; art.alt = s.alts[pg.illustration];
  buildStory(copy.text);
  const host = $('games'); host.replaceChildren();
  interactionsOf(pg).forEach((def, n) => {
    const box = document.createElement('div'), key = pg.id + ':' + n; host.append(box);
    mountGame(box, def, (copy.interactions || [copy.interaction])[n], { base: entry.path, onWin: st => prog.recordGame(key, st) });
  });
  const last = state.idx === chapter.pages.length - 1;
  $('prev').disabled = state.idx === 0; $('next').textContent = last ? t('finishMission') : t('next');
  setAudioButton('idle'); prog.savePage(chapter.id, state.idx); window.scrollTo(0, 0);
  const a = $('page'); a.dataset.dir = dir; a.classList.remove('enter'); void a.offsetWidth; a.classList.add('enter');
  if (store.settings.mode === 'auto') listen();
}
let spans = [];
function buildStory(text) {
  const host = $('story'); host.replaceChildren(); spans = [];
  text.split('\n').forEach(line => {
    const p = document.createElement('p');
    splitSentences(line).forEach(sn => { const sp = document.createElement('span'); sp.textContent = sn; spans.push(sp); p.append(sp); });
    host.append(p);
  });
}

/* ---------- Fin de mission ---------- */
function completeChapter() {
  narrator.stop(); const { prog, book, chapter } = state, r = prog.complete(chapter.id), s = S();
  const i = book.chapters.indexOf(chapter), next = book.chapters[i + 1];
  $('doneTitle').textContent = t('missionDone'); $('doneName').textContent = s.chapters[chapter.id].title;
  $('doneStars').replaceChildren(stars(r.stars)); $('doneBadge').replaceChildren(slot('badge', 'big'));
  $('doneAll').textContent = prog.allDone() ? t('allDone') : ''; $('doneNext').hidden = !next;
  $('doneNext').onclick = () => { $('done').close(); startChapter(next, 0); };
  $('doneReplay').onclick = () => { $('done').close(); startChapter(chapter, 0); };
  $('doneMap').onclick = () => { $('done').close(); showMap(); };
  $('done').showModal(); sfx.play('fanfare'); confetti();
}

/* ---------- Narration ---------- */
function setAudioButton(st) {
  const b = $('audio');
  b.textContent = st === 'playing' ? t('pause') : st === 'paused' ? t('resumeAudio') : t('listen');
  $('repeat').hidden = st === 'idle'; b.hidden = store.settings.mode === 'silent';
}
const sentencesFor = (info, pid) => state.strings[info.lang].pages[pid].text.split('\n').flatMap(l => splitSentences(l));
let highlightEnabled = true;
async function listen() {
  const pg = pageOf(state.chapter.pages[state.idx]), info = listenInfo();
  await loadStrings(info.lang);
  const audio = (state.book.audio[info.lang] || {})[pg.id];
  const r = await narrator.play({ sentences: sentencesFor(info, pg.id), locale: info.code, rate: store.settings.rate, audioSrc: audio ? state.entry.path + '/' + audio : null });
  highlightEnabled = info.lang === readLang();
  if (r && !r.ok) say(r.reason === 'no-voice' ? t('noVoice', { lang: info.code }) : r.reason === 'blocked' ? t('audioBlocked') : t('ttsUnavailable'));
}
const say = msg => { $('narrMsg').textContent = msg; };
narrator.on('state', setAudioButton).on('error', () => say(t('voiceError'))).on('sentence', i => {
  spans.forEach((sp, k) => sp.classList.toggle('speaking', highlightEnabled && k === i));
});

/* ---------- Réglages ---------- */
function openSettings() {
  const s = store.settings, sel = $('langSel'), ls = $('listenSel');
  const opts = el => el.replaceChildren(...enabledLocales().map(l => Object.assign(document.createElement('option'), { value: l.code, textContent: l.label })));
  opts(sel); opts(ls); sel.value = locale(); ls.value = s.listenLocale || locale();
  $('bilingual').checked = !!s.bilingual; $('listenRow').hidden = !s.bilingual;
  $('modeSel').value = s.mode; $('rateSel').value = String(s.rate); $('sfxCheck').checked = s.sfx;
  $('settings').showModal();
}
function fillSettingsLabels() {
  const set = (id, k) => [...$(id).options].forEach((o, i) => { o.textContent = t(k[i]); });
  set('modeSel', ['mode.silent', 'mode.manual', 'mode.auto']); set('rateSel', ['speed.slow', 'speed.normal', 'speed.fast']);
}
function bindSettings() {
  $('openSettings').onclick = openSettings; $('closeSettings').onclick = () => $('settings').close();
  $('langSel').onchange = async e => { narrator.stop(); await setLocale(e.target.value); applyStaticText(); fillSettingsLabels(); state ? await refreshBook(false) : showLibrary(); };
  $('bilingual').onchange = async e => { store.setSettings({ bilingual: e.target.checked, listenLocale: $('listenSel').value }); $('listenRow').hidden = !e.target.checked; if (state) await loadStrings(listenInfo().lang); };
  $('listenSel').onchange = async e => { store.setSettings({ listenLocale: e.target.value }); narrator.stop(); if (state) await loadStrings(listenInfo().lang); };
  $('modeSel').onchange = e => { store.setSettings({ mode: e.target.value }); setAudioButton(narrator.state); };
  $('rateSel').onchange = e => { store.setSettings({ rate: parseFloat(e.target.value) }); narrator.setRate(parseFloat(e.target.value)); };
  $('sfxCheck').onchange = e => { store.setSettings({ sfx: e.target.checked }); updateSfxButton(); };
}

/* ---------- Boutons ---------- */
function bind() {
  $('home').onclick = () => { location.hash = '#/'; };
  ['backLib', 'errBack', 'mapLib'].forEach(id => { $(id).onclick = () => { location.hash = '#/'; }; });
  $('restart').onclick = () => startChapter(state.book.chapters[0], 0);
  $('openMapBtn').onclick = showMap; $('mapBtn').onclick = showMap;
  $('prev').onclick = () => { if (state.idx > 0) { state.idx--; dir = 'prev'; renderPage(); } };
  $('next').onclick = () => { if (state.idx < state.chapter.pages.length - 1) { state.idx++; dir = 'next'; renderPage(); } else completeChapter(); };
  $('audio').onclick = () => { if (narrator.state === 'playing') narrator.pause(); else if (narrator.state === 'paused') narrator.resume(); else listen(); };
  $('repeat').onclick = () => listen();
  $('sfxBtn').onclick = () => { store.setSettings({ sfx: !store.settings.sfx }); updateSfxButton(); sfx.play('tap'); };
  $('fs').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); };
  if (!document.documentElement.requestFullscreen) $('fs').hidden = true;
  document.addEventListener('keydown', e => {
    if ($('reader').hidden || $('settings').open || $('done').open || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowRight' && !$('next').disabled) $('next').click();
    if (e.key === 'ArrowLeft' && !$('prev').disabled) $('prev').click();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && narrator.state === 'playing') narrator.pause(); });
  $('done').addEventListener('cancel', () => showMap());
  bindSettings();
}

(async function main() {
  try { await init(); await loadTheme(); } catch (e) { console.error(e); document.body.textContent = 'Erreur de chargement / Loading error'; return; }
  applyStaticText(); fillSettingsLabels(); bind();
  if (!ttsSupported) console.info('Web Speech indisponible : seuls les fichiers audio prégénérés seront lus.');
  window.addEventListener('hashchange', route); route();
})();
