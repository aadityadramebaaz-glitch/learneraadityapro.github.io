// Mistake Diary: a reflective journal — what went wrong, why, and the fix. Separate from the auto Mistake Notebook.
import { DB, META } from '../core/data.js';
import { S, save } from '../core/store.js';
import { esc, i3, ic, $, $$, toast } from '../core/util.js';
import { sfx } from '../core/audio.js';
const MOODS = [['😤', 'Silly slip'], ['🤔', 'Concept gap'], ['⏱️', 'Time pressure'], ['📖', 'Did not revise'], ['🧮', 'Calculation']];
export function render(root) {
  const L = (S.state.diary = S.state.diary || []); let fs = '', mood = 0;
  const draw = () => {
    const shown = L.filter(d => !fs || d.sid === fs);
    root.innerHTML = `<div class="ptitle">${i3('mist', 64)}<div><span class="kick">Learn from every slip</span><h1>Mistake Diary</h1><p>Write what went wrong, why, and how you will fix it. Auto-saved wrong answers live in the <a href="#/mistakes">Mistake Notebook</a>.</p></div></div>
    <div class="card glass"><div class="grid g2" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><div><label class="fld" for="ds">Subject</label><select id="ds">${DB.subjects.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div><div><label class="fld">Type of mistake</label><div class="row" id="md" style="gap:6px">${MOODS.map(([e, t], i) => `<button class="chip ${mood === i ? 'on' : ''}" data-m="${i}" title="${t}">${e} ${t}</button>`).join('')}</div></div></div>
      <label class="fld" for="w1" style="margin-top:10px">What went wrong?</label><input id="w1" placeholder="e.g. Wrote unit of moment as N/m">
      <label class="fld" for="w2" style="margin-top:10px">Why did it happen?</label><input id="w2" placeholder="e.g. Mixed it up with spring constant">
      <label class="fld" for="w3" style="margin-top:10px">My fix / rule to remember</label><input id="w3" placeholder="e.g. Moment = F × d → N m (multiply → multiply units)">
      <div class="row" style="margin-top:12px"><button class="btn pri" id="add">${ic('plus', 16)} Add to diary</button></div></div>
    <div class="row" style="margin:18px 0 10px"><select id="fs" style="max-width:240px" aria-label="Filter by subject"><option value="">All subjects (${L.length})</option>${DB.subjects.map(s => `<option value="${s.id}" ${fs === s.id ? 'selected' : ''}>${esc(s.name)} (${L.filter(d => d.sid === s.id).length})</option>`).join('')}</select></div>
    <div style="display:grid;gap:10px">${shown.map(d => { const s = DB.byId[d.sid]; return `<div class="dcard" style="--sc:${s?.color}"><div class="row nw">${i3(d.sid, 30)}<small class="grow muted">${esc(META[d.sid]?.short || '')} · ${MOODS[d.mood]?.join(' ') || ''} · ${new Date(d.at).toLocaleDateString()}</small><button class="btn sm ghost" data-del="${d.id}" aria-label="Delete entry">${ic('trash', 14)}</button></div>
      <p style="margin:8px 0 4px"><b>What:</b> ${esc(d.what)}</p>${d.why ? `<p style="margin:4px 0"><b>Why:</b> ${esc(d.why)}</p>` : ''}${d.fix ? `<div class="box tip" style="margin-top:6px"><div class="lbl">My fix</div>${esc(d.fix)}</div>` : ''}</div>`; }).join('') || `<div class="empty">${i3('mist', 72)}<p>Your diary is empty. Every mistake written down is a mark saved in the board exam.</p></div>`}</div>`;
    $$('#md .chip', root).forEach(b => b.onclick = () => { mood = +b.dataset.m; $$('#md .chip', root).forEach(z => z.classList.toggle('on', z === b)); });
    $('#add', root).onclick = () => { const what = $('#w1', root).value.trim(); if (!what) { toast('Write what went wrong first'); return; } L.unshift({ id: 'm' + Date.now(), at: Date.now(), sid: $('#ds', root).value, what, why: $('#w2', root).value.trim(), fix: $('#w3', root).value.trim(), mood }); save(); sfx('pop'); toast('Added to your diary', 'ok'); draw(); };
    $('#fs', root).onchange = e => { fs = e.target.value; draw(); };
    $$('[data-del]', root).forEach(b => b.onclick = () => { const i = L.findIndex(x => x.id === b.dataset.del); if (i >= 0) L.splice(i, 1); save(); draw(); });
  };
  draw();
}
