// Learners Pro — Games hub (#/games) and game player (#/game/<id>). Six offline engines.
import { S, save } from '../core/store.js';
import { DB, qbank, priorityQueue, addMistake, logWrong } from '../core/data.js';
import { $, $$, esc, i3, ic, shuffle, toast } from '../core/util.js';
import { tick, confetti, buddySvg, odometers } from '../core/fx.js';
import { GAMES, MATH, UNITS, BIO_SEQ, GEO_SORT, ENGL_ERR, JAVA_T, numOpts, pick } from '../games/data.js';

const best = id => S.state.games[id]?.best || 0;
function record(id, score) {
  const g = S.state.games[id] || (S.state.games[id] = { best: 0, plays: 0 });
  g.plays++; const nb = score > g.best; if (nb) g.best = score; g.last = score; save(); return nb;
}

export async function render(root, m) {
  const id = m?.[0];
  if (!id) return hub(root);
  const G = GAMES[id]; if (!G) { root.innerHTML = `<div class="empty">${i3('warn', 80)}<h2>Game not found</h2><a class="btn" href="#/games">All games</a></div>`; return; }
  const s = G.sid ? DB.byId[G.sid] : null; document.documentElement.dataset.s = s?.id || '';
  const color = s?.color || '#FF4F9A';
  root.innerHTML = `<div style="--sc:${color};margin-top:18px"><a class="crumb" href="#/games" style="display:inline-flex;gap:6px;align-items:center">${ic('back', 16)} Arcade</a>
    <section class="ghead">${i3(G.icon, 72)}<div class="grow"><small style="font-weight:800;letter-spacing:.12em;text-transform:uppercase">${s ? esc(s.name) : 'Exam battle'}</small><h1>${esc(G.name)}</h1><small>Best ${best(id)} · played ${S.state.games[id]?.plays || 0}×</small></div></section>
    <div class="card gstage" id="gh"></div></div>`;
  const host = $('#gh', root);
  let stop = null;
  const start = async () => { stop?.(); stop = await ENG[id](host, finish) || null; };
  const finish = (score, max, extra = '') => {
    stop?.(); stop = null;
    const nb = record(id, score); tick(nb ? 'win' : 'chime');
    const mood = score >= max * .7 ? 'cheer' : score >= max * .4 ? 'happy' : 'wink';
    host.innerHTML = `<div class="center" style="padding:10px 0"><div class="buddybar" style="justify-content:center">${buddySvg(mood, 84)}<div class="speech">${nb ? 'New personal best! 🎉' : score >= max * .7 ? 'Brilliant run!' : 'Nice effort — one more round?'}</div></div>
      <h2 style="margin:10px 0 2px"><span data-odo="${score}">0</span> <small class="tiny">/ ${max}</small></h2><div class="tiny">Best ${best(id)} · played ${S.state.games[id].plays}×</div>${extra}
      <div class="row" style="justify-content:center;margin-top:14px"><button class="btn primary" id="again">${ic('refresh', 18)} Play again</button><a class="btn" href="#/games">More games</a></div></div>`;
    odometers(host); if (nb || score >= max * .7) setTimeout(() => confetti($('h2', host)), 80);
    $('#again', host).onclick = start;
  };
  host.innerHTML = `<div class="center" style="padding:16px 0"><p style="max-width:52ch;margin:0 auto 14px">${esc(G.blurb)}</p><button class="btn primary" id="go">${ic('play', 18)} Start</button></div>`;
  $('#go', host).onclick = start;
  return () => stop?.();
}

