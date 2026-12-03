// Choix multiples illustrés. def: { options:[{id, emoji|img|slot, correct?}] }  str: { prompt, options:{id:texte}, correct, incorrect }
import { h } from './util.js';
export default function (body, def, str, ctx) {
  if (str.prompt) body.append(h('p', 'prompt', str.prompt));
  const grid = h('div', 'pic-grid'); body.append(grid);
  def.options.forEach(opt => {
    const b = h('button', 'pic-btn'); b.type = 'button';
    b.append(ctx.vis(opt, 'pic'), h('span', 'pic-label', (str.options || {})[opt.id]));
    b.onclick = () => {
      if (opt.correct) { b.classList.add('right'); ctx.say(str.correct); ctx.win(); }
      else { b.classList.add('wrong'); ctx.miss(str.incorrect); setTimeout(() => b.classList.remove('wrong'), 700); }
    };
    grid.append(b);
  });
}
