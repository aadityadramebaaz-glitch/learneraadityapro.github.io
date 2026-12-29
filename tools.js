// Study-tool libraries: Flowcharts & mind maps, 3D models, Diagrams, PDF library.
// Each has a subject picker, a built-in search across chapters and topics, and opens the exact tool.
import { DB, META } from '../core/data.js';
import { S } from '../core/store.js';
import { esc, i3, ci, ic, $, $$, cover } from '../core/util.js';
import { sfx } from '../core/audio.js';
const K = {
  mindmaps: { t: 'Flowcharts & Mind Maps', icon: 'mindmap', kick: 'See how ideas connect', d: 'Every chapter as a glowing mind map and a step-by-step flowchart.', tab: 'flow', btn: 'Open map' },
  models: { t: '3D Models', icon: 'models3d', kick: 'Rotate · slice · X-ray', d: 'Interactive 3D models for every chapter. Drag to rotate, pinch to zoom.', tab: '3d', btn: 'Open 3D' },
  diagrams: { t: 'Diagrams', icon: 'diagram', kick: 'Exam-ready drawings', d: 'Shaded, exam-pencil and hide-the-labels test modes for every chapter.', tab: 'diagram', btn: 'Open diagrams' },
  pdf: { t: 'PDF Library', icon: 'pdfs', kick: 'Books, papers & guides', d: 'Pick a subject and chapter, then search Scribd for books, notes and papers — every link goes straight to a Scribd search.', tab: '', btn: 'Find PDFs' },
};
const pdfUrl = q => `https://www.scribd.com/search?query=${encodeURIComponent(q + ' ICSE PDF book class 10')}`;
const PAPERS = [['book', 'Textbook', 'textbook'], ['exam', 'Specimen paper', 'specimen question paper 2027'], ['clip', 'Past papers', 'previous year question paper'], ['check', 'Solved samples', 'solved sample paper'], ['notes', 'Revision notes', 'revision notes'], ['formula', 'Formula & key points', 'important questions key points']];

export function render(root, [kind]) {
  const k = K[kind]; let sid = S.state.prefs['tool_' + kind] || '', q = '';
  root.innerHTML = `<div class="ptitle">${i3(k.icon, 64)}<div><span class="kick">${k.kick}</span><h1>${k.t}</h1><p>${k.d}</p></div></div>
  <div class="dsearch" style="margin:0 0 12px">${i3('search', 24)}<input type="search" id="tq" placeholder="Search a chapter or topic…" aria-label="Search chapters and topics" autocomplete="off"></div>
  <div class="orbs spines" id="orbs"><button class="orbbtn ${!sid ? 'on' : ''}" data-s="" style="--sc:#8B6CFF"><span class="sp-art all"></span><span class="sp-ic">${i3('subjects', 44)}</span><span class="sp-t">All</span></button>${DB.subjects.map(s => `<button class="orbbtn ${sid === s.id ? 'on' : ''}" data-s="${s.id}" style="--sc:${s.color}"><span class="sp-art">${cover(s.id)}</span><span class="sp-ic">${i3(s.id, 44)}</span><span class="sp-t" ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(META[s.id].short)}</span></button>`).join('')}</div>
  <div id="tl" style="margin-top:16px"></div>`;
  const list = $('#tl', root);
  const draw = () => {
    const ql = q.toLowerCase(); const subs = DB.subjects.filter(s => !sid || s.id === sid);
    let html = '';
    if (kind === 'pdf' && sid && !q) { const s = DB.byId[sid];
      html += `<section class="scb" style="--sc:${s.color}"><div class="scb-h">${i3('scribd', 54)}<div><span class="kick">Scribd search</span><h3 ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(s.name)} — whole subject</h3></div></div><div class="scb-grid">${PAPERS.map(([icn, t, p], i) => `<a class="scb-it" style="--i:${i}" target="_blank" rel="noopener noreferrer" href="${pdfUrl(s.name + ' ' + p)}">${i3(icn, 38)}<b>${t}</b><small>on Scribd ↗</small></a>`).join('')}</div></section>`; }
    subs.forEach(s => {
      const rows = s.chapters.map(c => { const tm = (c.sub || []).map((t, i) => [t[0], i]).filter(([n]) => !ql || n.toLowerCase().includes(ql)); const cm = !ql || c.t.toLowerCase().includes(ql); if (!cm && !tm.length) return ''; return { c, tm: ql ? tm : [] }; }).filter(Boolean);
      if (!rows.length) return;
      html += `<h3 class="row nw" style="margin:18px 0 8px">${i3(s.id, 30)} <span ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(s.name)}</span></h3><div class="ftiles">${rows.map(({ c, tm }) => kind === 'pdf'
        ? `<div class="ftile" style="--sc:${s.color}">${i3('pdfs', 46)}<b ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(c.t)}</b><small>${c.sub.length} topics</small><div class="row" style="gap:6px;margin-top:6px"><a class="btn sm" target="_blank" rel="noopener noreferrer" href="${pdfUrl(s.name + ' ' + c.t + ' notes')}">${i3('scribd', 18)} Notes ↗</a><a class="btn sm" target="_blank" rel="noopener noreferrer" href="${pdfUrl(s.name + ' ' + c.t + ' questions')}">${i3('scribd', 18)} Questions ↗</a></div>${tm.map(([n]) => `<a class="tiny" target="_blank" rel="noopener noreferrer" href="${pdfUrl(s.name + ' ' + n)}">↗ ${esc(n)}</a>`).join('')}</div>`
        : `<a class="ftile" href="#/${kind}/${c.key}" style="--sc:${s.color}">${ci(c.key, 52)}<b ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(c.t)}</b><small>${tm.length ? 'Matches: ' + tm.map(([n]) => esc(n)).join(', ') : c.sub.length + ' topics'}</small><span class="pill">${k.btn}</span></a>`).join('')}</div>`;
    });
    list.innerHTML = html || `<div class="empty">${i3('search', 72)}<p>Nothing matches “${esc(q)}”.</p></div>`;
  };
  $$('#orbs .orbbtn', root).forEach(b => b.onclick = () => { sid = b.dataset.s; S.state.prefs['tool_' + kind] = sid; $$('#orbs .orbbtn', root).forEach(z => z.classList.toggle('on', z === b)); sfx('pop'); draw(); });
  let tmr; $('#tq', root).oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => { q = e.target.value.trim(); draw(); }, 120); };
  draw();
}
