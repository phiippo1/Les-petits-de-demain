// Langues : détection automatique (préférences du navigateur, sans GPS), choix manuel mémorisé.
import { store } from './store.js';

let cfg = null, ui = {}, uiFallback = {}, current = 'fr-CA';

export async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' → ' + r.status);
  return r.json();
}
export const baseOf = code => String(code).split('-')[0].toLowerCase();
export const enabledLocales = () => cfg.locales.filter(l => l.enabled);
export const localeInfo = code => cfg.locales.find(l => l.code === code);
export const locale = () => current;

function mapTag(tag) {
  const t = String(tag).replace('_', '-');
  const exact = cfg.locales.find(l => l.enabled && l.code.toLowerCase() === t.toLowerCase());
  if (exact) return exact.code;
  const parts = t.split('-');
  const rf = cfg.regionFallback[parts[0].toLowerCase()];
  if (!rf) return null;
  const region = parts.slice(1).find(p => /^[A-Za-z]{2}$|^\d{3}$/.test(p));
  const code = (region && rf[region.toUpperCase()]) || rf['*'];
  return cfg.locales.some(l => l.enabled && l.code === code) ? code : null;
}
export function detect() {
  const tags = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
  for (const tag of tags) { const c = tag && mapTag(tag); if (c) return c; }
  return cfg.default;
}
async function loadUI(code) {
  const base = baseOf(code);
  if (!Object.keys(uiFallback).length) uiFallback = await getJSON('locales/ui/' + cfg.uiFallback + '.json');
  try { ui = base === cfg.uiFallback ? uiFallback : await getJSON('locales/ui/' + base + '.json'); }
  catch (e) { ui = uiFallback; }
}
function applyDocument() {
  const info = localeInfo(current);
  document.documentElement.lang = current;
  document.documentElement.dir = (info && info.dir) || 'ltr';
}
export async function init() {
  cfg = await getJSON('config/languages.json');
  const saved = store.settings.locale;
  current = (saved && cfg.locales.some(l => l.enabled && l.code === saved)) ? saved : detect();
  await loadUI(current); applyDocument();
}
export async function setLocale(code) {
  current = code; store.setSettings({ locale: code });
  await loadUI(code); applyDocument();
}
export function t(key, vars) {
  let s = (ui[key] !== undefined ? ui[key] : (uiFallback[key] !== undefined ? uiFallback[key] : key));
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}
// Langue de contenu : variante exacte → langue de base → langue par défaut du livre.
export function pickBookLang(languages, defaultLang, code) {
  for (const c of [code, baseOf(code)]) if (languages.includes(c)) return c;
  return defaultLang;
}
export function money(cents, currency, code) {
  try { return new Intl.NumberFormat(code, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(cents / 100); }
  catch (e) { return (cents / 100).toFixed(2) + ' ' + currency; }
}
