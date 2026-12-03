// Jeu de mémoire (paires). def: { pairs:[{id, emoji|img|slot}] }  str: { prompt, pairs:{id:texte}, done }
import { h, shuffle } from './util.js';
export default function (body, def, str, ctx) {
  if (str.prompt) body.append(h('p', 'prompt', str.prompt));
  const grid = h('div', 'mem-grid'); body.append(grid);
  const cards = shuffle(def.pairs.concat(def.pairs)); let open = [], matched = 0, wrong = 0, lock = false;
  cards.forEach(p => {
    const c = h('button', 'mem-card'); c.type = 'button'; c.dataset.pair = p.id; c.setAttribute('aria-label', '?');
    const inner = h('span', 'mem-inner'), back = h('span', 'mem-face mem-back'), front = h('span', 'mem-face mem-front');
    back.append(ctx.slot('cardBack')); front.append(ctx.vis(p)); inner.append(back, front); c.append(inner); grid.append(c);
    c.onclick = () => {
      if (lock || c.classList.contains('flipped') || c.classList.contains('done')) return;
      c.classList.add('flipped'); c.setAttribute('aria-label', (str.pairs || {})[p.id]); ctx.sfx('flip'); open.push(c);
      if (open.length < 2) return; lock = true;
      const [a, b] = open;
      if (a.dataset.pair === b.dataset.pair) {
        a.classList.add('done'); b.classList.add('done'); open = []; lock = false; ctx.sfx('coin');
        if (++matched === def.pairs.length) { ctx.say(str.done || ''); ctx.win({ perfect: def.pairs.length, good: def.pairs.length * 2 }); }
      } else {
        wrong++; ctx.countMiss(); setTimeout(() => { [a, b].forEach(x => { x.classList.remove('flipped'); x.setAttribute('aria-label', '?'); }); open = []; lock = false; }, 800);
      }
    };
  });
}
