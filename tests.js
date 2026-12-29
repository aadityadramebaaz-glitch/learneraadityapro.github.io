// Quizzes & Mock Tests hub: timed full mocks, quick quizzes, Boss Round, history.
import { DB, META, mastery } from '../core/data.js';
import { S } from '../core/store.js';
import { esc, i3, ic, $$ } from '../core/util.js';
import { tilt } from './subjects.js';
export function render(root) {
  const M = (S.state.mocks || []).slice().reverse(), mist = (S.state.mistakes || []).filter(m => !m.fixed).length;
  const best = sid => { const L = M.filter(m => m.s === sid); return L.length ? Math.max(...L.map(m => Math.round(m.score / m.total * 100))) : null; };
  root.innerHTML = `<div class="ptitle">${i3('mock', 64)}<div><span class="kick">Test yourself</span><h1>Quizzes & Mock Tests</h1><p>Board-style timed mock papers and 10-question quick quizzes for every subject.</p></div></div>
  <section class="section"><div class="hd"><h2>Full mock papers</h2><p>Timed, mixed difficulty, exam marking.</p></div><div class="sgrid">${DB.subjects.map(s => { const b = best(s.id), m = META[s.id]; return `<div class="scard tilt" style="--sc:${s.color}">${i3(s.id, 64)}<b ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(s.name)}</b><small>${m.marks} marks · ${m.mins} min${b != null ? ` · best ${b}%` : ''}</small><div class="row" style="gap:6px;margin-top:8px"><a class="btn sm pri" href="#/mock/${s.id}">${ic('clock', 14)} Mock</a><a class="btn sm" href="#/quiz/${s.id}">Quick quiz</a></div></div>`; }).join('')}</div></section>
  <section class="section"><div class="hd"><h2>Recent results</h2></div>${M.length ? `<div class="card glass" style="display:grid;gap:8px">${M.slice(0, 12).map(m => { const s = DB.byId[m.s], p = Math.round(m.score / m.total * 100); return `<div class="row nw">${i3(m.s, 30)}<span class="grow">${esc(s?.name || m.s)} <small class="muted">· ${new Date(m.at).toLocaleDateString()}</small></span><b style="color:${p >= 75 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--bad)'}">${m.score}/${m.total} · ${p}%</b></div>`; }).join('')}</div>` : `<div class="empty">${i3('exam', 72)}<p>No mocks yet — your scores will appear here.</p></div>`}</section>`;
  tilt(root);
}
