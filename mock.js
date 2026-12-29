// Timed board mock simulator: reading time -> writing time -> palette -> locked submit -> analysis
import { DB, META, recordQuiz, addMistake } from '../core/data.js';
import { S, save } from '../core/store.js';
import { esc, i3, ic, shuffle, $, $$, fmtTime, sheet } from '../core/util.js';
import { pool, optsShuffled, QTYPE } from './quizrun.js';
import { sfx } from '../core/audio.js';

export async function render(root, [sid]) {
  const s = DB.byId[sid]; const M = META[sid]; document.documentElement.style.setProperty('--sc', s.color);
  let timer = null; const stop = () => clearInterval(timer);
  root.innerHTML = `<a class="crumb" style="margin-top:18px" href="#/s/${sid}">${ic('back', 16)} ${esc(s.name)}</a>
  <div class="card glass" style="margin-top:12px"><div class="row nw">${i3('exam', 64)}<div class="grow"><h1>${esc(M.paper)} · mock</h1><p class="muted" style="margin:0">Objective-paper simulator built from the offline question bank, balanced across chapters and question types.</p></div></div>
  <div class="grid g2" style="margin-top:16px"><div><label class="fld">Paper length</label><div class="seg" id="len"><button data-n="20" data-m="20">Short · 20 Q</button><button class="on" data-n="40" data-m="45">Standard · 40 Q</button><button data-n="60" data-m="75">Long · 60 Q</button></div></div>
  <div><label class="fld">Reading time</label><div class="seg" id="rt"><button class="on" data-r="900">15 min (board)</button><button data-r="300">5 min</button><button data-r="0">Skip</button></div></div></div>
  <div class="box tip"><div class="lbl">${i3('bulb', 22)} Exam-hall rules</div>During reading time you can read every question but cannot answer. Flag questions for review with the palette. Once you submit, answers are locked.</div>
  <button class="btn pri" id="start">${ic('play', 16)} Start mock</button></div>`;
  const pick = (id, a) => { $$('#' + id + ' button', root).forEach(b => b.onclick = () => $$('#' + id + ' button', root).forEach(z => z.classList.toggle('on', z === b))); };
  pick('len'); pick('rt');
  $('#start', root).onclick = async () => {
    const lb = $('#len .on', root), n = +lb.dataset.n, mins = +lb.dataset.m, read = +$('#rt .on', root).dataset.r;
    const all = await pool(sid, ''); const byCh = {}; shuffle(all).forEach(q => (byCh[q.key] = byCh[q.key] || []).push(q));
    const keys = shuffle(Object.keys(byCh)); const qs = []; let k = 0; while (qs.length < n && keys.some(x => byCh[x].length)) { const L = byCh[keys[k++ % keys.length]]; if (L.length) qs.push(optsShuffled(L.pop())); }
    run(qs, mins * 60, read);
  };

  function run(qs, total, read) {
    const st = qs.map(() => ({ a: -1, rev: false, seen: false })); let cur = 0, phase = read ? 'read' : 'write', left = read || total, t0 = Date.now();
    root.innerHTML = `<div class="row" style="margin-top:16px;position:sticky;top:64px;z-index:14;padding:10px 14px;border-radius:18px;background:var(--card-solid);border:1px solid var(--line);box-shadow:var(--sh1)"><b id="ph"></b><span class="grow"></span><span class="timer" id="tm"></span><button class="btn sm pri" id="sub">Submit</button></div>
    <div class="split on" style="grid-template-columns:minmax(0,1fr)"><div id="qv"></div><div class="card glass"><div class="row"><b class="grow">Question palette</b><span class="tiny" id="cnt"></span></div><div class="legend" style="margin:8px 0"><span><i style="background:var(--ok)"></i>Answered</span><span><i style="background:var(--warn)"></i>Review</span><span><i style="background:var(--card-solid);border:1px solid var(--line2)"></i>Unseen</span></div><div class="palette" id="pal"></div></div></div>`;
    if (innerWidth >= 1180) root.querySelector('.split').style.gridTemplateColumns = 'minmax(0,1.4fr) minmax(0,.6fr)';
    const tick = () => { left--; if (left <= 0) { if (phase === 'read') { phase = 'write'; left = total; sfx('bell'); draw(); } else { stop(); finish(true); return; } } $('#tm', root).textContent = fmtTime(left); $('#tm', root).classList.toggle('low', phase === 'write' && left < 300); };
    const pal = () => { $('#pal', root).innerHTML = st.map((x, i) => `<button class="${x.a >= 0 ? 'ans' : ''} ${x.rev ? 'rev' : ''} ${i === cur ? 'cur' : ''}" data-i="${i}" aria-label="Question ${i + 1}">${i + 1}</button>`).join(''); $$('#pal button', root).forEach(b => b.onclick = () => { cur = +b.dataset.i; draw(); }); $('#cnt', root).textContent = `${st.filter(x => x.a >= 0).length}/${qs.length} answered`; };
    const draw = () => {
      $('#ph', root).textContent = phase === 'read' ? 'Reading time — answers locked' : 'Writing time'; $('#tm', root).textContent = fmtTime(left);
      const q = qs[cur], x = st[cur]; x.seen = true;
      $('#qv', root).innerHTML = `<div class="card glass qcard"><div class="row"><span class="tag">Q${cur + 1} · ${QTYPE[q.t] || 'MCQ'}</span><span class="tag" style="--sc:var(--ink3)">1 mark</span></div><div class="qn">${esc(q.q)}</div>
        ${q.o.map((o, k) => `<button class="opt ${x.a === k ? 'sel' : ''}" data-k="${k}" ${phase === 'read' ? 'disabled' : ''}><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}
        <div class="row" style="margin-top:12px"><button class="btn sm" id="pv" ${cur ? '' : 'disabled'}>${ic('back', 15)} Prev</button><button class="btn sm ${x.rev ? 'pri' : ''}" id="rv">${ic('flag', 15)} ${x.rev ? 'Flagged' : 'Mark for review'}</button>${x.a >= 0 && phase === 'write' ? '<button class="btn sm ghost" id="clr">Clear</button>' : ''}<span class="grow"></span><button class="btn sm" id="nx" ${cur < qs.length - 1 ? '' : 'disabled'}>Next ${ic('next', 15)}</button></div></div>`;
      $$('.opt', root).forEach(b => b.onclick = () => { x.a = +b.dataset.k; sfx('tap'); draw(); });
      $('#pv', root).onclick = () => { cur--; draw(); }; $('#nx', root).onclick = () => { cur++; draw(); }; $('#rv', root).onclick = () => { x.rev = !x.rev; draw(); };
      const cl = $('#clr', root); if (cl) cl.onclick = () => { x.a = -1; draw(); };
      pal();
    };
    $('#sub', root).onclick = () => {
      const ans = st.filter(x => x.a >= 0).length, rev = st.filter(x => x.rev).length, uns = st.filter(x => !x.seen).length;
      const sh = sheet('Submit paper?', `<div class="readout"><div><b>${ans}</b><span>answered</span></div><div><b>${qs.length - ans}</b><span>not answered</span></div><div><b>${rev}</b><span>flagged for review</span></div><div><b>${uns}</b><span>never opened</span></div></div><p class="muted" style="margin-top:12px">After submitting, answers are locked.</p><div class="row"><button class="btn pri" id="go">Submit & lock</button><button class="btn" data-close>Keep writing</button></div>`, { icon: 'exam' });
      $('#go', sh.el).onclick = () => { sh.close(); stop(); finish(false); };
    };
    draw(); timer = setInterval(tick, 1000);

    function finish(auto) {
      const dur = Math.round((Date.now() - t0) / 1000); let score = 0; const per = {};
      qs.forEach((q, i) => { const ok = st[i].a === q.a; if (ok) score++; (per[q.key] = per[q.key] || [0, 0])[1]++; if (ok) per[q.key][0]++; else addMistake({ s: sid, key: q.key, sub: q.sub, q: q.q, o: q.o, a: q.a, pick: st[i].a, x: q.x, t: q.t }); });
      Object.entries(per).forEach(([k, [c, n]]) => recordQuiz(k, c, n));
      S.state.mocks.push({ s: sid, at: Date.now(), score, total: qs.length, dur }); save(); sfx(score / qs.length >= .75 ? 'win' : 'open');
      const chs = Object.entries(per).map(([k, [c, n]]) => ({ ch: DB.chapters.find(x => x.key === k), c, n })).sort((a, b) => a.c / a.n - b.c / b.n);
      root.innerHTML = `<div class="card glass fadein" style="margin-top:18px;text-align:center">${i3(score / qs.length >= .75 ? 'trophy' : 'progress', 96)}<h1>${score} / ${qs.length}</h1><p class="muted">${auto ? 'Time is up — paper auto-submitted. ' : ''}${Math.round(score / qs.length * 100)}% in ${fmtTime(dur)}. Wrong answers are now in your Mistake Notebook.</p><div class="row" style="justify-content:center"><a class="btn pri" href="#/mistakes">Review mistakes</a><a class="btn" href="#/mock/${sid}">New mock</a></div></div>
      <section class="section"><div class="hd"><h2>Chapter analysis</h2></div><div class="stack">${chs.map(({ ch, c, n }) => `<a class="lrow" href="#/c/${ch.key}" style="--sc:${s.color}"><div class="grow"><b>${esc(ch.t)}</b><div class="bar" style="margin-top:6px"><i style="width:${c / n * 100}%"></i></div></div><span class="tag ${c / n >= .75 ? 'strong' : c / n >= .5 ? 'rusty' : 'weak'}">${c}/${n}</span></a>`).join('')}</div></section>
      <section class="section"><div class="hd"><h2>Answer key</h2></div><div class="stack">${qs.map((q, i) => `<div class="card" style="padding:14px"><b>Q${i + 1}. ${esc(q.q)}</b><div class="tiny" style="margin-top:4px">Your answer: <b style="color:${st[i].a === q.a ? 'var(--ok)' : 'var(--bad)'}">${st[i].a >= 0 ? esc(q.o[st[i].a]) : '—'}</b> · Correct: <b>${esc(q.o[q.a])}</b></div>${q.x ? `<div class="tiny" style="margin-top:4px">${esc(q.x)}</div>` : ''}</div>`).join('')}</div></section>`;
    }
  }
  return stop;
}
