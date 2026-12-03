// Tirelire interactive : on touche des pièces/billets, ils volent dans la tirelire jusqu'au montant cible.
// def: { target, currency, coins:[{id, value, emoji|img|slot}] }  str: { prompt, coins:{id:texte}, over, done }
import { h } from './util.js';
import { fly, bump } from '../fx.js';
export default function (body, def, str, ctx) {
  let total = 0;
  if (str.prompt) body.append(h('p', 'prompt', str.prompt));
  const pig = h('div', 'pig'), art = ctx.slot('piggybank', 'pig-art'), amount = h('div', 'pig-amount');
  const bar = h('progress'); bar.max = def.target; bar.value = 0;
  const wrap = h('div', 'pig-info'); wrap.append(amount, bar); pig.append(art, wrap); body.append(pig);
  const show = () => { amount.textContent = ctx.money(total, def.currency) + ' / ' + ctx.money(def.target, def.currency); bar.value = Math.min(total, def.target); };
  show();
  const row = h('div', 'coin-row'); body.append(row);
  def.coins.forEach(c => {
    const b = h('button', 'coin-btn'); b.type = 'button';
    const v = ctx.vis(c.emoji || c.img ? c : { slot: 'coin' }, 'coin-art');
    b.append(v, h('span', '', (str.coins || {})[c.id]));
    b.onclick = () => {
      if (ctx.won) return;
      total += c.value; const snap = total; ctx.sfx('coin');
      fly(v, v, art).then(() => {
        bump(art); amount.textContent = ctx.money(Math.min(snap, total), def.currency) + ' / ' + ctx.money(def.target, def.currency); bar.value = Math.min(total, def.target);
        if (snap === def.target) { show(); ctx.say(str.done || ''); ctx.win(); }
        else if (snap > def.target) { ctx.miss(str.over); setTimeout(() => { if (!ctx.won) { total = 0; show(); } }, 900); }
      });
      show();
    };
    row.append(b);
  });
  const reset = h('button', 'alt small', ctx.t('startOver')); reset.type = 'button';
  reset.onclick = () => { if (!ctx.won) { total = 0; show(); ctx.say(''); } };
  body.append(reset);
}
