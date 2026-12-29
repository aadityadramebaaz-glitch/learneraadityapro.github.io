import { DB, notes } from '../core/data.js';
import { esc, i3, ic, $ } from '../core/util.js';
export async function render(root, [sid]) {
  const s = DB.byId[sid]; const N = await notes(sid); document.documentElement.style.setProperty('--sc', s.color);
  root.innerHTML = `<div class="row noprint" style="margin-top:18px"><a class="crumb" href="#/s/${sid}">${ic('back', 16)} ${esc(s.name)}</a><span class="grow"></span><button class="btn pri" id="pr">${ic('print', 16)} Print / save PDF</button></div>
  <div class="row nw" style="margin:12px 0">${i3('sheet', 48)}<h1>${esc(s.name)} — revision cheat sheet</h1></div>
  <div class="grid g2" ${sid === 'hindi' ? 'lang="hi"' : ''}>${s.chapters.map(c => { const n = N[c.id]; return `<div class="card" style="padding:14px"><h3 style="color:${s.color}">${c.idx + 1}. ${esc(c.t)}</h3>${(c.f || []).length ? c.f.map(f => `<div class="formula" style="font-size:13.5px;padding:6px 10px">${esc(f)}</div>`).join('') : ''}<ul style="margin:6px 0 0;padding-left:18px;font-size:14px">${(n?.cheat || c.pts).slice(0, 5).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`; }).join('')}</div>`;
  $('#pr', root).onclick = () => window.print();
}
