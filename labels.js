import { DB } from '../core/data.js';
import { esc, $$ } from '../core/util.js';
import { sfx } from '../core/audio.js';
export async function render(host, subj) {
  const D = await import('../gen/diagrams.js');
  const subs = DB.subjects.filter(s => ['bio', 'phy', 'chem', 'geo'].includes(s.id));
  host.innerHTML = `<div class="grid g2"><div><label class="fld" for="ls">Subject</label><select id="ls">${subs.map(s => `<option value="${s.id}" ${s.id === subj.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div><div><label class="fld" for="lc">Chapter</label><select id="lc"></select></div></div>
  <div class="row" style="margin:12px 0"><b class="grow" id="sc">Say each label aloud, then tap the blank to check.</b><button class="btn sm" id="ra">Reveal all</button><button class="btn sm pri" id="rs">Hide again</button></div><div class="dg test" id="dg"></div>`;
  const ls = host.querySelector('#ls'), lc = host.querySelector('#lc'), dg = host.querySelector('#dg'); let n = 0, tot = 0;
  const fillC = () => { lc.innerHTML = DB.byId[ls.value].chapters.map(c => `<option value="${c.id}">${esc(c.t)}</option>`).join(''); draw(); };
  const score = () => host.querySelector('#sc').textContent = `${n} of ${tot} labels revealed`;
  const draw = () => { const c = DB.byId[ls.value].chapters.find(x => x.id === lc.value); const d = D.chapterDiagram(c); dg.innerHTML = d.svg; tot = $$('text', dg).length; n = 0; score(); };
  dg.onclick = e => { const t = e.target.closest('text'); if (t && !t.classList.contains('rev')) { t.classList.add('rev'); n++; sfx('tap'); score(); } };
  host.querySelector('#ra').onclick = () => { $$('text', dg).forEach(t => t.classList.add('rev')); n = tot; score(); };
  host.querySelector('#rs').onclick = draw; ls.onchange = fillC; lc.onchange = draw; fillC();
}
