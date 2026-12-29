// Progress (opened from the logo in the slide menu): level, streak, numbers, weak spots and the
// achievements. Nothing else lives here.
import { DB, META, mastery, srsDue, priorityQueue } from '../core/data.js';
import { S } from '../core/store.js';
import { esc, i3, ci, today } from '../core/util.js';
import { level } from '../main.js';
import { list } from '../core/achieve.js';
import { badges } from './achievements.js';
function stickers() {
  const st = S.state, ans = Object.values(st.quiz).reduce((a, q) => a + q.n, 0), g = st.games || {};
  return [['flame', '3-day streak', st.streak.best >= 3], ['streak', '7-day streak', st.streak.best >= 7], ['rocket', '30-day streak', st.streak.best >= 30], ['check', '100 answers', ans >= 100], ['brain', '1,000 answers', ans >= 1000],
    ['trophy', 'First game', Object.values(g).some(x => x.plays)], ['boss', 'Boss slayer', (g.boss?.best || 0) >= 130], ['duel', 'Ghost buster', (g.duel?.plays || 0) >= 2], ['mist', '10 mistakes fixed', st.mistakes.filter(m => m.fixed).length >= 10], ['gift', '7 capsules', (st.capsule?.n || 0) >= 7]];
}

export function render(root) {
  const st = S.state, L = level(), q = Object.values(st.quiz || {});
  const answered = q.reduce((a, x) => a + (x.n || 0), 0), correct = q.reduce((a, x) => a + (x.c || 0), 0);
  const mocks = st.mocks || [], avg = mocks.length ? Math.round(mocks.reduce((a, m) => a + m.score / m.total * 100, 0) / mocks.length) : 0;
  const learned = Object.keys(st.read || {}).length, parts = Object.keys(st.watched || {}).length, cards = Object.values(st.srs || {}).filter(c => c.i >= 21).length, due = srsDue().length;
  const fix = st.mistakes.filter(m => !m.fixed).length;
  const days = st.streak?.days || {}, t0 = new Date(); const grid = Array.from({ length: 28 }, (_, i) => { const d = new Date(t0); d.setDate(d.getDate() - (27 - i)); const iso = d.toISOString().slice(0, 10); return `<i class="${days[iso] != null || st.streak?.last === iso ? 'on' : ''} ${iso === today() ? 'today' : ''}" title="${iso}"></i>`; }).join('');
  const strong = DB.chapters.filter(c => mastery(c.key).k === 'strong');
  const weak = priorityQueue(4), pc = Math.round(L.into / L.need * 100);
  root.innerHTML = `<div class="ptitle">${i3('progress', 64)}<div><span class="kick">Your journey</span><h1>Progress</h1><p>Level, streak and how strong every chapter is.</p></div></div>
  <section class="lvcard glass"><div class="lvrow"><span class="lvbadge">${i3('level', 34)}<b>Lv.${L.lv}</b></span><div class="grow"><div class="row nw" style="justify-content:space-between"><b>${L.xp.toLocaleString()} XP</b><small class="muted">${L.need - L.into} XP to Lv.${L.lv + 1}</small></div><div class="xpbar"><i style="width:${pc}%"></i></div></div></div>
    <div class="strk"><span class="sf">${i3('streak', 40)}</span><div><b>${st.streak?.count || 0}-day streak</b><small>Best ${st.streak?.best || 0} days · last 4 weeks</small></div><div class="wkgrid sm">${grid}</div></div></section>
  <div class="statg">
    <div class="stat">${i3('notes', 46)}<b>${learned} <small>/ ${DB.chapters.length}</small></b><span>Chapters read</span></div>
    <div class="stat">${i3('video', 46)}<b>${parts}</b><span>Lessons watched</span></div>
    <div class="stat">${i3('mock', 46)}<b>${avg}<small>%</small></b><span>Average mock (${mocks.length})</span></div>
    <div class="stat">${i3('practice', 46)}<b>${answered}</b><span>Questions · ${answered ? Math.round(correct / answered * 100) : 0}% right</span></div>
    <div class="stat">${i3('cards', 46)}<b>${cards} <small>· ${due} due</small></b><span>Cards mastered</span></div>
    <div class="stat">${i3('mist', 46)}<b>${fix}</b><span>Mistakes to fix</span></div>
  </div>
  <section class="section"><div class="hd"><div><h2>Weak spots</h2><p>Practise these first.</p></div></div><div style="display:grid;gap:8px">${weak.map(({ c, m }) => { const s = DB.byId[c.sid]; return `<a class="lrow" href="#/practice?s=${c.sid}&c=${c.id}" style="--sc:${s.color}">${ci(c.key, 40)}<div class="grow"><b ${c.sid === 'hindi' ? 'lang="hi"' : ''}>${esc(c.t)}</b><small>${esc(META[c.sid].short)} · ${m.label}</small></div><span class="tag ${m.k}">Practise</span></a>`; }).join('')}</div></section>
  <section class="section"><div class="hd"><div><h2>Trophy shelf</h2><p>One crystal for every chapter you make Strong. Drag to spin.</p></div></div><div class="card glass trophy3d" id="tro" style="height:240px;padding:0;overflow:hidden;position:relative">${st.prefs.gfx === 'saver' ? `<div class="empty" style="padding:30px">${i3('trophy', 64)}<p>${strong.length} trophies earned. Switch graphics to Balanced to see them in 3D.</p></div>` : ''}</div></section>
  <section class="section"><div class="hd"><div><h2>Achievements</h2><p>${list().filter(a => a.done).length} of ${list().length} unlocked.</p></div><a class="btn sm" href="#/achievements">See all</a></div>${badges(list().sort((a, b) => b.done - a.done || b.p - a.p).slice(0, 8), 'row8')}</section>`;
  let tro = null; if (st.prefs.gfx !== 'saver') import('../three/viewer.js').then(V => V.mountTrophies(root.querySelector('#tro'), strong.map(c => ({ color: DB.byId[c.sid].color })))).then(t => { tro = t; }).catch(() => { });
  root.querySelectorAll('[data-tilt]').forEach(el => el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%'); el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%'); }));
  return () => tro?.dispose?.();
}
