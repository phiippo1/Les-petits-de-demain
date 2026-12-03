// Additionner des pièces pour atteindre un montant (valeurs en cents). def: { target, currency, items:[{id,value}] }  str: { items:{id:texte}, feedback:{exact,low,high} }
import { h } from './util.js';
export default function (body, def, str, ctx) {
  const picked = new Set(), row = h('div', 'options'); body.append(row);
  def.items.forEach(item => {
    const b = h('button', '', (str.items || {})[item.id]); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      picked.has(item.id) ? picked.delete(item.id) : picked.add(item.id);
      b.classList.toggle('selected', picked.has(item.id)); b.setAttribute('aria-pressed', String(picked.has(item.id)));
      ctx.sfx('coin');
      const total = def.items.filter(i => picked.has(i.id)).reduce((a, i) => a + i.value, 0);
      const key = total === def.target ? 'exact' : (total < def.target ? 'low' : 'high');
      ctx.say(ctx.money(total, def.currency) + ' — ' + str.feedback[key]);
      if (key === 'exact') ctx.win(); else if (key === 'high') ctx.countMiss();
    };
    row.append(b);
  });
}
