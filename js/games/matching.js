// Association d'images (relier un élément de gauche à celui de droite). Toucher un élément, puis son partenaire.
// def: { pairs:[{id, left:{emoji|img|slot}, right:{emoji|img|slot}}] }  str: { prompt, left:{id:texte}, right:{id:texte}, correct, incorrect, done }
import { h, shuffle } from './util.js';
export default function (body, def, str, ctx) {
  if (str.prompt) body.append(h('p', 'prompt', str.prompt));
  const wrap = h('div', 'match'), L = h('div', 'match-col'), R = h('div', 'match-col'); wrap.append(L, R); body.append(wrap);
  let sel = null, done = 0;
  const mk = (p, side, col) => {
    const b = h('button', 'match-item'); b.type = 'button'; b.dataset.id = p.id; b.setAttribute('aria-pressed', 'false');
    b.append(ctx.vis(p[side], 'match-art'), h('span', '', (str[side] || {})[p.id])); col.append(b);
    b.onclick = () => {
      if (b.classList.contains('matched')) return;
      if (side === 'left') { if (sel) { sel.classList.remove('sel'); sel.setAttribute('aria-pressed', 'false'); } sel = b; b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); ctx.sfx('tap'); return; }
      if (!sel) { ctx.say(str.pickFirst || ''); return; }
      if (sel.dataset.id === b.dataset.id) {
        [sel, b].forEach(x => { x.classList.remove('sel'); x.classList.add('matched'); x.disabled = true; }); sel = null; ctx.sfx('coin'); ctx.say(str.correct || '');
        if (++done === def.pairs.length) { ctx.say(str.done || str.correct || ''); ctx.win(); }
      } else { ctx.miss(str.incorrect); sel.classList.remove('sel'); sel.setAttribute('aria-pressed', 'false'); sel = null; }
    };
  };
  def.pairs.forEach(p => mk(p, 'left', L)); shuffle(def.pairs).forEach(p => mk(p, 'right', R));
}
