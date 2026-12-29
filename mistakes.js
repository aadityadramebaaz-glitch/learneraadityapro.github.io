import { DB, TAGS, srsAdd } from '../core/data.js';
import { S, save } from '../core/store.js';
import { esc, i3, ic, $, $$, toast } from '../core/util.js';
import { sfx } from '../core/audio.js';
export function render(root) {
  let fs = '', ft = '', open = true;
  root.innerHTML = `<div class="section" style="margin-top:24px"><div class="hd"><div><h1>Mistake log</h1><p>Every wrong answer from anywhere in the app — quizzes, tests, games, labs and Buddy — lands here automatically. Tag why it happened, retry it, and mark it fixed.</p></div></div>
  <div class="card glass" id="stats"></div>
  <div class="row" style="margin:16px 0 8px"><div class="seg" id="fo"><button class="on" data-o="1">To fix</button><button data-o="0">Fixed</button></div></div>
  <div class="chips" id="fsub"><button class="chip on" data-s="">All subjects</button>${DB.subjects.map(s => `<button class="chip" data-s="${s.id}">${esc(s.name)}</button>`).join('')}</div>
  <div class="chips" id="ftag"><button class="chip on" data-t="">All reasons</button>${TAGS.map(t => `<button class="chip" data-t="${t}">${t}</button>`).join('')}<button class="chip" data-t="-">Untagged</button></div>
  <div class="stack" id="ml" style="margin-top:8px"></div></div>`;
  const stats = () => { const L = S.state.mistakes.filter(m => !m.fixed); const cnt = TAGS.map(t => [t, L.filter(m => m.tag === t).length]); const max = Math.max(1, ...cnt.map(x => x[1]));
    $('#stats', root).innerHTML = `<div class="row nw">${i3('mist', 56)}<div class="grow"><h3>${L.length} open · ${S.state.mistakes.length - L.length} fixed</h3><div class="stack" style="margin-top:8px">${cnt.map(([t, n]) => `<div class="row nw" style="gap:10px"><span class="tiny" style="width:130px">${t}</span><div class="bar grow" style="--sc:var(--b2)"><i style="width:${n / max * 100}%"></i></div><b class="tiny">${n}</b></div>`).join('')}</div></div></div>`; };
  const draw = () => {
    const L = S.state.mistakes.filter(m => (!!m.fixed) !== open && (!fs || m.s === fs) && (!ft || (ft === '-' ? !m.tag : m.tag === ft)));
    $('#ml', root).innerHTML = L.length ? L.slice(0, 80).map(m => { const s = DB.byId[m.s]; const ch = DB.chapters.find(c => c.key === m.key);
      return `<div class="card" style="--sc:${s?.color};padding:16px" data-id="${m.id}"><div class="row"><span class="tag">${esc(s?.name || '')}</span><a class="tiny" href="#/c/${m.key}">${esc(ch?.t || '')}</a><span class="grow"></span>${m.times > 1 ? `<span class="tag weak">missed ${m.times}×</span>` : ''}</div>
      <p style="margin:8px 0;font-weight:700">${esc(m.q)}</p>${m.src ? `<span class="tag tiny">${esc(m.src)}</span>` : ''}${(m.o || []).length ? '' : `<details class="tiny"><summary>Show correct answer</summary><p>${esc(m.ans || '')}</p></details>`}<div class="retry">${(m.o || []).map((o, k) => `<button class="opt" data-k="${k}"><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="chips" style="margin-top:8px">${TAGS.map(t => `<button class="chip ${m.tag === t ? 'on' : ''}" data-tag="${t}">${t}</button>`).join('')}</div>
      <div class="row" style="margin-top:6px"><button class="btn sm" data-fix>${ic('check', 15)} ${m.fixed ? 'Reopen' : 'Mark fixed'}</button><button class="btn sm ghost" data-card>${i3('cards', 20)} Flashcard</button><button class="btn sm ghost" data-del>${ic('trash', 15)}</button></div></div>`; }).join('') : `<div class="empty">${i3('check', 84)}<p>${open ? 'Nothing to fix here. Take a quiz and any misses will land here.' : 'No fixed mistakes yet.'}</p></div>`;
    stats();
  };
  root.addEventListener('click', e => {
    const card = e.target.closest('[data-id]'); const m = card && S.state.mistakes.find(x => x.id === card.dataset.id);
    const t = e.target.closest('[data-tag]'); if (t && m) { m.tag = m.tag === t.dataset.tag ? '' : t.dataset.tag; save(); draw(); return; }
    const o = e.target.closest('.retry .opt'); if (o && m) { const k = +o.dataset.k; $$('.retry .opt', card).forEach((b, j) => { b.disabled = true; b.classList.toggle('right', j === m.a); b.classList.toggle('wrong', j === k && k !== m.a); });
      sfx(k === m.a ? 'ok' : 'bad'); if (k === m.a) { toast('Correct — marked as fixed', 'ok'); setTimeout(() => { m.fixed = true; save(); draw(); }, 900); } else if (m.x) card.querySelector('.retry').insertAdjacentHTML('beforeend', `<div class="explain">${esc(m.x)}</div>`); return; }
    if (e.target.closest('[data-fix]') && m) { m.fixed = !m.fixed; save(); draw(); }
    if (e.target.closest('[data-del]') && m) { S.state.mistakes = S.state.mistakes.filter(x => x !== m); save(); draw(); }
    if (e.target.closest('[data-card]') && m) { srsAdd('mk' + m.id, { f: m.q, b: (m.o?.[m.a] ?? m.ans ?? '') + (m.x ? ' — ' + m.x : ''), ch: m.key }); toast('Added to flashcards', 'ok'); }
    const fo = e.target.closest('#fo button'); if (fo) { $$('#fo button', root).forEach(z => z.classList.toggle('on', z === fo)); open = fo.dataset.o === '1'; draw(); }
    const sc = e.target.closest('#fsub .chip'); if (sc) { $$('#fsub .chip', root).forEach(z => z.classList.toggle('on', z === sc)); fs = sc.dataset.s; draw(); }
    const tc = e.target.closest('#ftag .chip'); if (tc) { $$('#ftag .chip', root).forEach(z => z.classList.toggle('on', z === tc)); ft = tc.dataset.t; draw(); }
  });
  draw();
}
