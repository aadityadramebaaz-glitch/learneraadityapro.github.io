// Pocket Mentor — rule-based, fully offline study coach
import { DB, srsDue, priorityQueue } from '../core/data.js';
import { S } from '../core/store.js';
import { esc, i3, ic, $, sheet, dayDiff, today } from '../core/util.js';
import { readAloud, ttsSupported } from '../core/speech.js';
import { searchWorker } from '../main.js';
const ADVICE = {
  'Concept gap': 'Most of your slips are concept gaps. Re-read the notes tab for those chapters, then explain each idea aloud in the Blurt tab before quizzing again.',
  'Silly calculation': 'Silly calculation errors lead your notebook. Write every step, keep units on each line, and spend the last 10 minutes of a paper re-checking arithmetic.',
  'Misread prompt': 'You often misread questions. Underline the command word (state, explain, calculate, give reason) and the unit asked before you start.',
  'Time pressure': 'Time pressure is costing marks. Use timed mocks and move on after 90 seconds on an MCQ — flag it in the palette and come back.',
  'Forgot keyword': 'Missing keywords costs step marks. Use the cheat sheets and the highlighted keywords in model answers — examiners mark against them.',
};
export function openMentor() {
  const due = srsDue().length, pq = priorityQueue(1)[0], days = dayDiff(today(), S.state.profile.examDate);
  const tags = {}; S.state.mistakes.filter(m => !m.fixed).forEach(m => (m.tags || []).forEach(t => tags[t] = (tags[t] || 0) + 1)); const top = Object.entries(tags).sort((a, b) => b[1] - a[1])[0];
  const streak = S.state.streak.count || 0, fix = S.state.mistakes.filter(m => !m.fixed).length;
  const tips = [
    ['calendar', 'Exam countdown', `${days > 0 ? `${days} days until your first paper.` : 'Exam season is here — stay calm and revise smart.'} ${streak > 1 ? `You're on a ${streak}-day streak. Keep it alive today.` : 'Study a little today to start a streak.'}`],
    ['cards', 'Memory check', due ? `You have ${due} flashcards due — about ${Math.ceil(due / 6)} minutes. Doing them now locks memory in before it fades.` : 'No flashcards due. Add a subject deck from the Revise tab.'],
    pq ? ['target2', 'Best next chapter', `Most marks per hour right now: “${pq.c.t}” in ${DB.byId[pq.c.sid].name} (${pq.m.label.toLowerCase()}). Read it, then take a 10-question quiz.`] : null,
    ['mist', top ? 'Your mistake pattern' : 'Mistake pattern', top ? ADVICE[top[0]] : 'Wrong answers from quizzes, mocks and games land in your Mistake log automatically — I will spot your pattern.'],
  ].filter(Boolean);
  const hr = new Date().getHours(), hi = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const s = sheet('Pocket mentor', `<div class="pm">
    <section class="pm-hero"><div class="pm-art">${i3('mentor', 120)}<i class="pm-glow"></i></div>
      <div class="pm-hi"><small>${hi}</small><h2>Your study coach</h2><p>Personal advice from your own progress — works fully offline.</p></div>
      <div class="pm-kpis"><div><b>${days > 0 ? days : 0}</b><span>days left</span></div><div><b>${streak}</b><span>day streak</span></div><div><b>${due}</b><span>cards due</span></div><div><b>${fix}</b><span>to fix</span></div></div></section>
    <div class="pm-tips mentor">${tips.map(([icn, t, d], i) => `<article class="pm-tip" style="--i:${i}"><span class="pm-ic">${i3(icn, 46)}</span><div><h4>${esc(t)}</h4><p>${esc(d)}</p></div></article>`).join('')}</div>
    <div class="pm-acts">${pq ? `<a class="btn pri" href="#/c/${pq.c.key}" data-go>${ic('book', 16)} Open chapter</a>` : ''}${due ? `<a class="btn" href="#/cards" data-go>${ic('layers', 16)} Review cards</a>` : ''}<a class="btn" href="#/mistakes" data-go>${ic('target', 16)} Mistake log</a>${ttsSupported ? `<button class="btn ghost" id="mread">${ic('vol', 16)} Read aloud</button>` : ''}</div>
    <section class="pm-ask"><h4>Ask about any topic</h4><div class="sx-bar">${i3('search2', 30)}<input id="mq" type="search" placeholder="e.g. lens formula, Quit India, osmosis" autocomplete="off" aria-label="Ask about any topic"></div><div class="pm-res" id="mres"></div></section></div>`, { icon: 'mentor', full: true, cls: 'pm-sheet' });
  s.el.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', () => s.close()));
  $('#mread', s.el)?.addEventListener('click', () => readAloud(s.el.querySelector('.mentor'), { lang: 'en' }));
  const w = searchWorker(); let id = 0; const inp = $('#mq', s.el), out = $('#mres', s.el);
  const on = e => { const m = e.data; if (m.type !== 'results' || m.id !== id) return; out.innerHTML = m.results.length ? `<p class="pm-note">Here's where that's covered in your notes</p>` + m.results.slice(0, 5).map((r, i) => `<a class="sx-item" href="${r.route}" data-go2 style="--sc:${DB.byId[r.sid]?.color || '#7B5CFF'};--i:${i}"><span class="sx-ic">${i3(r.sid || 'notes', 34)}</span><span class="sx-tx"><b>${esc(r.title)}</b><small>${esc((r.text || '').slice(0, 110))}</small></span>${ic('next', 16)}</a>`).join('') : `<p class="pm-note">I couldn't find that in the offline notes. Try a simpler keyword.</p>`; out.querySelectorAll('[data-go2]').forEach(a => a.onclick = () => s.close()); };
  w.addEventListener('message', on);
  let t; inp.oninput = () => { clearTimeout(t); t = setTimeout(() => { const q = inp.value.trim(); if (q) w.postMessage({ type: 'query', id: ++id, q, sid: '' }); else out.innerHTML = ''; }, 200); };
  const oc = s.close; s.close = () => { w.removeEventListener('message', on); oc(); };
}