function hub(root) {
  document.documentElement.dataset.s = '';
  const L = Object.entries(GAMES), plays = Object.values(S.state.games).reduce((a, g) => a + (g.plays || 0), 0), medals = L.filter(([id]) => best(id) > 0).length;
  const open = S.state.mistakes.filter(m => !m.fixed).length;
  const tile = ([id, G]) => { const s = G.sid ? DB.byId[G.sid] : null; const sc = s?.color || (id === 'boss' ? '#FF3D6E' : '#8B6CFF');
    return `<a class="gtile tilt" href="#/game/${id}" style="--sc:${sc}">${best(id) ? `<span class="medal">★ ${best(id)}</span>` : ''}<div class="art">${i3(G.icon, 96)}</div>
      <div class="body"><b ${G.sid === 'hindi' ? 'lang="hi"' : ''}>${esc(G.name)}</b><small ${G.sid === 'hindi' ? 'lang="hi"' : ''}>${esc(G.blurb)}</small>
      <div class="meta"><span class="sub">${s ? esc(s.name) : id === 'boss' ? `${open} notebook questions` : 'All subjects'}</span><span class="play">${ic('play', 18)}</span></div></div></a>`; };
  root.innerHTML = `<section class="arcade-hero">${i3('games', 220, 'big')}<span class="kick" style="color:#fff">Learners Pro arcade</span><h1>Play. Score. Remember.</h1><p>One game for every subject plus two exam battles. All offline, all scored.</p>
    <div class="stats"><span>${i3('games', 22)} ${plays} plays</span><span>${i3('medal', 22)} ${medals}/${L.length} medals</span><span>${i3('boss', 22)} ${open} mistakes to beat</span></div></section>
    <div class="section"><div class="hd"><h2>Exam battles</h2></div><div class="gtiles">${L.filter(([, g]) => g.test).map(tile).join('')}</div></div>
    <div class="section"><div class="hd"><h2>Subject games</h2></div><div class="gtiles">${L.filter(([, g]) => !g.test).map(tile).join('')}</div></div>`;
  import('./subjects.js').then(M => M.tilt(root));
}

// ---------------- shared bits ----------------
const head = (extra = '') => `<div class="row nw" style="margin-bottom:12px"><span class="tag" id="gs">Score 0</span><span class="combo" id="gc" hidden>×1</span><span class="grow"></span>${extra}<span class="tag" id="gt"></span></div>`;
function timer(host, secs, onEnd, onTick) {
  const t0 = performance.now(); let dead = false;
  const iv = setInterval(() => { const left = Math.max(0, secs - (performance.now() - t0) / 1000); const el = $('#gt', host); if (el) el.textContent = `${Math.ceil(left)}s`; onTick?.(secs - left, left); if (left <= 0) { clearInterval(iv); if (!dead) onEnd(); } }, 250);
  return () => { dead = true; clearInterval(iv); };
}
function mcq(host, q, onAns) {
  const box = $('#gq', host);
  box.innerHTML = `${q.tag ? `<span class="foil" style="display:inline-block;margin-bottom:8px">${esc(q.tag)}</span>` : ''}<div class="${q.code ? '' : 'qtext'}" style="font-weight:700;margin-bottom:10px">${q.code ? `<div class="tiny" style="margin-bottom:6px">What does this print?</div><pre class="code" style="white-space:pre-wrap;margin:0">${esc(q.code)}</pre>` : esc(q.q)}</div>
    <div class="grid g2">${q.o.map((o, k) => `<button class="opt" data-k="${k}"><b>${'ABCD'[k]}</b> ${esc(o)}</button>`).join('')}</div><div id="gx" class="tiny" style="min-height:20px;margin-top:8px"></div>`;
  $$('.opt', box).forEach(b => b.onclick = () => {
    const k = +b.dataset.k, ok = k === q.a; $$('.opt', box).forEach(x => x.disabled = true);
    b.classList.add(ok ? 'ok' : 'bad'); if (!ok) $$('.opt', box)[q.a].classList.add('ok');
    $('#gx', box).textContent = q.x || ''; tick(ok ? 'ok' : 'bad'); if (!ok && !q.mref) logWrong(q, k, 'Game'); onAns(ok, k);
  });
}
async function qbankQs(sids, n = 40) {
  const out = [];
  for (const sid of sids) { const qb = await qbank(sid).catch(() => ({})); for (const [ch, subs] of Object.entries(qb)) for (const [si, p] of Object.entries(subs)) (p.q || []).forEach(q => out.push({ ...q, key: sid + '/' + ch, sub: +si, s: sid })); }
  return shuffle(out).slice(0, n).map(q => { const idx = shuffle(q.o.map((_, i) => i)); return { ...q, o: idx.map(i => q.o[i]), a: idx.indexOf(q.a) }; });
}

