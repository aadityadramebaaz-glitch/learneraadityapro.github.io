// Learners Pro — app shell + router. Views and labs are separate modules loaded on demand.
import { initStore, S, touchStreak, persistStorage } from './core/store.js';
import { loadIndex, DB, META } from './core/data.js';
import { checkNew } from './core/achieve.js';
import { applyPrefs } from './core/theme.js';
import { $, $$, h, esc, i3, ci, ic, sheet, debounce, toast } from './core/util.js';
import { sfx } from './core/audio.js';
import { stopReading } from './core/speech.js';

import { FEATURES, drawerGroups, dockIds } from './core/nav.js';

const ROUTES = [
  [/^#\/subjects$/, () => import('./views/subjects.js')],
  [/^#\/s\/(\w+)$/, () => import('./views/subject.js')],
  [/^#\/v\/(\w+)\/([\w-]+)/, () => import('./views/video.js')],
  [/^#\/notes$/, () => import('./views/notes.js')],
  [/^#\/notes\/(\w+)$/, () => import('./views/notes.js')],
  [/^#\/c\/(\w+)\/([\w-]+)/, () => import('./views/chapter.js')],
  [/^#\/practice$/, () => import('./views/practice.js')],
  [/^#\/quiz\/(\w+)\/?([\w-]*)/, () => import('./views/quiz.js')],
  [/^#\/mock\/(\w+)$/, () => import('./views/mock.js')],
  [/^#\/tests$/, () => import('./views/tests.js')],
  [/^#\/mistakes$/, () => import('./views/mistakes.js')],
  [/^#\/diary$/, () => import('./views/diary.js')],
  [/^#\/revise$/, () => import('./views/revise.js')],
  [/^#\/cards\/?(\w*)$/, () => import('./views/cards.js')],
  [/^#\/plan$/, () => import('./views/plan.js')],
  [/^#\/focus$/, () => import('./views/focus.js')],
  [/^#\/progress$/, () => import('./views/progress.js')],
  [/^#\/(customise|themes)$/, () => import('./views/customise.js')],
  [/^#\/home$/, () => import('./views/home.js')],
  [/^#\/all$/, () => import('./views/all.js')],
  [/^#\/me$/, () => import('./views/me.js')],
  [/^#\/credits$/, () => import('./views/credits.js')],
  [/^#\/labs$/, () => import('./views/labs.js')],
  [/^#\/lab\/(\w+)$/, () => import('./views/lab.js')],
  [/^#\/cheat\/(\w+)$/, () => import('./views/cheat.js')],
  [/^#\/wiki\/(.+)$/, () => import('./views/wiki.js')],
  [/^#\/games$/, () => import('./views/games.js')],
  [/^#\/game\/(\w+)$/, () => import('./views/games.js')],
  [/^#\/buddy$/, () => import('./views/buddy.js')],
  [/^#\/(mindmaps|models|diagrams|pdf)$/, () => import('./views/tools.js')],
  [/^#\/(mindmaps|models|diagrams)\/(\w+)\/([\w-]+)$/, () => import('./views/toolview.js')],
  [/^#\/quickref$/, () => import('./views/quickref.js')],
  [/^#\/doubts$/, () => import('./views/doubts.js')],
  [/^#\/achievements$/, () => import('./views/achievements.js')],
];

let cleanup = null, navSeq = 0;
export function level() {
  const st = S.state, q = Object.values(st.quiz || {}); const ans = q.reduce((a, x) => a + (x.n || 0), 0), ok = q.reduce((a, x) => a + (x.c || 0), 0);
  const xp = ans * 2 + ok * 3 + Object.keys(st.read || {}).length * 20 + Object.keys(st.watched || {}).length * 10 + (st.pomo?.sessions || 0) * 15 + Object.values(st.games || {}).reduce((a, g) => a + (g.plays || 0) * 10, 0) + Object.keys(st.srs || {}).length * 2 + (st.streak?.best || 0) * 5 + (st.xp || 0);
  let lv = 1, need = 200, base = 0; while (xp >= base + need) { base += need; lv++; need = 200 + lv * 60; }
  return { xp, lv, into: xp - base, need };
}
export function renderDock() {
  const d = $('#dock'); if (!d) return;
  d.innerHTML = dockIds().map((k, i) => { const f = FEATURES[k]; return `<a href="${f.href}" data-k="${k}" class="${i === 2 ? 'mid' : ''}" aria-label="${f.label}"><span class="dic">${i3(f.icon, i === 2 ? 40 : 30)}</span><span class="dl">${f.label}</span></a>`; }).join('');
  markNav(location.hash.split('?')[0] || '#/');
}
// Slim sidebar (reference style): compact logo row, small section labels, 14px rows, subtle active row,
// a collapsible "All-in-one" group, settings at the bottom. On desktop it can collapse to an icon rail.
function drawerHTML() {
  const L = level(), collapsed = !!S.state.prefs.rail;
  const row = k => { const f = FEATURES[k]; return `<a class="ditem" href="${f.href}" data-k="${k}" title="${f.label}"><span class="dic">${i3(f.icon, 26)}</span><span class="dtx">${f.label}</span></a>`; };
  const allOpen = !!S.state.prefs.allOpen;
  const subs = [['#/tests', 'mock', 'Mock tests'], ['#/revise', 'cards', 'Flashcards'], ['#/plan', 'examplan', 'Exam planner'], ['#/diary', 'diary', 'Mistake diary'], ['#/quickref', 'quickref', 'Quick reference'], ['#/cheat/phy', 'sheet', 'Cheat sheets'], ['#/home', 'home', 'Home dashboard']];
  return `<div class="dh"><a class="dlogo" href="#/progress" id="logoBtn" aria-label="Open your progress, level ${L.lv}" title="Your progress">${i3('logo', 30)}<span class="dname">Learners Pro</span><span class="lvchip">Lv.${L.lv}</span></a>
      <button class="dcol" id="railBtn" aria-label="${collapsed ? 'Expand' : 'Collapse'} sidebar" title="${collapsed ? 'Expand' : 'Collapse'}">${ic(collapsed ? 'next' : 'chevL', 16)}</button></div>
    <div class="dsearch">${ic('search', 16)}<input type="search" id="dq" placeholder="Search" aria-label="Jump to a subject or topic" autocomplete="off"></div><div class="dres" id="dres"></div>
    <nav class="dlist" aria-label="All sections">
      ${drawerGroups().map(([g, ks]) => `<div class="dgrp">${g}</div>${ks.map(row).join('')}`).join('')}
      <div class="dgrp">All-in-one</div>
      <div class="dfold ${allOpen ? 'open' : ''}"><div class="ditem-row">${row('all')}<button class="dexp" id="allExp" aria-expanded="${allOpen}" aria-label="Show tools">${ic('chevD', 14)}</button></div>
        <div class="dsub">${subs.map(([h2, icn, t]) => `<a href="${h2}" class="dsi">${i3(icn, 20)}<span>${t}</span></a>`).join('')}<a href="#/all" class="dsi more">${ic('grid', 14)}<span>See everything</span></a></div></div>
      <div class="dgrp">Settings</div>${row('themes')}${row('settings')}
    </nav>
    <div class="dfoot"><span class="dot"></span><span>Works offline · no account</span></div>`;
}
export function renderRail() { const dr = $('#sdrawer'); if (!dr) return; dr.innerHTML = drawerHTML(); document.body.classList.toggle('rail', !!S.state.prefs.rail && isWide()); wireDrawer(); markNav(location.hash.split('?')[0] || '#/'); }
const isWide = () => matchMedia('(min-width: 1024px) and (orientation: landscape)').matches;
export function openDrawer(on = true) {
  const dr = $('#sdrawer'), ov = $('#drawerOv'); if (!dr) return;
  if (isWide()) { on = false; }
  if (on) { renderRail(); sfx('open'); }
  dr.classList.toggle('on', on); ov.classList.toggle('on', on); document.body.classList.toggle('drawer-open', on); dr.setAttribute('aria-hidden', isWide() ? 'false' : String(!on)); $('#menuBtn')?.setAttribute('aria-expanded', on);
  if (on && !matchMedia('(pointer: coarse)').matches) setTimeout(() => $('#dq')?.focus({ preventScroll: true }), 120);
}
function wireDrawer() {
  const dr = $('#sdrawer');
  dr.querySelectorAll('a').forEach(a => a.addEventListener('click', () => openDrawer(false)));
  $('#railBtn').onclick = () => { if (!isWide()) { openDrawer(false); return; } S.state.prefs.rail = !S.state.prefs.rail; import('./core/store.js').then(m => m.save()); renderRail(); };
  $('#allExp').onclick = e => { e.preventDefault(); const f = e.currentTarget.closest('.dfold'); f.classList.toggle('open'); S.state.prefs.allOpen = f.classList.contains('open'); e.currentTarget.setAttribute('aria-expanded', S.state.prefs.allOpen); import('./core/store.js').then(m => m.save()); };
  const inp = $('#dq'), out = $('#dres');
  inp.oninput = () => {
    const q = inp.value.trim().toLowerCase(); if (q.length < 2) { out.innerHTML = ''; return; }
    const hits = [];
    DB.subjects.forEach(s => { if (s.name.toLowerCase().includes(q)) hits.push([`#/s/${s.id}`, s.name, 'Subject', i3(s.id, 28)]); s.chapters.forEach(c => { if (c.t.toLowerCase().includes(q)) hits.push([`#/s/${s.id}?c=${c.id}`, c.t, s.name + ' · chapter', ci(c.key, 28)]); (c.sub || []).forEach((t, i) => { if (t[0].toLowerCase().includes(q)) hits.push([`#/v/${s.id}/${c.id}?sub=${i}`, t[0], s.name + ' · ' + c.t, ci(c.key, 28)]); }); }); });
    Object.entries(FEATURES).forEach(([k, f]) => { if (f.label.toLowerCase().includes(q)) hits.push([f.href, f.label, 'Section', i3(f.icon, 28)]); });
    out.innerHTML = hits.slice(0, 12).map(([h2, t, m, im]) => `<a href="${h2}">${im}<span>${esc(t)}<small>${esc(m)}</small></span></a>`).join('') || '<div class="tiny" style="padding:8px">No match — try the search button at the top.</div>';
    out.querySelectorAll('a').forEach(a => a.onclick = () => openDrawer(false));
  };
}
function markNav(path) {
  $$('#dock a, .ditem').forEach(a => { const f = FEATURES[a.dataset.k]; a.classList.toggle('on', !!f && f.re.test(path)); });
}
// Opening animation only (no logo): a glossy 3D book opens, pages fan out, the theme's
// world grows (stars, leaves, petals or bubbles) and floating 3D icons orbit in, then the app opens.
function splash() {
  const p = S.state.prefs; if (p.splash === false || p.gfx === 'saver' || matchMedia('(prefers-reduced-motion: reduce)').matches || sessionSeen) return;
  sessionSeen = true;
  const fl = ['subjects', 'buddy', 'explore', 'games', 'notes', 'models3d', 'practice', 'timer'];
  const el = document.createElement('div'); el.className = 'splash v5'; el.setAttribute('role', 'presentation');
  el.innerHTML = `<div class="sp-sky"></div><div class="sp-rays"></div>
    <div class="sp-parts">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * .18}s;--s:${.6 + (i % 5) * .2}"></i>`).join('')}</div>
    <div class="sp-orbit">${fl.map((k, i) => `<span style="--a:${i * 45}deg;--d:${.9 + i * .07}s">${i3(k, 64)}</span>`).join('')}</div>
    <div class="sp-book"><div class="cv l"></div><div class="cv r"></div>${Array.from({ length: 7 }, (_, i) => `<div class="pg" style="--k:${i}"></div>`).join('')}<div class="glow"></div></div>
    <div class="sp-ring"></div><div class="sp-ring r2"></div>
    <button class="skip">Skip</button>`;
  document.body.append(el);
  let gone = false; const done = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 700); };
  el.querySelector('.skip').onclick = done; el.onclick = done;
  requestAnimationFrame(() => el.classList.add('go')); setTimeout(() => sfx('chime'), 900); setTimeout(() => el.classList.add('p3'), 2900); setTimeout(done, 3500);
}
let sessionSeen = false;
function frame() {
  const app = $('#app');
  app.innerHTML = `<div class="sky" aria-hidden="true"><i></i><i></i><i></i><b></b><span class="env e1"></span><span class="env e2"></span><span class="env e3"></span></div><div class="frame">
    <div class="main">
      <header class="topbar">
        <button class="tbtn" id="menuBtn" aria-label="Open menu" aria-expanded="false" aria-controls="sdrawer"><span class="bars"><i></i><i></i><i></i></span></button>
        <a class="ttl" href="#/home" id="homeLink" aria-label="Learners Pro home"><img src="assets/icons/logo.webp" alt="" width="28" height="28"><span>Learners Pro</span></a>
        <span class="sp" style="flex:1"></span>
        <button class="tbtn" id="openSearch" aria-label="Search all chapters and topics" title="Search (/)">${ic('search', 18)}</button>
        <a class="tbtn" href="#/themes" aria-label="Themes and colours" title="Themes & colours">${i3('palette', 24)}</a>
      </header>
      <main id="view" tabindex="-1"></main>
    </div>
    <nav class="dock" id="dock" aria-label="Main tabs"></nav>
  </div>
  <div class="drawer-ov" id="drawerOv"></div><aside class="sdrawer" id="sdrawer" aria-hidden="true" aria-label="Menu"></aside>`;
  renderDock(); renderRail(); openDrawer(false);
  matchMedia('(min-width: 1024px) and (orientation: landscape)').addEventListener?.('change', () => { openDrawer(false); renderRail(); });
  $('#openSearch').onclick = openSearch;
  $('#menuBtn').onclick = () => openDrawer(!$('#sdrawer').classList.contains('on'));
  $('#drawerOv').onclick = () => openDrawer(false);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sdrawer')?.classList.contains('on')) openDrawer(false); if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); } });
  // swipe from the left edge opens the menu
  let sx = null; addEventListener('touchstart', e => { const x = e.touches[0].clientX; sx = x < 24 ? x : null; }, { passive: true });
  addEventListener('touchmove', e => { if (sx != null && e.touches[0].clientX - sx > 60) { sx = null; openDrawer(true); } }, { passive: true });
}

async function route() {
  const seq = ++navSeq; const hash = location.hash || '#/';
  stopReading(); if ($('#sdrawer')?.classList.contains('on')) openDrawer(false);
  if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
  if (/^#?\/?$/.test(hash.split('?')[0])) { location.replace('#/home'); return; }
  const [path, qs] = hash.split('?'); const params = Object.fromEntries(new URLSearchParams(qs || ''));
  let match = null, loader = null;
  for (const [re, ld] of ROUTES) { const m = path.match(re); if (m) { match = m; loader = ld; break; } }
  const top = '#' + (path.split('/')[1] || '');
  markNav(path); document.body.dataset.page = (path.split('/')[1] || 'home'); const lv = $('#sdrawer .lvchip'); if (lv) lv.textContent = 'Lv.' + level().lv;
  const view = $('#view');
  if (!loader) { view.innerHTML = `<div class="empty">${i3('explore', 84)}<h2>Page not found</h2><p><a href="#/">Go home</a></p></div>`; return; }
  try {
    const mod = await loader(); if (seq !== navSeq) return;
    view.innerHTML = ''; view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); document.documentElement.removeAttribute('data-s'); document.documentElement.style.removeProperty('--sc');
    const r = await mod.render(view, match.slice(1), params);
    if (seq !== navSeq) { typeof r === 'function' && r(); return; }
    cleanup = typeof r === 'function' ? r : null;
    window.scrollTo({ top: 0, behavior: 'instant' }); view.focus({ preventScroll: true });
    try { checkNew().slice(0, 2).forEach((a, i) => setTimeout(() => toast('Achievement unlocked: ' + a.t, 'ok'), 500 + i * 900)); } catch (e) { console.warn(e); }
  } catch (e) {
    console.error(e); view.innerHTML = `<div class="empty">${i3('warn', 84)}<h2>Something went wrong</h2><p class="muted">${esc(e.message)}</p><p><a class="btn" href="./">Reload</a> <a class="btn ghost" href="#/me">Repair cache</a></p></div>`;
  }
}

// ---------- global search ----------
let worker = null, qid = 0;
// Search runs in a Web Worker; sandboxed previews (opaque origin) forbid workers, so fall back to the same code in-thread.
class SearchHub extends EventTarget {
  constructor() { super(); this.q = []; this.mod = null; this.real = null;
    try { this.real = new Worker(new URL('./workers/search.worker.js', import.meta.url), { type: 'module' });
      this.real.onmessage = e => this.dispatchEvent(new MessageEvent('message', { data: e.data }));
      this.real.onerror = () => this.local(); } catch (e) { this.local(); }
    this.ok = setTimeout(() => { if (!this.alive) this.local(); }, 4000);
    this.addEventListener('message', () => { this.alive = true; });
  }
  local() { if (this.mod) return; try { this.real && this.real.terminate(); } catch (e) {} this.real = null;
    this.mod = import('./workers/search.worker.js').then(m => { m.setPost(d => setTimeout(() => this.dispatchEvent(new MessageEvent('message', { data: d })))); this.q.forEach(x => m.handle({ data: x })); this.q = []; return m; }); }
  postMessage(m) { if (this.real) { this.q.push(m); this.real.postMessage(m); } else if (this.mod) this.mod.then(x => x.handle({ data: m })); else this.q.push(m); }
}
export function searchWorker() { if (!worker) { worker = new SearchHub(); worker.postMessage({ type: 'build' }); } return worker; }
function openSearch() {
  const w = searchWorker();
  const POP = ['lens formula', 'mitosis', '1857 revolt', 'mole concept', 'quadratic equations', 'photosynthesis', 'प्रकाश', 'arrays in java'];
  const JUMP = [['#/notes', 'notes', 'Notes'], ['#/practice', 'practice', 'Practice'], ['#/buddy', 'buddy', 'Buddy AI'], ['#/doubts', 'doubt', 'Doubt Solver'], ['#/mistakes', 'mist', 'Mistake log'], ['#/achievements', 'achieve', 'Achievements']];
  const s = sheet('Search', `<div class="sx">
    <div class="sx-bar">${i3('search2', 34)}<input type="search" id="sq" placeholder="Search chapters, topics, formulas…" autocomplete="off" aria-label="Search query"><button class="sx-clr" id="sclr" aria-label="Clear" hidden>${ic('x', 16)}</button></div>
    <div class="sx-fil" id="sfil"><button class="on" data-s="">${i3('subjects', 22)}<span>All</span></button>${DB.subjects.map(x => `<button data-s="${x.id}" style="--sc:${x.color}">${i3(x.id, 22)}<span ${x.id === 'hindi' ? 'lang="hi"' : ''}>${esc(META[x.id].short)}</span></button>`).join('')}</div>
    <div class="sx-stat"><i class="sx-dot"></i><span id="sstat">Getting your offline library ready…</span></div>
    <div id="sidle"><h4 class="sx-h">Popular searches</h4><div class="sx-pop">${POP.map(q => `<button data-q="${esc(q)}" ${/[\u0900-\u097F]/.test(q) ? 'lang="hi"' : ''}>${ic('search', 13)}${esc(q)}</button>`).join('')}</div>
      <h4 class="sx-h">Jump to</h4><div class="sx-jump">${JUMP.map(([h, icn, t], i) => `<a href="${h}" style="--i:${i}">${i3(icn, 44)}<span>${t}</span></a>`).join('')}</div></div>
    <div class="sx-res" id="sres"></div></div>`, { icon: 'search2', full: true, cls: 'sx-sheet' });
  const inp = $('#sq', s.el), out = $('#sres', s.el), stat = $('#sstat', s.el), idle = $('#sidle', s.el), clr = $('#sclr', s.el); let sid = '';
  setTimeout(() => inp.focus(), 80);
  const run = debounce(() => { const q = inp.value.trim(); clr.hidden = !q; idle.hidden = !!q; if (!q) { out.innerHTML = ''; return; } out.innerHTML = '<div class="sx-load"><i></i><i></i><i></i></div>'; w.postMessage({ type: 'query', id: ++qid, q, sid }); }, 120);
  inp.oninput = run; clr.onclick = () => { inp.value = ''; run(); inp.focus(); };
  $$('[data-q]', s.el).forEach(b => b.onclick = () => { inp.value = b.dataset.q; run(); });
  $$('#sfil button', s.el).forEach(c => c.onclick = () => { $$('#sfil button', s.el).forEach(x => x.classList.toggle('on', x === c)); sid = c.dataset.s; run(); });
  const mark = (t, q) => { let o = esc(t); q.split(/\s+/).filter(x => x.length > 1).forEach(k => { o = o.replace(new RegExp('(' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); }); return o; };
  const onmsg = e => {
    const m = e.data; if (m.type === 'progress' || m.type === 'ready') { stat.textContent = m.type === 'ready' ? `${m.n.toLocaleString()} items ready offline · typo-friendly · Roman → Hindi` : `Indexing… ${m.n.toLocaleString()} items`; s.el.querySelector('.sx-stat')?.classList.toggle('ok', m.type === 'ready'); }
    if (m.type === 'results' && m.id === qid) {
      out.innerHTML = m.results.length ? `<h4 class="sx-h">${m.results.length} result${m.results.length === 1 ? '' : 's'}</h4>` + m.results.map((r, i) => `<a class="sx-item" href="${r.route}" style="--sc:${DB.byId[r.sid]?.color || '#7B5CFF'};--i:${i}"><span class="sx-ic">${i3(r.sid || 'search', 36)}</span><span class="sx-tx"><span class="sx-kind">${esc(r.kind)}${r.sid ? ' · ' + esc(DB.byId[r.sid].name) : ''}</span><b>${mark(r.title, m.q)}</b><small>${mark(r.text || '', m.q)}</small></span>${ic('next', 16)}</a>`).join('') : `<div class="sx-empty">${i3('search2', 72)}<b>No matches for “${esc(m.q)}”</b><small>Try a shorter word or another subject.</small></div>`;
    }
  };
  w.addEventListener('message', onmsg); w.postMessage({ type: 'build' });
  s.el.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) s.close(); });
  const old = s.close; s.close = () => { w.removeEventListener('message', onmsg); old(); };
}

async function boot() {
  const mode = await initStore(); applyPrefs();
  if (S.state.prefs.scape && S.state.prefs.scape !== 'off') { const go = () => { import('./core/audio.js').then(A => A.soundscape(S.state.prefs.scape, S.state.prefs.scapeVol ?? .5)); removeEventListener('pointerdown', go); }; addEventListener('pointerdown', go); }
  try { await loadIndex(); } catch (e) { $('#app').innerHTML = `<div class="empty">${i3('offline', 84)}<h2>Content could not load</h2><p>Open the app once from its folder or server so it can cache itself.</p></div>`; return; }
  frame(); splash(); touchStreak(0); addEventListener('hashchange', route); route();
  document.addEventListener('click', e => { if (e.target.closest('.btn,.chip,.opt,.ntabs button,#dock a,.ditem,.orbbtn,.topic')) sfx('tap'); }, { passive: true });
  import('./core/player.js').then(P => P.wireOnline());
  // study-minute counter (only while the tab is visible)
  setInterval(() => { if (!document.hidden) touchStreak(1); }, 60000);
  // service worker + persistent storage
  if ('serviceWorker' in navigator && location.protocol !== 'file:') { try { await navigator.serviceWorker.register('sw.js'); } catch (e) { console.info('SW not available here', e.message); } }
  persistStorage();
  console.info('Learners Pro ready · storage:', mode);
}
boot();
