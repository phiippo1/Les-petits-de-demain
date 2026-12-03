// Bouton qui révèle un message (découvrir une pièce, recevoir un badge). def: {}  str: { button, feedback }
import { h } from './util.js';
export default function (body, def, str, ctx) {
  const b = h('button', '', str.button); b.type = 'button';
  b.onclick = () => { ctx.sfx('success'); ctx.say(str.feedback); ctx.win(); };
  body.append(b);
}
