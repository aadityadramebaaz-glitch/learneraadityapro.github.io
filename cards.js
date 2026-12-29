import { DB, qbank, srsAdd, srsDue, srsGrade, chap } from '../core/data.js';
import { S } from '../core/store.js';
import { esc, i3, ic, $, toast, shuffle } from '../core/util.js';
import { sfx } from '../core/audio.js';
export async function render(root, [sid]) {
  if (sid && DB.byId[sid]) {
    const qb = await qbank(sid); let n = 0;
    for (const [cid, subs] of Object.entries(qb)) for (const [si, pk] of Object.entries(subs)) (pk.c || []).forEach((x, k) => { if (srsAdd(`${sid}/${cid}#c${si}.${k}`, { f: x.f, b: x.b, ch: sid + '/' + cid })) n++; });
    toast(n ? `${n} ${DB.byId[sid].name} cards added to your deck` : 'This subject is already in your deck', 'ok');
  }
  let q = shuffle(srsDue()).filter(([, c]) => !sid || c.ch?.startsWith(sid + '/')).slice(0, 40); let i = 0, done = 0;
  const draw = () => {
    if (i >= q.length) { root.innerHTML = `<div class="empty fadein" style="margin-top:40px">${i3(done ? 'trophy' : 'check', 96)}<h2>${done ? `Session done — ${done} cards reviewed` : 'No cards due right now'}</h2><p class="muted">${Object.keys(S.state.srs).length} cards in your deck. Come back tomorrow, or add a subject deck.</p><div class="row" style="justify-content:center"><a class="btn pri" href="#/revise">Revise hub</a></div></div>`; if (done) sfx('win'); return; }
    const [id, c] = q[i]; const ch = c.ch && chap(c.ch); const s = ch && DB.byId[ch.sid];
    root.innerHTML = `<div style="max-width:680px;margin:24px auto 0;--sc:${s?.color || 'var(--b2)'}"><div class="row"><h1 class="grow">Flashcards</h1><span class="tiny">${i + 1} / ${q.length}</span></div>
      <p class="tiny">${s ? esc(s.name) + ' · ' + esc(ch.t) : ''}</p>
      <div class="flip" id="fl" tabindex="0" role="button" aria-label="Show answer"><div class="in"><div class="f">${esc(c.f)}</div><div class="b">${esc(c.b)}</div></div></div>
      <div id="gr" style="margin-top:16px"><button class="btn pri" style="width:100%" id="show">Show answer</button></div></div>`;
    const fl = $('#fl', root); const reveal = () => { fl.classList.add('on'); sfx('flip');
      $('#gr', root).innerHTML = `<div class="grid g4" style="grid-template-columns:repeat(4,1fr)">${[['Again', 'bad', '<1 day'], ['Hard', '', '~' + Math.max(1, Math.round((c.i || 1) * .8)) + 'd'], ['Good', 'pri', '~' + Math.max(1, c.r ? Math.round((c.i || 1) * c.e) : 1) + 'd'], ['Easy', 'ok', '~' + Math.max(3, Math.round((c.i || 2) * c.e * 1.3)) + 'd']].map(([t, k, d], g) => `<button class="btn ${k}" data-g="${g}" style="flex-direction:column;height:60px;gap:2px">${t}<small style="font-weight:500;opacity:.8">${d}</small></button>`).join('')}</div>`;
      root.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { srsGrade(id, +b.dataset.g); done++; i++; draw(); }); };
    fl.onclick = reveal; $('#show', root).onclick = reveal; fl.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal(); } };
  };
  draw();
}
