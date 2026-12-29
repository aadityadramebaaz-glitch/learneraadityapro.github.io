// Quick Reference: every formula, definition and must-know fact, searchable in one place.
import { DB, META, notes } from '../core/data.js';
import { esc, i3, $, $$, cover } from '../core/util.js';
import { sfx } from '../core/audio.js';
export function render(root) {
  let sid = 'phy', mode = 'f', q = '';
  root.innerHTML = `<div class="ptitle">${i3('quickref', 64)}<div><span class="kick">Fast lookup</span><h1>Quick Reference</h1><p>Formulas, definitions and key facts for every chapter.</p></div></div>
  <div class="dsearch" style="margin:0 0 12px">${i3('search', 24)}<input type="search" id="qq" placeholder="Search formulas, terms, facts…" aria-label="Search quick reference"></div>
  <div class="orbs spines" id="orbs">${DB.subjects.map(s => `<button class="orbbtn" data-s="${s.id}" style="--sc:${s.color}"><span class="sp-art">${cover(s.id)}</span><span class="sp-ic">${i3(s.id, 44)}</span><span class="sp-t" ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(META[s.id].short)}</span></button>`).join('')}</div>
  <div class="seg" id="md" style="margin:14px 0"><button data-m="f" class="on">Formulas</button><button data-m="d">Definitions</button><button data-m="k">Key facts</button></div><div id="qr"></div>`;
  const out = $('#qr', root);
  const draw = async () => {
    const s = DB.byId[sid]; $$('#orbs .orbbtn', root).forEach(b => b.classList.toggle('on', b.dataset.s === sid)); $$('#md button', root).forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    const N = mode === 'f' ? null : await notes(sid).catch(() => ({})); const ql = q.toLowerCase(), hi = sid === 'hindi' ? 'lang="hi"' : '';
    const blocks = s.chapters.map(c => {
      let items = [];
      if (mode === 'f') items = [...(c.f || []), ...((N?.[c.id]?.subs || []).flatMap(x => x.eq || []))].map(f => `<div class="formula">${esc(f)}</div>`);
      if (mode === 'd') items = (N?.[c.id]?.subs || []).flatMap(x => x.defs || []).map(d => `<div><b>${esc(d[0])}</b> — ${esc(d[1])}</div>`);
      if (mode === 'k') items = (N?.[c.id]?.cheat || c.pts || []).map(x => `<div>• ${esc(x)}</div>`);
      if (ql) items = items.filter(x => x.toLowerCase().includes(ql) || c.t.toLowerCase().includes(ql));
      if (!items.length) return '';
      return `<div class="qr" style="--sc:${s.color};border-left:4px solid ${s.color}"><a href="#/c/${c.key}" style="text-decoration:none;color:inherit"><b ${hi}>${esc(c.t)}</b></a><div style="display:grid;gap:6px;margin-top:6px;font-size:14px" ${hi}>${items.slice(0, 40).join('')}</div></div>`;
    }).join('');
    out.innerHTML = blocks ? `<div class="qrgrid">${blocks}</div>` : `<div class="empty">${i3('quickref', 72)}<p>Nothing here${q ? ` for “${esc(q)}”` : ''} — try another subject or tab.</p></div>`;
  };
  $$('#orbs .orbbtn', root).forEach(b => b.onclick = () => { sid = b.dataset.s; sfx('pop'); draw(); });
  $$('#md button', root).forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
  let t; $('#qq', root).oninput = e => { clearTimeout(t); t = setTimeout(() => { q = e.target.value.trim(); draw(); }, 140); };
  draw();
}
