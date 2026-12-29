// Achievements page: themed 3D badges with progress rings.
import { list } from '../core/achieve.js';
import { esc, i3 } from '../core/util.js';
export function badges(items, cls = '') {
  return `<div class="achs ${cls}">${items.map((a, i) => `<div class="ach ${a.done ? 'done' : 'lock'}" style="--p:${Math.round(a.p * 100)};--i:${i}" title="${esc(a.d)}">
    <span class="ach-ring"><span class="ach-ic">${i3(a.icon, 72)}</span>${a.done ? '<i class="ach-ok"></i>' : ''}</span><b>${esc(a.t)}</b><small>${a.done ? 'Unlocked' : esc(a.d)}</small>${a.done ? '' : `<span class="ach-bar"><i></i></span>`}</div>`).join('')}</div>`;
}
export function render(root) {
  const L = list(), n = L.filter(a => a.done).length;
  root.innerHTML = `<div class="ptitle">${i3('achieve', 72)}<div><span class="kick">Your trophy room</span><h1>Achievements</h1><p>${n} of ${L.length} unlocked. Every badge changes with your theme.</p></div></div>
    <div class="ach-sum card glass"><div class="ach-meter" style="--p:${Math.round(n / L.length * 100)}"><b>${n}</b><small>/ ${L.length}</small></div><div><b>Keep going</b><p class="tiny">Badges unlock on their own as you read, practise, play and fix mistakes.</p></div></div>
    <h2 class="sh2">Unlocked</h2>${n ? badges(L.filter(a => a.done)) : '<p class="tiny">Answer your first question to unlock the first badge.</p>'}
    <h2 class="sh2">Up next</h2>${badges(L.filter(a => !a.done).sort((a, b) => b.p - a.p))}`;
}
