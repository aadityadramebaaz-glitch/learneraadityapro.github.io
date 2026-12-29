import { S, save } from '../core/store.js';
import { buddySvg, odometers, confetti, tick } from '../core/fx.js';
import { $, $$, ci } from '../core/util.js';
import { FEATURES } from '../core/nav.js';
import { list } from '../core/achieve.js';
import { badges } from './achievements.js';
import { DB, mastery, priorityQueue, srsDue, chap, META, logWrong } from '../core/data.js';
import { esc, i3, ic, today, dayDiff, pct, shuffle } from '../core/util.js';
import { festival } from '../core/theme.js';

export function subjectStats(s) {
  let strong = 0, tried = 0; s.chapters.forEach(c => { const m = mastery(c.key); if (m.k !== 'untested') tried++; if (m.k === 'strong') strong++; });
  return { strong, tried, n: s.chapters.length, p: pct(strong * 1 + (tried - strong) * 0.4, s.chapters.length) };
}

async function openCapsule(root) {
  const st = S.state, first = st.capsule.day !== today();
  const g = $('#gacha', root); g.classList.add('open'); tick(first ? 'win' : 'pop');
  const seed = today(); const rnd = (() => { let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296); })();
  const withF = DB.chapters.filter(c => c.f?.length); const fc = withF[Math.floor(rnd() * withF.length)]; const f = fc.f[Math.floor(rnd() * fc.f.length)];
  const { NEVER } = await import('./revise.js'); const nv = NEVER[Math.floor(rnd() * NEVER.length)]; const row = nv.rows[Math.floor(rnd() * nv.rows.length)];
  const qc = DB.chapters[Math.floor(rnd() * DB.chapters.length)]; const { pool } = await import('./quizrun.js'); const qs = await pool(qc.sid, qc.id); const q = qs.length ? qs[Math.floor(rnd() * qs.length)] : null;
  if (first) { st.capsule = { day: today(), n: (st.capsule.n || 0) + 1 }; save(); }
  const out = $('#capout', root);
  out.innerHTML = `<div class="card glass fadein capres" style="margin-top:12px"><div><span class="tag">Formula</span> <b class="formula" style="display:inline-block;margin:4px 0">${esc(f)}</b><div class="tiny">${esc(fc.t)} · ${esc(DB.byId[fc.sid].name)}</div></div>
    <div><span class="tag weak">Trap card</span> <b>${esc(nv.a)} vs ${esc(nv.b)}</b> — ${esc(row[0])}: ${esc(nv.a)} → ${esc(row[1])}; ${esc(nv.b)} → ${esc(row[2])}</div>
    ${q ? `<div><span class="tag">Quick question</span> <b>${esc(q.q)}</b><div class="grid g2" style="margin-top:6px">${q.o.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div><div class="tiny" id="capx"></div></div>` : ''}</div>`;
  out.querySelectorAll('.opt').forEach(b => b.onclick = () => { const ok = +b.dataset.k === q.a; out.querySelectorAll('.opt').forEach(x => x.disabled = true); b.classList.add(ok ? 'ok' : 'bad'); out.querySelectorAll('.opt')[q.a].classList.add('ok'); $('#capx', out).textContent = q.x || ''; tick(ok ? 'ok' : 'bad'); if (ok) confetti(b); else logWrong(q, +b.dataset.k, 'Daily capsule'); });
  if (first) confetti(g);
}

