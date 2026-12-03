// Recherche d'objets cachés. Les positions (x, y en % de la scène) sont dans book.json : l'illustrateur peut les ajuster.
// def: { scene:{img?}, objects:[{id, x, y, size?, emoji|img|slot}], decoys:[{x,y,size?,emoji|img}] }  str: { prompt, objects:{id:texte}, found, hint }
import { h } from './util.js';
import { bump } from '../fx.js';
export default function (body, def, str, ctx) {
  if (str.prompt) body.append(h('p', 'prompt', str.prompt));
  const scene = h('div', 'scene'); if (def.scene && def.scene.img) scene.style.backgroundImage = `url("${ctx.url(def.scene.img)}")`; else scene.classList.add('scene-default');
  const list = h('ul', 'find-list'); let found = 0, empty = 0; const btns = {}, items = {};
  (def.decoys || []).forEach(d => { const s = h('span', 'decoy'); s.style.left = d.x + '%'; s.style.top = d.y + '%'; s.style.setProperty('--s', d.size || 1); s.append(ctx.vis(d)); s.setAttribute('aria-hidden', 'true'); scene.append(s); });
  def.objects.forEach(o => {
    const b = h('button', 'hid'); b.type = 'button'; b.style.left = o.x + '%'; b.style.top = o.y + '%'; b.style.setProperty('--s', o.size || 1);
    b.setAttribute('aria-label', (str.objects || {})[o.id]); b.append(ctx.vis(o)); btns[o.id] = b;
    const li = h('li', '', (str.objects || {})[o.id]); items[o.id] = li; list.append(li);
    b.onclick = e => {
      e.stopPropagation(); if (b.classList.contains('found')) return;
      b.classList.add('found'); li.classList.add('done'); li.prepend(ctx.slot('check', 'tick')); ctx.sfx('coin'); bump(b);
      ctx.say((str.found || '') ); if (++found === def.objects.length) ctx.win();
    };
    scene.append(b);
  });
  scene.onclick = () => {   // toucher à côté : tous les 4 essais, un indice (compte comme une erreur)
    if (ctx.won) return; if (++empty % 4 === 0) {
      const next = def.objects.find(o => !btns[o.id].classList.contains('found'));
      if (next) { btns[next.id].classList.add('hint'); setTimeout(() => btns[next.id].classList.remove('hint'), 1800); ctx.miss(str.hint); }
    }
  };
  body.append(scene, list);
}
