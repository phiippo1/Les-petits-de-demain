// MOTEUR DE MINI-JEUX — chaque jeu est un module indépendant. Pour en ajouter un : créer games/monjeu.js
// (export default function (body, def, str, ctx)) puis l'enregistrer dans REGISTRY. Aucun autre fichier à modifier.
// Un jeu s'intègre à n'importe quelle page de n'importe quel livre via book.json (« interactions ») + strings/<langue>.json.
import { h } from './util.js';
import * as sfxMod from '../sfx.js';
import { shake, confetti } from '../fx.js';
import { slot, visual, stars } from '../theme.js';
import { money, locale, t } from '../i18n.js';
import { starsFor } from '../progress.js';
import reveal from './reveal.js'; import choice from './choice.js'; import sum from './sum.js';
import piggybank from './piggybank.js'; import dragdrop from './dragdrop.js'; import picturechoice from './picturechoice.js';
import hidden from './hidden.js'; import shop from './shop.js'; import memory from './memory.js'; import matching from './matching.js';

const REGISTRY = { reveal, choice, sum, piggybank, dragdrop, 'picture-choice': picturechoice, 'hidden-objects': hidden, shop, memory, matching };
export const gameTypes = () => Object.keys(REGISTRY);

// env = { base: dossier du livre, onWin(stars) }
export function mountGame(host, def, str, env) {
  host.replaceChildren(); host.className = 'game game-' + def.type;
  const fn = REGISTRY[def.type];
  if (!fn) { console.warn('Type de jeu inconnu :', def.type); return; }
  const body = h('div', 'game-body'), fb = h('p', 'feedback'), reward = h('div', 'game-reward');
  fb.setAttribute('aria-live', 'polite'); host.append(body, fb, reward);
  let mistakes = 0;
  const resolve = spec => (spec && spec.img && !/^(https?:|data:|theme\/)/.test(spec.img)) ? Object.assign({}, spec, { img: env.base + '/' + spec.img }) : spec;
  const ctx = {
    won: false, t, money: (c, cur) => money(c, cur || def.currency || 'CAD', locale()),
    url: p => env.base + '/' + p,
    slot, vis: (spec, cls) => spec.slot ? slot(spec.slot, cls) : visual(resolve(spec), cls),
    sfx: sfxMod.play,
    say(msg) { fb.textContent = msg || ''; fb.classList.remove('bad'); },
    countMiss() { mistakes++; },
    miss(msg) { mistakes++; sfxMod.play('wrong'); if (msg) { fb.textContent = msg; fb.classList.add('bad'); } shake(body); },
    win(o = {}) {
      if (ctx.won) return; ctx.won = true;
      const s = starsFor(mistakes, o.perfect, o.good);
      host.classList.add('won'); reward.append(stars(s)); sfxMod.play('success'); env.onWin(s, host);
    }
  };
  fn(body, def, str || {}, ctx);
}