// Quick-fire engine: timed MCQs with combo. opts.ghost = pace line from your best.
function quickfire(host, next, done, { secs = 60, ghost = 0, max = 0 } = {}) {
  let score = 0, combo = 0, n = 0, right = 0;
  host.innerHTML = head() + (ghost ? `<div class="row nw tiny" style="margin:-4px 0 10px">You <div class="hp" style="flex:1"><i id="me" style="width:0%"></i></div> Ghost <div class="hp" style="flex:1"><i id="gg" style="width:0%;background:linear-gradient(180deg,#d8ccff,#8b5cf6)"></i></div></div>` : '') + `<div id="gq"></div>`;
  const cap = Math.max(ghost, 1) * 1.4;
  const ask = async () => { const q = await next(); if (!q) return end(); n++; mcq(host, q, ok => {
    if (ok) { combo++; right++; score += 10 * Math.min(combo, 5); } else combo = 0;
    $('#gs', host).textContent = `Score ${score}`; const c = $('#gc', host); c.hidden = combo < 2; c.textContent = `×${Math.min(combo, 5)}`; c.classList.toggle('hot', combo >= 4);
    if (ghost) $('#me', host).style.width = Math.min(100, score / cap * 100) + '%';
    setTimeout(() => { if (!dead) ask(); }, ok ? 450 : 1300);
  }); };
  let dead = false;
  const end = () => { if (dead) return; dead = true; stopT(); done(score, max || Math.max(score, n * 50, 100), `<p class="tiny">${right} right out of ${n}${ghost ? ` · ghost scored ${ghost}` : ''}</p>`); };
  const stopT = timer(host, secs, end, el => { if (ghost) { const g = $('#gg', host); if (g) g.style.width = Math.min(100, ghost * el / secs / cap * 100) + '%'; } });
  ask();
  return () => { dead = true; stopT(); };
}

// Memory match: flip two tiles, find pairs.
function memory(host, pairs, done) {
  const tiles = shuffle(pairs.flatMap(([a, b], i) => [[a, i], [b, i]]));
  let open = [], found = 0, miss = 0, lock = false;
  host.innerHTML = head() + `<div class="tiles">${tiles.map(([t, i], k) => `<button class="tile hidden" data-k="${k}" data-p="${i}" aria-label="Hidden tile">${esc(t)}</button>`).join('')}</div>`;
  const stopT = timer(host, 120, () => done(Math.max(0, found * 10 - miss * 2), pairs.length * 10));
  $$('.tile', host).forEach(b => b.onclick = () => {
    if (lock || !b.classList.contains('hidden')) return; b.classList.remove('hidden'); b.removeAttribute('aria-label'); tick('flip'); open.push(b);
    if (open.length < 2) return; const [x, y] = open; open = [];
    if (x.dataset.p === y.dataset.p) { found++; tick('ok'); setTimeout(() => { x.classList.add('done'); y.classList.add('done'); }, 350); $('#gs', host).textContent = `Pairs ${found}/${pairs.length}`; if (found === pairs.length) { stopT(); setTimeout(() => done(Math.max(0, found * 10 - miss * 2), pairs.length * 10, `<p class="tiny">${miss} wrong flips</p>`), 500); } }
    else { miss++; lock = true; x.classList.add('bad'); y.classList.add('bad'); setTimeout(() => { [x, y].forEach(t => { t.classList.add('hidden'); t.classList.remove('bad'); }); lock = false; }, 800); }
  });
  return stopT;
}

// Ordering: tap items in the correct sequence.
function order(host, rounds, done, { label = s => s } = {}) {
  let r = 0, score = 0, max = rounds.reduce((a, [, L]) => a + L.length, 0);
  host.innerHTML = head() + `<div id="gq"></div>`;
  const draw = () => {
    if (r >= rounds.length) return done(score, max);
    const [t, L] = rounds[r]; let at = 0, err = 0;
    $('#gq', host).innerHTML = `<h3 style="margin:0 0 4px">${esc(t)}</h3><p class="tiny" style="margin:0 0 10px">Tap in order, first to last · round ${r + 1}/${rounds.length}</p><ol class="steps" id="done" style="margin:0 0 10px"></ol><div class="seqlist">${shuffle(L.map((x, i) => [x, i])).map(([x, i]) => `<button class="btn" data-i="${i}">${esc(typeof x === 'string' ? x : x[0])}</button>`).join('')}</div>`;
    $$('.seqlist button', host).forEach(b => b.onclick = () => {
      if (+b.dataset.i === at) { tick('snap'); const x = L[at]; $('#done', host).insertAdjacentHTML('beforeend', `<li><span>${esc(label(x))}</span></li>`); b.remove(); at++; score++; $('#gs', host).textContent = `Score ${score}`; if (at === L.length) { tick(err ? 'chime' : 'win'); r++; setTimeout(draw, 700); } }
      else { if (!err) logWrong({ q: `Put in order: ${t}`, ans: L.map(label).join(' → ') }, -1, 'Sequence game'); err++; score = Math.max(0, score - 1); tick('bad'); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); }
    });
  };
  draw(); return null;
}

