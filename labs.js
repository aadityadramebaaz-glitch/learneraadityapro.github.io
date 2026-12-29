import { DB, META } from '../core/data.js';
import { LABS } from './registry.js';
import { esc, i3, $, $$ } from '../core/util.js';
export function render(root) {
  root.innerHTML = `<div class="ptitle">${i3('explore', 64)}<div><span class="kick">Practicals</span><h1>Labs</h1><p>${Object.keys(LABS).length} hands-on simulators — each loads only when you open it.</p></div></div>
  <div class="dsearch" style="margin:0 0 6px">${i3('search', 24)}<input type="search" id="lq" placeholder="Search labs…" aria-label="Search labs"></div><div id="ll"></div>`;
  const draw = q => { $('#ll', root).innerHTML = DB.subjects.map(s => { const L = Object.entries(LABS).filter(([, l]) => l.sid === s.id && (!q || (l.t + ' ' + l.d).toLowerCase().includes(q))); if (!L.length) return ''; return `<h3 class="row nw" style="margin:20px 0 8px">${i3(s.id, 30)} ${esc(s.name)}</h3><div class="ftiles">${L.map(([id, l]) => `<a class="ftile" href="#/lab/${id}" style="--sc:${s.color}">${i3(META[s.id] ? s.id : 'explore', 52)}<b ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(l.t)}</b><small ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(l.d)}</small><span class="pill">Open lab</span></a>`).join('')}</div>`; }).join('') || '<div class="empty">No lab matches.</div>'; };
  $('#lq', root).oninput = e => draw(e.target.value.trim().toLowerCase()); draw('');
}
