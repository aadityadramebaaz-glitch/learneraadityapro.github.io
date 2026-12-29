// Practice: Step 1 pick a subject → Step 2 pick chapter & topic → MCQs for that topic only.
// Practicals (that subject's labs), blurt tests, flashcards and the mistake log sit alongside.
import { DB, META, qbank, mastery } from '../core/data.js';
import { S } from '../core/store.js';
import { esc, i3, ic, $, $$, shuffle, cover } from '../core/util.js';
import { LABS } from './registry.js';
import { pool, runQuiz, QTYPE } from './quizrun.js';
import { sfx } from '../core/audio.js';

export async function render(root, _, params) {
  let sid = params.s && DB.byId[params.s] ? params.s : (S.state.prefs.lastPracticeSid || DB.subjects[0].id), cid = params.c || '', sub = params.sub ?? '';
  const open = S.state.mistakes.filter(m => !m.fixed).length;
  root.innerHTML = `<div class="ptitle">${i3('practice', 64)}<div><span class="kick">MCQs per topic · practicals</span><h1>Practice</h1><p>Choose a subject, then a chapter and topic. Every question comes with an explanation.</p></div></div>
  <div class="step">Step 1 · Pick a subject</div><div class="orbs spines" id="orbs">${DB.subjects.map(s => `<button class="orbbtn" data-s="${s.id}" style="--sc:${s.color}"><span class="sp-art">${cover(s.id)}</span><span class="sp-ic">${i3(s.id, 44)}</span><span class="sp-t" ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(META[s.id].short)}</span></button>`).join('')}</div>
  <div id="body"></div>
`;
  const body = $('#body', root);

  async function drawSubject() {
    const s = DB.byId[sid]; S.state.prefs.lastPracticeSid = sid;
    document.documentElement.style.setProperty('--sc', s.color);
    $$('#orbs .orbbtn', root).forEach(b => b.classList.toggle('on', b.dataset.s === sid));
    const qb = await qbank(sid).catch(() => ({}));
    const count = (c, i) => (qb[c]?.[i]?.q || []).length, chCount = c => Object.values(qb[c] || {}).reduce((a, p) => a + (p.q || []).length, 0);
    if (!cid || !s.chapters.some(c => c.id === cid)) cid = s.chapters[0].id;
    const c = s.chapters.find(x => x.id === cid); const hindi = sid === 'hindi';
    const labs = Object.entries(LABS).filter(([, l]) => l.sid === sid || (sid === 'lit' && l.sid === 'engl' && /Writing/.test(l.t)));
    body.innerHTML = `<div class="step">Step 2 · Chapter & topic</div>
      <div class="card glass" style="--sc:${s.color}">
        <label class="tiny" for="chs">Chapter</label>
        <select id="chs" ${hindi ? 'lang="hi"' : ''}>${s.chapters.map(x => `<option value="${x.id}" ${x.id === cid ? 'selected' : ''}>${x.idx + 1}. ${esc(x.t)} (${chCount(x.id)} Qs · ${mastery(x.key).label})</option>`).join('')}</select>
        <div class="tiny" style="margin:12px 0 6px">Topic</div>
        <div class="chips" id="tps"><button class="chip ${sub === '' ? 'on' : ''}" data-i="">Whole chapter · ${chCount(cid)}</button>${c.sub.map((t, i) => `<button class="chip ${String(i) === String(sub) ? 'on' : ''}" data-i="${i}" ${hindi ? 'lang="hi"' : ''}>${esc(t[0])} · ${count(cid, i)}</button>`).join('')}</div>
        <div class="row" style="margin-top:12px"><div class="seg" id="qt"><button class="on" data-t="">All types</button>${Object.entries(QTYPE).map(([k, v]) => `<button data-t="${k}">${v}</button>`).join('')}</div>
          <span class="grow"></span><button class="btn pri" id="go">${ic('play', 16)} Start 10 MCQs</button></div>
      </div>
      <div id="qh" style="margin-top:14px"></div>
      <section class="section"><div class="hd"><div><h2>Practicals · ${esc(META[sid].short)}</h2><p>Virtual labs for this subject's practical work.</p></div></div>
      ${labs.length ? `<div class="ftiles">${labs.map(([id, l]) => `<a class="ftile" href="#/lab/${id}" style="--sc:${s.color}">${i3('explore', 58)}<b ${hindi ? 'lang="hi"' : ''}>${esc(l.t)}</b><small>${esc(l.d)}</small><span class="pill">Open lab</span></a>`).join('')}</div>` : '<p class="muted">No virtual lab for this subject yet.</p>'}</section>`;
    let type = '';
    $('#chs', body).onchange = e => { cid = e.target.value; sub = ''; drawSubject(); };
    $$('#tps .chip', body).forEach(b => b.onclick = () => { sub = b.dataset.i; $$('#tps .chip', body).forEach(z => z.classList.toggle('on', z === b)); sfx('tap'); });
    $$('#qt button', body).forEach(b => b.onclick = () => { type = b.dataset.t; $$('#qt button', body).forEach(z => z.classList.toggle('on', z === b)); });
    const go = async () => {
      let all = await pool(sid, cid, { type }); if (sub !== '') all = all.filter(q => q.sub === +sub);
      const qh = $('#qh', body); const qs = shuffle(all).slice(0, 10);
      if (!qs.length) { qh.innerHTML = `<div class="empty card glass">${i3('practice', 64)}<p>No ${type ? QTYPE[type] + ' ' : ''}questions for this topic yet — try the whole chapter or another type.</p></div>`; return; }
      runQuiz(qh, qs, { sc: s.color, onDone: go }); qh.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    $('#go', body).onclick = go;
  }
  $$('#orbs .orbbtn', root).forEach(b => b.onclick = () => { sid = b.dataset.s; cid = ''; sub = ''; sfx('pop'); drawSubject(); });
  await drawSubject();
  if (params.c) $('#go', body)?.click();
}