const HOME_TILES = [
  ['learn', 'subjects', 'Subjects', 'Video lessons', 'light'], ['learn', 'notes', 'Notes', 'Notes & formulas', 'acc'], ['learn', 'buddy', 'Buddy AI', 'Ask anything', 'dark'], ['learn', 'doubts', 'Doubt Solver', 'Solve a doubt', 'light'],
  ['practise', 'practice', 'Practice', 'MCQs & mocks', 'light'], ['practise', 'mistakes', 'Mistake Log', 'Fix wrong answers', 'dark'], ['practise', 'games', 'Games', 'Play & score', 'acc'], ['practise', 'progress', 'Progress', 'Level & mastery', 'light'],
  ['create', 'labs', 'Lab', 'Virtual experiments', 'acc'], ['create', 'models', '3D Models', 'Rotate & slice', 'light'], ['create', 'mindmaps', 'Flowchart', 'See connections', 'dark'], ['create', 'diagrams', 'Diagrams', 'Exam drawings', 'light'], ['create', 'pdf', 'PDF', 'Books & papers', 'light'], ['create', 'focus', 'Focus', 'Pomodoro + lofi', 'acc'],
];
export function render(root) {
  const st = S.state, f = festival();
  const hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const days = Math.max(0, dayDiff(today(), st.profile.examDate));
  const strong = DB.chapters.filter(c => mastery(c.key).k === 'strong').length;
  const answered = Object.values(st.quiz).reduce((a, q) => a + q.n, 0);
  const used = st.capsule.day === today();
  const due = srsDue().length, pq = priorityQueue(4), recent = st.recent.map(chap).filter(Boolean).slice(0, 4);
  root.innerHTML = `
  ${f ? `<div class="festive-banner fadein">${i3(f.id === 'diwali' ? 'diya' : f.id === 'holi' ? 'holi' : 'sparkle', 34)}<div><b>${esc(f.name)}</b> · ${esc(f.msg)}</div></div>` : ''}
  <section class="hx fadein">
    <div class="hx-hi"><span>${greet}${st.profile.name ? ', ' + esc(st.profile.name) : ''}</span><a class="hx-lv" href="#/progress">${i3('xp', 22)} ${st.streak.count} day streak</a></div>
    <h1 class="hx-h">Let’s learn something<br><em>wonderful</em> today</h1>
    <div class="hx-seg" id="hseg" role="tablist">${[['learn', 'Learn'], ['practise', 'Practise'], ['create', 'Explore']].map(([k, t], i) => `<button role="tab" data-g="${k}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>
  </section>
  <section class="hx-cards">
    <a class="hx-hero dark lift" href="${pq[0] ? `#/c/${pq[0].c.key}` : '#/subjects'}">
      <div class="hx-copy"><small>${days ? `${days} days to boards` : 'Exam season'}</small><b>${pq[0] ? esc(pq[0].c.t) : 'Start a chapter'}</b><span>${pq[0] ? `${esc(DB.byId[pq[0].c.sid].name)} · best marks per hour` : 'Pick any subject'}</span>
        <div class="hx-kpi"><i>${strong}/${DB.chapters.length}<small>strong</small></i><i>${answered}<small>answered</small></i><i>${due}<small>cards due</small></i></div></div>
      <span class="hx-art">${pq[0] ? ci(pq[0].c.key, 200) : i3('subjects', 200)}</span><span class="hx-go">${ic('next', 20)}</span></a>
    <div class="hx-grid" id="hgrid">${HOME_TILES.map(([g, k, t, d, tone]) => `<a class="hx-tile ${tone} lift" data-g="${g}" href="${FEATURES[k].href}"><span class="hx-ic">${i3(FEATURES[k].icon, 120)}</span><b>${t}</b><small>${d}</small><span class="hx-go">${ic('next', 16)}</span></a>`).join('')}</div>
  </section>

  <section class="section"><div class="grid g2">
    <div class="card glass row nw" style="gap:14px"><button class="gacha ${used ? 'used' : ''}" id="gacha" aria-label="Open today's Mystery Revision Capsule"><span class="glow"></span><span class="top"></span><span class="bot"></span></button>
      <div class="grow"><b>Mystery Revision Capsule</b><div class="tiny">${used ? 'Opened today — tap to see it again. A new one arrives tomorrow.' : 'One formula, one trap and one quick question. Tap to open.'}</div></div></div>
    <div class="card glass row nw" style="gap:12px">${buddySvg(st.streak.count >= 3 ? 'cheer' : 'happy', 72)}<div class="grow"><div class="speech">${st.streak.count >= 3 ? `${st.streak.count} days in a row — you're on fire!` : st.streak.count ? 'Nice start. Come back tomorrow to grow your streak.' : 'Hi! Study 10 minutes to start your streak.'}</div>
      <div class="row" style="margin-top:8px"><a class="btn sm primary" href="#/buddy">${i3('ai', 18)} Ask Buddy</a><a class="btn sm" href="#/games">${i3('trophy', 18)} Game arcade</a></div></div></div>
  </div><div id="capout"></div></section>
  ${st.watchLater.length ? `<section class="section"><div class="hd"><div><h2>Watch later</h2><p>${navigator.onLine ? 'You are online — these are ready to stream.' : 'Saved for when you are back online.'}</p></div><a class="btn sm ghost" href="#/revise">All ${ic('next', 16)}</a></div><div class="grid g2">${st.watchLater.slice(0, 4).map(w => { const c = chap(w.key), s = DB.byId[w.key.split('/')[0]]; return c ? `<a class="lrow" href="#/c/${w.key}?tab=lectures" style="--sc:${s.color}">${i3('video', 36)}<div class="grow"><b>${esc(w.t || c.t)}</b><small>${esc(s.name)} · ${esc(c.t)}</small></div>${ic('play', 18)}</a>` : ''; }).join('')}</div></section>` : ''}

  ${recent.length ? `<section class="section"><div class="hd"><div><h2>Continue reading</h2></div></div><div class="grid g2">${recent.map(c => { const s = DB.byId[c.sid]; return `<a class="lrow" href="#/c/${c.key}" style="--sc:${s.color}"><span class="num">${c.idx + 1}</span><div class="grow"><b>${esc(c.t)}</b><small>${esc(s.name)} · ${esc(c.sum)}</small></div>${ic('next', 18)}</a>`; }).join('')}</div></section>` : ''}

  <section class="section"><div class="hd"><div><h2>Most marks per hour</h2><p>Weak and untested chapters ranked by how much they can lift your score.</p></div><a class="btn sm ghost" href="#/plan">Full plan ${ic('next', 16)}</a></div>
    <div class="grid g2">${pq.map(({ c, m }) => { const s = DB.byId[c.sid]; return `<a class="lrow" href="#/c/${c.key}" style="--sc:${s.color}">${i3(s.id, 40)}<div class="grow"><b>${esc(c.t)}</b><small>${esc(s.name)} · ${c.sub.length} topics</small></div><span class="tag ${m.k}">${m.label}</span></a>`; }).join('')}</div>
  </section>

  <section class="section"><div class="hd"><div><h2>Your subjects</h2><p>Each subject has its own studio with labs built for how that paper is marked.</p></div></div>
    <div class="grid g4">${DB.subjects.map(s => { const x = subjectStats(s); return `<a class="stile lift" href="#/s/${s.id}" style="--sc:${s.color}">${i3(s.id, 58)}<div><b>${esc(s.name)}</b><div class="meta">${x.n} chapters · ${x.strong} strong</div></div><div class="capsule" role="progressbar" aria-valuenow="${x.p}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(s.name)} mastery"><i style="width:${x.p}%"></i></div></a>`; }).join('')}</div>
  </section>

  <section class="section"><div class="hd"><div><h2>Achievements</h2><p>Themed badges you unlock as you study.</p></div><a class="btn sm" href="#/achievements">All badges ${ic('next', 16)}</a></div>${badges(list().sort((a, b) => b.done - a.done || b.p - a.p).slice(0, 6), 'row8')}</section>
  <p class="tiny" style="text-align:center;margin-top:28px">Everything on this page is stored only on this device. Back it up from Me → Backup.</p>`;
  odometers(root);
  const showG = g => { $$('#hseg button', root).forEach(b => b.classList.toggle('on', b.dataset.g === g)); $$('#hgrid .hx-tile', root).forEach(t => t.hidden = t.dataset.g !== g); };
  $$('#hseg button', root).forEach(b => b.onclick = () => { showG(b.dataset.g); tick('pop'); }); showG('learn');
  $('#gacha', root).onclick = () => openCapsule(root);
}
