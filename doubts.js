// Doubt Board & Study Rooms: write doubts per subject/chapter, ask Buddy AI, mark solved.
// Rooms are local study circles (a shared list you can export/import with friends) — there is no server.
import { DB, META } from '../core/data.js';
import { S, save } from '../core/store.js';
import { esc, i3, ic, $, $$, toast, download, sheet } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { solve, renderMd } from './buddy.js';
let mode = 'auto';
export function render(root) {
  const L = (S.state.doubts = S.state.doubts || []); let filter = 'open';
  const draw = () => {
    const shown = L.filter(d => filter === 'all' || (filter === 'open' ? !d.solved : d.solved));
    root.innerHTML = `<div class="ptitle">${i3('doubt', 64)}<div><span class="kick">Ask · solve · understand</span><h1>Doubt Solver</h1><p>Type any doubt. The free AI mix solves it step by step (or your notes do, offline). Every doubt is saved here.</p></div></div>
    <div class="card glass"><div class="grid g2" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><div><label class="fld" for="ds">Subject</label><select id="ds">${DB.subjects.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div><div><label class="fld" for="dc">Chapter</label><select id="dc"></select></div></div>
      <label class="fld" for="dt" style="margin-top:10px">Your doubt</label><textarea id="dt" rows="3" placeholder="e.g. Why is the image in a plane mirror laterally inverted?"></textarea>
      <div class="row" style="margin-top:10px"><button class="btn pri" id="solve">${i3('ai', 20)} Solve with AI</button><button class="btn" id="add">${ic('plus', 16)} Just save it</button><div class="seg" id="dm"><button data-m="auto" class="on">Smart</button><button data-m="hints">Hints</button><button data-m="notes">Offline</button></div></div></div>
    <div class="row" style="margin:18px 0 10px"><div class="seg" id="fl">${[['open', 'Open'], ['solved', 'Solved'], ['all', 'All']].map(([k, t]) => `<button data-f="${k}" class="${filter === k ? 'on' : ''}">${t} (${k === 'all' ? L.length : L.filter(d => k === 'open' ? !d.solved : d.solved).length})</button>`).join('')}</div><span class="grow"></span><button class="btn sm" id="ex">${ic('download', 14)} Share room file</button><label class="btn sm" style="cursor:pointer">${ic('upload', 14)} Join room file<input type="file" id="im" accept=".json" hidden></label></div>
    <div style="display:grid;gap:10px">${shown.map(d => { const s = DB.byId[d.sid]; const c = s?.chapters.find(x => x.id === d.cid); return `<div class="dcard ${d.solved ? 'solved' : ''}" style="--sc:${s?.color}"><div class="row nw">${i3(d.sid, 30)}<small class="grow muted">${esc(META[d.sid]?.short || '')}${c ? ' · ' + esc(c.t) : ''} · ${new Date(d.at).toLocaleDateString()}${d.by ? ' · from ' + esc(d.by) : ''}</small></div>
      <p style="margin:8px 0;font-weight:600">${esc(d.q)}</p>${d.ans ? `<div class="box tip dans" style="margin:6px 0"><div class="lbl">${esc(d.src || 'Answer')}</div>${renderMd(d.ans)}</div>` : ''}
      <div class="row" style="gap:6px"><button class="btn sm" data-ai="${d.id}">${i3('ai', 20)} ${d.ans ? 'Solve again' : 'Solve with AI'}</button><a class="btn sm" href="#/buddy?q=${encodeURIComponent(d.q)}">${i3('buddy', 20)} Chat</a>${c ? `<a class="btn sm" href="#/c/${c.key}">${i3('notes', 20)} Notes</a>` : ''}<button class="btn sm" data-ans="${d.id}">${ic('pen', 14)} Add answer</button><button class="btn sm ${d.solved ? '' : 'ok'}" data-sol="${d.id}">${d.solved ? 'Reopen' : '✓ Solved'}</button><button class="btn sm ghost" data-del="${d.id}" aria-label="Delete">${ic('trash', 14)}</button></div></div>`; }).join('') || `<div class="empty">${i3('doubt', 72)}<p>${filter === 'open' ? 'No open doubts — great going.' : 'Nothing here yet.'}</p></div>`}</div>
    <p class="tiny" style="margin-top:16px">Study rooms work without internet accounts: “Share room file” saves your doubts as a file you can send to friends; “Join room file” merges theirs into your board.</p>`;
    const ds = $('#ds', root), dc = $('#dc', root); const fillC = () => { dc.innerHTML = '<option value="">Whole subject</option>' + DB.byId[ds.value].chapters.map(c => `<option value="${c.id}">${c.idx + 1}. ${esc(c.t)}</option>`).join(''); }; ds.onchange = fillC; fillC();
    $('#add', root).onclick = () => { const q = $('#dt', root).value.trim(); if (!q) { toast('Write your doubt first'); return; } L.unshift({ id: 'd' + Date.now(), sid: ds.value, cid: dc.value, q, at: Date.now(), solved: false }); save(); sfx('pop'); filter = 'open'; draw(); };
    $$('#fl button', root).forEach(b => b.onclick = () => { filter = b.dataset.f; draw(); });
    $$('#dm button', root).forEach(b => { b.classList.toggle('on', b.dataset.m === mode); b.onclick = () => { mode = b.dataset.m; $$('#dm button', root).forEach(x => x.classList.toggle('on', x === b)); }; });
    const run = async d => { const btn = root.querySelector(`[data-ai="${d.id}"]`); if (btn) { btn.disabled = true; btn.innerHTML = '<span class="typing"><i></i><i></i><i></i></span> Solving…'; }
      const sub = DB.byId[d.sid]?.name || ''; const r = await solve(`${sub ? `[${sub}] ` : ''}${d.q}`, mode); d.ans = r.text; d.src = r.src; d.solved = true; save(); sfx('win'); draw(); };
    $('#solve', root).onclick = () => { const q = $('#dt', root).value.trim(); if (!q) { toast('Write your doubt first'); return; } const d = { id: 'd' + Date.now(), sid: ds.value, cid: dc.value, q, at: Date.now(), solved: false }; L.unshift(d); save(); filter = 'all'; draw(); run(d); };
    root.querySelectorAll('[data-ai]').forEach(b => b.onclick = e => { e.stopPropagation(); const d = L.find(x => x.id === b.dataset.ai); if (d) run(d); });
    root.onclick = e => { const g = a => e.target.closest('[data-' + a + ']')?.dataset[a]; let id;
      if ((id = g('sol'))) { const d = L.find(x => x.id === id); d.solved = !d.solved; save(); sfx(d.solved ? 'win' : 'tap'); draw(); }
      if ((id = g('del'))) { S.state.doubts = L.filter(x => x.id !== id); L.length = 0; L.push(...S.state.doubts); S.state.doubts = L; save(); draw(); }
      if ((id = g('ans'))) { const d = L.find(x => x.id === id); { const sh = sheet('Add answer', `<textarea id="an" rows="4">${esc(d.ans || '')}</textarea><div class="row" style="margin-top:10px"><button class="btn pri" id="ok">Save</button></div>`, { icon: 'doubt' }); $('#ok', sh.el).onclick = () => { d.ans = $('#an', sh.el).value.trim(); save(); sh.close(); draw(); }; } }
    };
    $('#ex', root).onclick = () => download('learners-pro-doubt-room.json', JSON.stringify({ app: 'learners-pro', kind: 'doubts', doubts: L }, null, 1));
    $('#im', root).onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); let n = 0; (j.doubts || []).forEach(d => { if (d.q && !L.some(x => x.q === d.q)) { L.push({ ...d, id: 'd' + Date.now() + n, by: d.by || 'room' }); n++; } }); save(); toast(`${n} doubts joined from the room file`, 'ok'); draw(); } catch (x) { toast('That file is not a room file', 'bad'); } };
  };
  draw();
}
