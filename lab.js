import { DB } from '../core/data.js';
import { LABS } from './registry.js';
import { esc, i3, ic } from '../core/util.js';
export async function render(root, [id]) {
  const L = LABS[id]; if (!L) { root.innerHTML = `<div class="empty">${i3('warn', 80)}<h2>Lab not found</h2><a class="btn" href="#/labs">All labs</a></div>`; return; }
  const s = DB.byId[L.sid]; document.documentElement.dataset.s = s.id;
  root.innerHTML = `<div style="--sc:${s.color};margin-top:18px"><a class="crumb" href="#/labs">${ic('back', 16)} Labs</a><div class="row nw" style="margin:8px 0 14px"><span class="labcard" style="padding:0;border:0;background:none;box-shadow:none"><span class="ico">${ic(L.ic, 22)}</span></span><div class="grow"><h1>${esc(L.t)}</h1><p class="muted" style="margin:0">${esc(s.name)} · ${esc(L.d)}</p></div></div><div id="labhost" class="lab" ${s.id === 'hindi' ? 'lang="hi"' : ''}></div></div>`;
  const m = await import(`../labs/${id}.js`);
  return m.render(root.querySelector('#labhost'), s);
}
