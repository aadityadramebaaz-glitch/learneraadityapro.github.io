// Subjects: glossy 3D cards. Tapping a subject opens its chapters; tapping a topic plays ONLY that topic's videos.
import { DB, META } from '../core/data.js';
import { S } from '../core/store.js';
import { esc, i3 } from '../core/util.js';
import { subjectStats } from './home.js';
export function render(root) {
  const watched = S.state.watched || {};
  root.innerHTML = `<div class="ptitle">${i3('subjects', 64)}<div><span class="kick">Video lessons</span><h1>Subjects</h1><p>Pick a subject, open a chapter, tap any topic — only that topic's lessons play.</p></div></div>
  <div class="sgrid">${DB.subjects.map(s => { const x = subjectStats(s); const w = s.chapters.filter(c => Object.keys(watched).some(k => k.startsWith(c.key + '|'))).length;
    return `<a class="scard tilt" href="#/s/${s.id}" style="--sc:${s.color}">${i3(s.id, 84)}<b ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(s.name)}</b><small>${s.chapters.length} chapters · ${w} watched</small><div class="capsule"><i style="width:${Math.max(4, x.p)}%"></i></div></a>`; }).join('')}</div>`;
  tilt(root);
}
export function tilt(root) {
  if (matchMedia('(hover: none)').matches || S.state.prefs.gfx === 'saver') return;
  root.querySelectorAll('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-3px)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}