// Sort into bins: tap an item card, then a bin.
function sorter(host, set, done) {
  const items = shuffle(set.items); let i = 0, score = 0;
  host.innerHTML = head() + `<h3 style="margin:0 0 8px">${esc(set.t)}</h3><div class="center"><span class="tile" id="cur" style="display:inline-grid;place-items:center;min-width:220px;cursor:default"></span></div><div class="bins">${set.bins.map((b, k) => `<button class="bin" data-b="${k}"><h4>${esc(b)}</h4><div class="bl"></div></button>`).join('')}</div>`;
  const show = () => { if (i >= items.length) return done(score, items.length); $('#cur', host).textContent = items[i][0]; };
  $$('.bin', host).forEach(b => b.onclick = () => {
    if (i >= items.length) return; const [t, k] = items[i], ok = +b.dataset.b === k; tick(ok ? 'ok' : 'bad');
    const tgt = $$('.bin', host)[k]; $('.bl', tgt).insertAdjacentHTML('beforeend', `<span class="tag" style="${ok ? '' : 'background:color-mix(in oklab,var(--bad) 22%,transparent)'}">${esc(t)}</span>`);
    if (ok) score++; else { toast(`“${t}” goes in ${set.bins[k]}`); logWrong({ q: `Where does “${t}” go? (${set.t})`, o: set.bins, a: k }, +b.dataset.b, 'Sort game'); } i++; $('#gs', host).textContent = `Score ${score}`; show();
  });
  show(); return null;
}

// Bubbles: tap the bubble carrying the right answer.
function bubbles(host, next, done, { secs = 60 } = {}) {
  host.innerHTML = head() + `<div class="qtext center" id="bp" style="font-weight:800;margin-bottom:8px"></div><div class="bubbles" id="bb"></div>`;
  const bb = $('#bb', host); let score = 0, combo = 0, raf = 0, dead = false, cur = null, live = [];
  const W = () => bb.clientWidth, H = () => bb.clientHeight;
  const spawn = () => {
    cur = next(); $('#bp', host).textContent = cur.q; bb.innerHTML = ''; live = [];
    const n = cur.o.length, size = Math.min(92, W() / n - 8);
    cur.o.forEach((t, k) => { const b = document.createElement('button'); b.className = 'bub2'; b.textContent = t; b.style.width = b.style.height = size + 'px';
      const o = { b, x: (k + .5) * W() / n - size / 2 + (Math.random() - .5) * 10, y: H() + Math.random() * 60, v: 0.6 + Math.random() * 0.7, ph: Math.random() * 6, k };
      b.onclick = () => hit(o); bb.append(b); live.push(o); });
  };
  const hit = o => { if (dead) return; const ok = o.k === cur.a; o.b.classList.add('pop'); tick(ok ? 'pop' : 'bad');
    if (ok) { combo++; score += 10 * Math.min(combo, 5); setTimeout(spawn, 260); } else { combo = 0; o.b.disabled = true; logWrong(cur, o.k, 'Bubble game'); }
    $('#gs', host).textContent = `Score ${score}`; const c = $('#gc', host); c.hidden = combo < 2; c.textContent = `×${Math.min(combo, 5)}`; };
  const loop = t => { if (dead) return; let esc = 0; live.forEach(o => { o.y -= o.v * (1 + score / 600); o.b.style.transform = `translate(${o.x + Math.sin(t / 600 + o.ph) * 8}px,${o.y}px)`; if (o.y < -100) esc++; });
    if (live.length && esc === live.length) { combo = 0; tick('bad'); spawn(); } raf = requestAnimationFrame(loop); };
  const stopT = timer(host, secs, () => { stop(); done(score, Math.max(score, 300)); });
  const stop = () => { dead = true; cancelAnimationFrame(raf); stopT(); };
  spawn(); raf = requestAnimationFrame(loop); return stop;
}

