// Choix multiples (texte). def: { options:[{id, correct?}] }  str: { options:{id:texte}, correct, incorrect, feedback:{id:texte} }
import { h } from './util.js';
export default function (body, def, str, ctx) {
  const row = h('div', 'options'); body.append(row);
  def.options.forEach(opt => {
    const b = h('button', '', (str.options || {})[opt.id]); b.type = 'button';
    b.onclick = () => {
      const specific = str.feedback && str.feedback[opt.id];
      const msg = specific !== undefined ? specific : (opt.correct ? str.correct : str.incorrect);
      if (opt.correct) { ctx.say(msg); ctx.win(); } else ctx.miss(msg);
    };
    row.append(b);
  });
}
