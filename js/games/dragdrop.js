// Glisser-déposer (souris, doigt iPhone/iPad, ou clavier : sélectionner puis choisir la zone).
// def: { items:[{id, target, emoji|img|slot}], zones:[{id}] }  str: { prompt, items:{id:texte}, zones:{id:texte}, correct, incorrect, done }
import { h } from './util.js';
export default function (body, def, str, ctx) {
  if (str.prompt) body.append(h('p', 'prompt', str.prompt));
  const tray = h('div', 'dd-tray'), zones = h('div', 'dd-zones'); body.append(tray, zones);
  let placed = 0, selected = null;
  const zoneEls = {};
  def.zones.forEach(z => {
    const el = h('div', 'dd-zone'); el.dataset.zone = z.id; el.tabIndex = 0; el.setAttribute('role', 'button');
    el.append(h('strong', '', (str.zones || {})[z.id]), h('div', 'dd-drop')); zones.append(el); zoneEls[z.id] = el;
    el.onclick = () => { if (selected) drop(selected, el); };
    el.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && selected) { e.preventDefault(); drop(selected, el); } };
  });
  const state = new Map();   // chip -> item
  function drop(chip, zoneEl) {
    const item = state.get(chip); if (!item || chip.classList.contains('placed')) return;
    select(null);
    if (!zoneEl) return;
    if (zoneEl.dataset.zone === item.target) {
      zoneEl.querySelector('.dd-drop').append(chip); chip.classList.add('placed'); chip.tabIndex = -1; ctx.sfx('coin'); ctx.say(str.correct || '');
      if (++placed === def.items.length) { ctx.say(str.done || str.correct || ''); ctx.win(); }
    } else ctx.miss(str.incorrect);
  }
  function select(chip) { if (selected) { selected.classList.remove('sel'); selected.setAttribute('aria-pressed', 'false'); } selected = chip === selected ? null : chip; if (selected) { selected.classList.add('sel'); selected.setAttribute('aria-pressed', 'true'); ctx.sfx('tap'); } }
  def.items.forEach(item => {
    const chip = h('div', 'dd-chip'); chip.tabIndex = 0; chip.setAttribute('role', 'button'); chip.setAttribute('aria-pressed', 'false');
    chip.append(ctx.vis(item, 'chip-art'), h('span', '', (str.items || {})[item.id])); state.set(chip, item);
    let sx = 0, sy = 0, moved = false, pid = null;
    chip.addEventListener('pointerdown', e => { if (chip.classList.contains('placed')) return; pid = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false; chip.setPointerCapture(pid); });
    chip.addEventListener('pointermove', e => {
      if (pid !== e.pointerId) return; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) > 8) { moved = true; chip.classList.add('dragging'); }
      if (moved) chip.style.transform = `translate(${dx}px,${dy}px)`;
    });
    const end = e => {
      if (pid !== e.pointerId) return; pid = null;
      try { chip.releasePointerCapture(e.pointerId); } catch (x) { /* ok */ }
      chip.classList.remove('dragging'); chip.style.transform = '';
      if (e.type === 'pointercancel') return;
      if (moved) { const z = document.elementsFromPoint(e.clientX, e.clientY).find(n => n.dataset && n.dataset.zone && body.contains(n)); drop(chip, z); }
      else select(chip);
    };
    chip.addEventListener('pointerup', end); chip.addEventListener('pointercancel', end);
    chip.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(chip); } };
    tray.append(chip);
  });
}