// Error spotter.
function spotter(host, items, done) {
  let i = 0, score = 0; const L = shuffle(items).slice(0, 10);
  host.innerHTML = head() + `<div id="gq"></div>`;
  const draw = () => {
    if (i >= L.length) return done(score, L.length * 10);
    const [s, w, fix, rule] = L[i]; const words = s.split(' '); const wi = words.indexOf(w); let tries = 0;
    $('#gq', host).innerHTML = `<p class="tiny" style="margin:0 0 8px">Tap the wrong word · ${i + 1}/${L.length}</p><div class="sentence">${words.map((x, k) => `<button data-k="${k}">${esc(x)}</button>`).join('')}</div><div id="gx" style="min-height:44px;margin-top:10px"></div>`;
    $$('.sentence button', host).forEach(b => b.onclick = () => {
      const k = +b.dataset.k; if (k === wi) { b.classList.add('right'); score += tries ? 5 : 10; tick('ok'); $('#gx', host).innerHTML = `<div class="explain"><b>${esc(w.replace(/[.,]$/, ''))} → ${esc(fix)}</b> · ${esc(rule)}</div>`; $$('.sentence button', host).forEach(x => x.disabled = true); $('#gs', host).textContent = `Score ${score}`; i++; setTimeout(draw, 1700); }
      else { if (!tries) logWrong({ q: `Find the error: ${s}`, ans: `${w} → ${fix} (${rule})` }, -1, 'Error spotter'); tries++; b.classList.add('wrong'); tick('bad'); }
    });
  };
  draw(); return null;
}

// Boss round: 3 minutes, 3 hearts, boss HP. Mistake-notebook questions turn green when beaten.
async function boss(host, done) {
  const conv = (m, tag) => { const idx = shuffle(m.o.map((_, i) => i)); return { q: m.q, o: idx.map(i => m.o[i]), a: idx.indexOf(m.a), x: m.x, mref: m, tag }; };
  const open = S.state.mistakes.filter(m => !m.fixed && m.o?.length);
  // every unfixed mistake is in; ones you got wrong more often appear up to 3 times
  const weighted = shuffle(open.flatMap(m => Array(Math.min(3, m.times || 1)).fill(m)));
  const seen = new Set(), mis = []; weighted.forEach((m, i) => { mis.push(conv(m, seen.has(m) ? 'Notebook · again' : 'From your notebook')); seen.add(m); });
  const recent = S.state.mistakes.filter(m => m.fixed && m.o?.length && Date.now() - (m.at || 0) < 14 * 864e5).slice(0, 10).map(m => conv(m, 'Fixed recently · re-check'));
  mis.push(...recent);
  const weak = priorityQueue(4).map(p => p.c.key);
  const sids = [...new Set(weak.map(k => k.split('/')[0]))];
  const extra = (await qbankQs(sids.length ? sids : DB.subjects.map(s => s.id), 200)).filter(q => !weak.length || weak.includes(q.key)).slice(0, 30);
  const Q = [...shuffle(mis), ...extra]; if (Q.length < 5) Q.push(...await qbankQs(DB.subjects.map(s => s.id), 20));
  let hp = 100, hearts = 3, combo = 0, n = 0, fixed = 0, dead = false;
  host.innerHTML = `<div class="row nw" style="margin-bottom:10px">${buddySvg('think', 54)}<div class="grow"><div class="tiny">Exam Boss</div><div class="hp" id="bhp"><i style="width:100%;background:linear-gradient(180deg,#ffb3b3,#ef4444)"></i></div></div><span class="combo" id="gc" hidden>×1</span><span class="tag" id="hearts">❤❤❤</span><span class="tag" id="gt"></span></div><div id="gq"></div>`;
  const end = win => { if (dead) return; dead = true; stopT(); save(); done(Math.round((100 - hp) + hearts * 10 + (win ? 30 : 0)), 160, `<p class="tiny">${win ? 'Boss defeated!' : hp <= 0 ? '' : 'The boss survived this time.'} ${fixed ? `${fixed} mistake${fixed > 1 ? 's' : ''} turned green in your notebook.` : ''}</p>`); };
  const ask = () => { if (dead) return; const q = Q[n++ % Q.length]; mcq(host, q, ok => {
    if (ok) { combo++; hp = Math.max(0, hp - (8 + Math.min(combo, 5) * 2)); if (q.mref && !q.mref.fixed) { q.mref.fixed = true; fixed++; } }
    else { combo = 0; hearts--; }
    $('#bhp i', host).style.width = hp + '%'; $('#hearts', host).textContent = '❤'.repeat(Math.max(0, hearts)) + '♡'.repeat(3 - Math.max(0, hearts));
    const c = $('#gc', host); c.hidden = combo < 2; c.textContent = `×${Math.min(combo, 5)}`; c.classList.toggle('hot', combo >= 4);
    if (hp <= 0) return setTimeout(() => end(true), 500); if (hearts <= 0) return setTimeout(() => end(false), 900);
    setTimeout(ask, ok ? 500 : 1400);
  }); };
  const stopT = timer(host, 180, () => end(false));
  ask(); return () => { dead = true; stopT(); };
}

