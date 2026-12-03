// Simulation d'achats avec un budget. def: { budget, currency, saveMin?, items:[{id, price, need?, emoji|img|slot}] }
// str: { prompt, items:{id:texte}, pay, over, missing, save?, ok }
import { h } from './util.js';
export default function (body, def, str, ctx) {
  const chosen = new Set();
  if (str.prompt) body.append(h('p', 'prompt', str.prompt));
  const bar = h('div', 'budget'); const left = h('strong'); bar.append(ctx.slot('bill', 'bill-art'), left); body.append(bar);
  const total = () => def.items.filter(i => chosen.has(i.id)).reduce((a, i) => a + i.price, 0);
  const refresh = () => { const r = def.budget - total(); left.textContent = ctx.money(r, def.currency) + ' / ' + ctx.money(def.budget, def.currency); bar.classList.toggle('neg', r < 0); };
  const grid = h('div', 'shop-grid'); body.append(grid);
  def.items.forEach(it => {
    const b = h('button', 'shop-item'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.append(ctx.vis(it, 'shop-art'), h('span', '', (str.items || {})[it.id]), h('strong', '', ctx.money(it.price, def.currency)));
    b.onclick = () => { if (ctx.won) return; chosen.has(it.id) ? chosen.delete(it.id) : chosen.add(it.id); b.classList.toggle('selected', chosen.has(it.id)); b.setAttribute('aria-pressed', String(chosen.has(it.id))); ctx.sfx('tap'); refresh(); ctx.say(''); };
    grid.append(b);
  });
  const pay = h('button', '', str.pay); pay.type = 'button';
  pay.onclick = () => {
    if (ctx.won) return; const t = total();
    if (t > def.budget) return ctx.miss(str.over);
    if (def.items.some(i => i.need && !chosen.has(i.id))) return ctx.miss(str.missing);
    if (def.saveMin && def.budget - t < def.saveMin) return ctx.miss(str.save);
    ctx.sfx('coin'); ctx.say(str.ok); ctx.win();
  };
  body.append(pay); refresh();
}
