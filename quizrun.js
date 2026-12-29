// Shared MCQ runner: instant feedback, explanations, auto Mistake Notebook capture.
import { qbank, recordQuiz, addMistake, srsAdd, DB, TAGS } from '../core/data.js';
import { esc, i3, ic, h, shuffle, $, $$, toast } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { scratch, buddySvg, tick, confetti } from '../core/fx.js';
const WINK = ['So close — traps like this catch everyone once.', 'Good try! Read the explanation, then this one is yours.', 'Mistakes are how memory gets stronger. Saved it for you.', 'Nearly! Check the keyword in the question.'];

export const QTYPE = { C: 'Concept', A: 'Application', R: 'Reasoning', AR: 'Assertion–Reason', CB: 'Case-based' };
export async function pool(sid, cid, { type = '', diff = 0 } = {}) {
  const qb = await qbank(sid); const out = [];
  for (const [ch, subs] of Object.entries(qb)) {
    if (cid && ch !== cid) continue;
    for (const [si, pack] of Object.entries(subs)) (pack.q || []).forEach(q => { if ((!type || q.t === type) && (!diff || q.d === diff)) out.push({ ...q, key: sid + '/' + ch, sub: +si }); });
  }
  return out;
}
export const optsShuffled = q => { const idx = shuffle(q.o.map((_, i) => i)); return { ...q, o: idx.map(i => q.o[i]), a: idx.indexOf(q.a) }; };

export function runQuiz(host, qs, { title = 'Quiz', onDone, sc } = {}) {
  qs = qs.map(optsShuffled);
  let i = 0, right = 0; const res = []; const per = {};
  const draw = () => {
    if (i >= qs.length) return finish();
    const q = qs[i]; const ch = DB.chapters.find(c => c.key === q.key);
    host.innerHTML = `<div class="card glass qcard fadein" style="--sc:${sc || '#7B5CFF'}">
      <div class="row"><span class="tag">${QTYPE[q.t] || 'MCQ'}</span><span class="tag" style="--sc:var(--ink3)">${'●'.repeat(q.d || 1)}${'○'.repeat(3 - (q.d || 1))}</span><span class="grow"></span><span class="tiny">${i + 1} / ${qs.length}</span></div>
      <div class="progress-dots" style="margin-top:10px">${qs.map((_, k) => `<i class="${k < i ? (res[k] ? 'ok' : 'bad') : k === i ? 'cur' : ''}"></i>`).join('')}</div>
      <div class="qn">${esc(q.q)}</div>
      <div role="radiogroup" aria-label="Options">${q.o.map((o, k) => `<button class="opt" data-k="${k}" role="radio" aria-checked="false"><span class="k">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="hintline" id="hint" style="margin-top:12px;min-height:40px;padding:10px 12px;font-size:13px;background:var(--card2)">💡 Not <b>${'ABCD'[elim(q)[0]]}</b> and not <b>${'ABCD'[elim(q)[1]]}</b> — it's one of the other two.</div>
      <div id="fb" style="margin-top:12px"></div>
      <div class="tiny" style="margin-top:8px">${ch ? esc(ch.t) + ' · ' + esc(ch.sub[q.sub]?.[0] || '') : ''}</div></div>`;
    $$('.opt', host).forEach(b => b.onclick = () => answer(+b.dataset.k));
    scratch($('#hint', host), () => { used[i] = true; elim(q).forEach(j => $$('.opt', host)[j].style.opacity = .35); });
  };
  const used = {}; const el = {};
  const elim = q => el[i] || (el[i] = shuffle(q.o.map((_, j) => j).filter(j => j !== q.a)).slice(0, 2));
  const answer = k => {
    const q = qs[i]; const ok = k === q.a; res[i] = ok; if (ok) right++;
    (per[q.key] = per[q.key] || [0, 0])[1]++; if (ok) per[q.key][0]++;
    $$('.opt', host).forEach((b, j) => { b.disabled = true; b.classList.toggle('right', j === q.a); b.classList.toggle('wrong', j === k && !ok); b.setAttribute('aria-checked', j === k); });
    tick(ok ? 'ok' : 'bad'); $('#hint', host)?.remove();
    if (!ok) addMistake({ s: q.key.split('/')[0], key: q.key, sub: q.sub, q: q.q, o: q.o, a: q.a, pick: k, x: q.x, t: q.t });
    $('#fb', host).innerHTML = `${!ok ? `<div class="buddybar" style="margin-bottom:8px">${buddySvg('wink', 46)}<div class="speech">${WINK[i % WINK.length]}</div></div>` : ''}<div class="explain"><b>${ok ? 'Correct.' : 'Not quite — answer ' + 'ABCD'[q.a] + '.'}</b> ${esc(q.x || '')}</div>
      ${!ok ? `<div class="tiny" style="margin-top:10px">Why did you miss it? (saved to your Mistake Notebook)</div><div class="chips" id="tags">${TAGS.map(t => `<button class="chip">${t}</button>`).join('')}</div>` : ''}
      <div class="row" style="margin-top:12px"><button class="btn pri" id="nx">${i + 1 < qs.length ? 'Next question' : 'See result'} ${ic('next', 16)}</button>${!ok ? '<button class="btn" id="card">Add as flashcard</button>' : ''}</div>`;
    $$('#tags .chip', host).forEach(c => c.onclick = async () => { $$('#tags .chip', host).forEach(z => z.classList.toggle('on', z === c)); const { S, save } = await import('../core/store.js'); const m = S.state.mistakes.find(x => x.q === q.q); if (m) { m.tag = c.textContent; save(); } });
    const cb = $('#card', host); if (cb) cb.onclick = () => { srsAdd('mq' + q.q.length + q.q.slice(0, 24), { f: q.q, b: q.o[q.a] + (q.x ? ' — ' + q.x : ''), ch: q.key }); toast('Added to flashcards', 'ok'); cb.disabled = true; };
    $('#nx', host).onclick = () => { i++; draw(); }; $('#nx', host).focus();
  };
  const finish = () => {
    Object.entries(per).forEach(([k, [c, n]]) => recordQuiz(k, c, n));
    const p = Math.round(right / qs.length * 100); if (p >= 80) { tick('win'); setTimeout(() => confetti($('h2', host)), 60); }
    host.innerHTML = `<div class="card glass fadein" style="text-align:center;--sc:${sc || '#7B5CFF'}">${i3(p >= 80 ? 'trophy' : p >= 50 ? 'target2' : 'revise', 92)}<h2 style="margin-top:8px">${right} / ${qs.length} correct · ${p}%</h2>
      <p class="muted">${p >= 80 ? 'Strong! This chapter is earning a crystal on your trophy shelf.' : p >= 50 ? 'Good base. Review the explanations and retry the misses.' : 'Read the notes for this chapter, then try again — your misses are saved.'}</p>
      <div class="row" style="justify-content:center"><button class="btn pri" id="again">Another round</button><a class="btn" href="#/mistakes">Mistake notebook</a></div></div>`;
    $('#again', host).onclick = () => onDone ? onDone('again') : location.reload();
  };
  draw();
}