// ---------------- per-game wiring ----------------
const ENG = {
  math: (h, d) => quickfire(h, () => pick(MATH)(), d),
  phy: (h, d) => memory(h, shuffle(UNITS).slice(0, 6), d),
  bio: (h, d) => order(h, shuffle(BIO_SEQ).slice(0, 3), d),
  geo: (h, d) => sorter(h, pick(GEO_SORT), d),
  engl: (h, d) => spotter(h, ENGL_ERR, d),
  async chem(h, d) {
    const { E } = await import('../labs/ptable.js'); const L = E.map(e => [e.s, e.n]);
    return bubbles(h, () => { const [s, n] = pick(L); const o = shuffle([s, ...shuffle(L.filter(x => x[0] !== s)).slice(0, 3).map(x => x[0])]); return { q: `Pop the symbol for ${n}`, o, a: o.indexOf(s) }; }, d);
  },
  async hist(h, d) {
    const { EV } = await import('../labs/timeline.js');
    const rounds = [0, 1, 2].map(() => { const L = shuffle(EV.filter((e, i, A) => A.findIndex(x => x[1] === e[1]) === i)).slice(0, 5).sort((a, b) => a[1] - b[1]); return ['Earliest to latest', L.map(e => [e[3], e[1]])]; });
    return order(h, rounds, d, { label: x => `${x[1]} — ${x[0]}` });
  },
  async hindi(h, d) {
    const { DK } = await import('../labs/vyakaran.js');
    const v = DK.vilom[1].map(([a, b]) => [a, b]), p = DK.paryay[1].map(([a, b]) => [a, b.split(',')[0].trim()]);
    return memory(h, shuffle([...shuffle(v).slice(0, 4), ...shuffle(p).slice(0, 2)]), d);
  },
  async lit(h, d) { const Q = await qbankQs(['lit'], 60); let i = 0; return quickfire(h, async () => Q[i++ % Q.length], d); },
  async comp(h, d) {
    const { makeRun } = await import('../labs/java.js');
    const gen = () => { for (let tries = 0; tries < 6; tries++) { const src = pick(JAVA_T)(); try { const R = makeRun(src, ''); let n = 0; while (!R.gen.next().done && ++n < 5000); const out = R.out.join('').trim(); if (!out) continue; return { code: src, ...distract(out), x: `Output: ${out}` }; } catch (e) { } } return null; };
    return quickfire(h, async () => gen(), d, { secs: 90 });
  },
  boss: (h, d) => boss(h, d),
  async duel(h, d) { const Q = await qbankQs(DB.subjects.map(s => s.id), 80); let i = 0; return quickfire(h, async () => Q[i++ % Q.length], d, { ghost: best('duel') }); },
};
function distract(out) {
  const set = new Set([out]); const num = out.match(/-?\d+(\.\d+)?/g);
  for (let g = 0; set.size < 4 && g < 40; g++) {
    let v = out;
    if (num) { const t = pick(num); const d = pick([1, -1, 2, 10, -2]); v = out.replace(t, String(t.includes('.') ? (+t + d).toFixed(1) : +t + d)); }
    else if (/^[A-D]+$/.test(out)) v = pick(['A', 'B', 'C', 'D', 'AB', 'BC', 'CD', 'BCD', 'ABCD', 'CDD', 'BD']);
    else v = [out.toLowerCase(), out.split('').reverse().join(''), out.slice(0, -1), out + out.slice(-1), out.slice(1)][g % 5];
    set.add(v);
  }
  while (set.size < 4) set.add(out + ' ' + set.size);
  const o = shuffle([...set]); return { o, a: o.indexOf(out) };
}
export { numOpts };
