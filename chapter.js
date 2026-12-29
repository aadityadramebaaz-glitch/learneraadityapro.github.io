// Chapter studio: Zen reader + 3D + dual-view diagrams + formulas + practice + cards + cheat sheet + blurting + lectures
import { DB, chap, notes, qbank, clips, markRead, srsAdd, mastery, META, wiki, wikiSummary } from '../core/data.js';
import { S, save } from '../core/store.js';
import { esc, i3, ci, ic, $, $$, h, toast, sheet, shuffle } from '../core/util.js';
import { readAloud, stopReading, ttsSupported } from '../core/speech.js';
import { pool, runQuiz } from './quizrun.js';
import { sfx } from '../core/audio.js';

// v4: the Notes page shows ONLY reading material. Flowcharts, diagrams and 3D models open from their own tool pages.
const TABS = [['notes', 'Notes', 'navnotes'], ['formulas', 'Formulas & facts', 'formula'], ['cheat', 'Cheat sheet', 'sheet'], ['wiki', 'Real images', 'wiki']];
const TOOLS = { mindmaps: ['flow', 'Flowchart & mind map', 'mindmap'], models: ['3d', '3D model', 'models3d'], diagrams: ['diagram', 'Diagrams', 'diagram'] };
const CH = { pwicse: 'ICSE Wallah 9 & 10 (PW)', skilluni: 'SkillUni By Abbas', ENGLISHFORALLefa: 'English For All', sirtarunrupani: 'Sir Tarun Rupani', icseclass9and10: 'ICSE Class 9 & 10', ArenaTutorials: 'Arena Tutorials', studywithsudhir: 'Study with Sudhir' };
const STOP = new Set('the and for with that this from are was were which when where what into than then them they their there these those have has had been being also only very more most such each other about over under between both your will would could should shall must does into upon onto because while after before during through'.split(' '));
const kwords = t => [...new Set(String(t).toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || [])].filter(w => !STOP.has(w));

export async function render(root, [sid, cid], params) {
  const s = DB.byId[sid], c = chap(sid + '/' + cid); if (!c) { root.innerHTML = '<div class="empty">Chapter not found</div>'; return; }
  document.documentElement.dataset.s = sid; document.documentElement.style.setProperty('--sc', s.color);
  const TOOL = TOOLS[params.tool]; if (!TOOL) markRead(c.key);
  const hindi = sid === 'hindi'; const lang = hindi ? 'hi' : 'en';
  let tab = TOOL ? TOOL[0] : (TABS.some(t => t[0] === params.tab) ? params.tab : 'notes'); let viewer = null; let disposers = [];
  const m = mastery(c.key);
  root.innerHTML = TOOL ? `
  <div class="ctop" style="margin-top:16px"><a class="crumb" href="#/${params.tool}">${ic('back', 16)} ${esc(TOOL[1])}s</a></div>
  <div class="ptitle tooltitle" style="margin-top:10px;--sc:${s.color}"><span class="cicon">${ci(c.key, 64)}</span><div><span class="kick">${i3(TOOL[2], 20)} ${esc(TOOL[1])} · ${esc(s.name)}</span><h1 ${hindi ? 'lang="hi"' : ''}>${esc(c.t)}</h1></div></div>
  <div id="pane"></div>` : `
  <div class="ctop" style="margin-top:16px"><a class="crumb" href="#/notes/${sid}">${ic('back', 16)} ${esc(s.name)} notes</a><span class="grow"></span><span class="tag ${m.k}">${m.label}</span></div>
  <div class="row nw" style="margin-top:10px;align-items:flex-start"><span class="cicon">${ci(c.key, 60)}</span><div class="grow"><h1 ${hindi ? 'lang="hi"' : ''}>${esc(c.t)}</h1><p class="muted" style="margin:4px 0 0" ${hindi ? 'lang="hi"' : ''}>${esc(c.sum)}</p></div></div>
  <nav class="ntabs" role="tablist" aria-label="Chapter sections">${TABS.map(([k, t, ico]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${i3(ico, 30)}${t}</button>`).join('')}</nav>
  <div id="pane"></div>`;
  const pane = $('#pane', root);
  const N = await notes(sid).then(n => n[cid]).catch(() => null);
  const kill = () => { stopReading(); viewer?.dispose(); viewer = null; disposers.forEach(f => f()); disposers = []; };

  async function show(k) {
    kill(); import('../core/player.js').then(P => P.playerOnTab()); tab = k; $$('.ntabs button', root).forEach(b => { b.classList.toggle('on', b.dataset.t === k); b.setAttribute('aria-selected', b.dataset.t === k); });
    pane.innerHTML = ''; const fn = { notes: tNotes, '3d': t3d, diagram: tDiagram, formulas: tFormulas, practice: tPractice, cards: tCards, cheat: tCheat, blurt: tBlurt, lectures: tLectures, flow: tFlow, wiki: tWiki }[k] || tNotes;
    await fn(pane);
  }
  $$('.ntabs button', root).forEach(b => b.onclick = () => { sfx('open'); show(b.dataset.t); });

  // ---------------- NOTES (Zen reader) ----------------
  async function tNotes(p) {
    const wide = false; // v4: no diagrams/3D mixed into notes
    p.innerHTML = `<div class="split ${wide ? 'on' : ''}"><div>
      <div class="row noprint" style="margin:6px 0 10px"><div class="seg" aria-label="Text size"><button data-fs="-">A−</button><button data-fs="+">A+</button></div>
        <button class="btn sm" id="read">${ic('vol', 16)} Read aloud</button><button class="btn sm" id="hlm">${ic('pen', 16)} Highlight</button><button class="btn sm" id="zen">${ic('expand', 16)} Zen</button><button class="btn sm" id="kws">${ic('spark', 16)} Show keywords</button></div>
      <article class="reader card glass" id="rd" ${hindi ? 'lang="hi"' : ''}></article></div>
      ${wide ? '<aside class="drawer card glass" id="drawer"></aside>' : ''}</div>`;
    const rd = $('#rd', p);
    if (!N) { rd.innerHTML = `<h2>Key points</h2><ul>${c.pts.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; }
    else {
      const terms = new Set(); (N.subs || []).forEach(sb => (sb.defs || []).forEach(d => terms.add(d[0].toLowerCase())));
      const kwMark = t => { let o = esc(t); [...terms].filter(x => x.length > 3).slice(0, 40).forEach(term => { o = o.replace(new RegExp('\\b(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'i'), '<span class="kw">$1</span>'); }); return o; };
      rd.innerHTML = `<h2 style="margin-top:0">Overview</h2><p>${esc(N.ov)}</p>
      ${N.flow?.length ? `<h3>How the ideas connect</h3><ol class="steps">${N.flow.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol>` : ''}
      ${(N.subs || []).map((sb, i) => `<section id="sub${i}" data-sub="${i}"><h2>${i + 1}. ${esc(c.sub[i]?.[0] || 'Topic')}</h2>
        ${sb.intro ? `<p>${esc(sb.intro)}</p>` : ''}
        ${(sb.sec || []).map(x => `<h3>${esc(x.h)}</h3><p>${kwMark(x.p)}</p>${x.b?.length ? `<ul>${x.b.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}`).join('')}
        ${sb.defs?.length ? `<div class="box def"><div class="lbl">${i3('bulb', 22)} Definitions — write these word for word</div><dl class="defs">${sb.defs.map(d => `<dt>${esc(d[0])}</dt><dd>${esc(d[1])}</dd>`).join('')}</dl></div>` : ''}
        ${sb.eq?.length ? `<div class="box eq"><div class="lbl">${i3('formula', 22)} Formulas & equations</div>${sb.eq.map(e => `<div class="formula">${esc(e)}</div>`).join('')}</div>` : ''}
        ${sb.ex ? `<div class="box"><div class="lbl">${i3('target2', 22)} Worked example · step-marking checklist</div><p><b>${esc(sb.ex.q)}</b></p><ol class="steps" data-ex>${(sb.ex.a || []).map(a => `<li><span>${kwMark(a)}</span></li>`).join('')}</ol><div class="tiny">Tick each step you wrote yourself. Board examiners give marks per step; highlighted words are keywords they look for.</div></div>` : ''}
        ${sb.real?.length ? `<h3>In real life</h3><ul>${sb.real.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${sb.mist?.length ? `<div class="box trap"><div class="lbl">${i3('warn', 22)} Error traps — students lose marks here</div><ul>${sb.mist.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
        ${sb.tip ? `<div class="box tip"><div class="lbl">${i3('check', 22)} Examiner tip</div>${esc(sb.tip)}</div>` : ''}
        ${sb.mn ? `<div class="box mn"><div class="lbl">${i3('sparkle', 22)} Memory hook</div>${esc(sb.mn)}</div>` : ''}
        <div class="margins" data-sub="${i}"></div>
        <button class="btn sm ghost noprint" data-addnote="${i}">${ic('plus', 15)} Margin note</button>
        <div class="conf noprint" data-ck="${c.key}#${i}"><span class="tiny grow">How confident do you feel about this topic?</span>${['r', 'a', 'g'].map(k => `<button class="${k}${(S.state.conf[c.key + '#' + i] || '') === k ? ' on' : ''}" data-cf="${k}" aria-label="${{ r: 'Not yet', a: 'Getting there', g: 'Confident' }[k]}" title="${{ r: 'Not yet', a: 'Getting there', g: 'Confident' }[k]}"></button>`).join('')}</div>
      </section>`).join('')}
      ${N.imp?.length ? `<h2>Most likely in the board exam</h2><ul>${N.imp.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${N.q?.length ? `<h2>Long-answer practice</h2><ol>${N.q.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}`;
      $$('ol.steps li', rd).forEach(li => li.onclick = () => { li.classList.toggle('done'); sfx('tap'); });
    }
    // margin notes
    const drawMargins = () => $$('.margins', rd).forEach(box => { const L = (S.state.margin[c.key] || []).filter(n => n.sub == box.dataset.sub); box.innerHTML = L.map((n, k) => `<div class="margin-note">${esc(n.text)} <button class="btn sm ghost" data-del="${n.id}" aria-label="Delete note">${ic('trash', 14)}</button></div>`).join(''); });
    drawMargins();
    rd.addEventListener('click', e => {
      const a = e.target.closest('[data-addnote]'); if (a) { const t = prompt2('Margin note', n => { (S.state.margin[c.key] = S.state.margin[c.key] || []).push({ id: Date.now(), sub: +a.dataset.addnote, text: n }); save(); drawMargins(); }); }
      const d = e.target.closest('[data-del]'); if (d) { S.state.margin[c.key] = (S.state.margin[c.key] || []).filter(n => n.id != d.dataset.del); save(); drawMargins(); }
    });
    // highlights
    applyHighlights(rd, c.key);
    let hlOn = false; const hlb = $('#hlm', p);
    hlb.onclick = () => { hlOn = !hlOn; hlb.classList.toggle('pri', hlOn); toast(hlOn ? 'Select any text to highlight it' : 'Highlight pen off'); };
    const onSel = () => { if (!hlOn) return; const sel = getSelection(); if (!sel.rangeCount || sel.isCollapsed) return; const r = sel.getRangeAt(0); if (!rd.contains(r.commonAncestorContainer)) return; showHlBar(r, cls => { const text = sel.toString().trim(); if (!text) return; wrapRange(r, cls); (S.state.hl[c.key] = S.state.hl[c.key] || []).push({ text, cls }); save(); sel.removeAllRanges(); }); };
    rd.addEventListener('mouseup', onSel); rd.addEventListener('touchend', () => setTimeout(onSel, 50));
    // font size, read aloud, zen
    $$('[data-fs]', p).forEach(b => b.onclick = () => { const v = Math.min(1.5, Math.max(.85, S.state.prefs.font + (b.dataset.fs === '+' ? .08 : -.08))); S.state.prefs.font = +v.toFixed(2); save(); document.documentElement.style.setProperty('--fs', v); });
    const rb = $('#read', p); rb.onclick = () => { if (rb.dataset.on) { stopReading(); rb.dataset.on = ''; rb.innerHTML = ic('vol', 16) + ' Read aloud'; return; } const mode = readAloud(rd, { lang, onEnd: () => { rb.dataset.on = ''; rb.innerHTML = ic('vol', 16) + ' Read aloud'; } }); rb.dataset.on = 1; rb.innerHTML = ic('stop', 16) + ' Stop'; if (mode === 'highlight') toast('No offline voice here — following along with word highlights'); };
    $('#kws', p).onclick = () => { const on = rd.classList.toggle('kwsweep'); $$('.kw', rd).forEach((k, j) => k.style.setProperty('--i', j % 30)); $('#kws', p).classList.toggle('loopon', on); import('../core/fx.js').then(F => F.tick('flip')); };
    rd.addEventListener('click', ev => { const b = ev.target.closest('[data-cf]'); if (!b) return; const box = b.closest('[data-ck]'); const k = box.dataset.ck; S.state.conf[k] = S.state.conf[k] === b.dataset.cf ? '' : b.dataset.cf; save(); $$('button', box).forEach(x => x.classList.toggle('on', x.dataset.cf === S.state.conf[k])); import('../core/fx.js').then(F => F.tick(b.dataset.cf === 'g' ? 'chime' : 'pop')); });
    $('#zen', p).onclick = () => { document.body.classList.toggle('zen'); toast(document.body.classList.contains('zen') ? 'Zen mode on — tap Zen again to exit' : 'Zen mode off'); };
    disposers.push(() => document.body.classList.remove('zen'));
    if (params.sub) setTimeout(() => $('#sub' + params.sub, rd)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    // real Wikipedia image beside every sub-topic heading (online), concept icon offline
    $$('section[data-sub]', rd).forEach(async sec => { const i = +sec.dataset.sub, h2 = sec.querySelector('h2'); if (!h2) return;
      const fig = h(`<figure class="subfig">${ci(c.key, 72)}<figcaption>${esc(c.sub[i]?.[0] || '')}</figcaption></figure>`); h2.after(fig);
      const e = await wikiSummary(c.sub[i]?.[1] || c.sub[i]?.[0], hindi ? ['hi', 'en'] : ['en']);
      if (e?.img && fig.isConnected) { const im = new Image(); im.alt = e.t; im.referrerPolicy = 'no-referrer'; im.onload = () => { fig.firstElementChild.replaceWith(im); fig.classList.add('real'); $('figcaption', fig).textContent = e.t + ' · Wikipedia'; }; im.src = e.img; } });
    // desktop split drawer: 3D / diagram / formulas side by side with notes
    const dr = $('#drawer', p);
    if (dr) {
      dr.innerHTML = `<div class="seg" style="margin-bottom:12px"><button class="on" data-d="dg">Diagram</button><button data-d="3d">3D</button><button data-d="f">Formulas</button></div><div id="dbody"></div>`;
      const body = $('#dbody', dr);
      const sw = async k => { $$('[data-d]', dr).forEach(b => b.classList.toggle('on', b.dataset.d === k)); viewer?.dispose(); viewer = null; body.innerHTML = '';
        if (k === 'dg') { const { chapterDiagram } = await import('../gen/diagrams.js'); const d = chapterDiagram(c); body.innerHTML = `<h3 style="margin-bottom:8px">${esc(d.title)}</h3><div class="dg">${d.svg}</div>`; }
        if (k === '3d') { const { mountViewer } = await import('../three/viewer.js'); viewer = await mountViewer(body, c, s); }
        if (k === 'f') body.innerHTML = factsHTML(); };
      $$('[data-d]', dr).forEach(b => b.onclick = () => sw(b.dataset.d)); sw(S.state.prefs.gfx === 'saver' ? 'dg' : 'dg');
    }
  }

  // ---------------- 3D ----------------
  async function t3d(p) {
    p.innerHTML = `<div class="grid g2" style="margin-top:10px;align-items:start"><div id="v3"></div><div class="card glass"><h3>Parts & topics</h3><p class="tiny">Tap a part in the model, or tap a name to light it up. Use the slicer to cut the model open and X-ray to see inside.</p><div id="plist" class="stack"></div></div></div>`;
    const { mountViewer, partLabels } = await import('../three/viewer.js');
    const L = partLabels(c);
    $('#plist', p).innerHTML = L.map((l, i) => `<div class="lrow" data-i="${i}" style="--sc:${s.color}"><span class="num">${i + 1}</span><div class="grow"><b>${esc(l.name)}</b>${l.desc ? `<small>${esc(l.desc)}</small>` : ''}</div></div>`).join('');
    viewer = await mountViewer($('#v3', p), c, s, { onPick: i => $$('#plist .lrow', p).forEach((r, k) => r.style.outline = k === i % L.length ? '2px solid ' + s.color : '') });
    if (S.state.prefs.gfx === 'saver') toast('Battery Saver is on — 3D renders only while you touch it');
  }

  // ---------------- DIAGRAMS: shaded ↔ exam pencil ↔ hide & test ----------------
  async function tDiagram(p) {
    const D = await import('../gen/diagrams.js');
    const list = [D.chapterDiagram(c), D.chapterMap(c), ...c.sub.slice(0, 6).map((_, i) => D.conceptMap(c, i, N?.subs?.[i]?.defs?.map(d => d[0]) || []))];
    p.innerHTML = `<div class="row" style="margin:10px 0"><div class="seg" id="dm"><button class="on" data-m="">Shaded</button><button data-m="pencil">Exam pencil</button><button data-m="test">Hide & test labels</button></div><span class="tiny" id="dscore"></span></div>
      <div class="grid g2">${list.map((d, i) => `<figure class="card glass" style="margin:0;padding:12px"><figcaption class="row" style="margin-bottom:8px"><b class="grow">${esc(d.title)}</b><button class="iconbtn" data-z="${i}" aria-label="Enlarge">${ic('expand', 16)}</button></figcaption><div class="dg">${d.svg}</div></figure>`).join('')}</div>`;
    const mode = m => { $$('.dg', p).forEach(d => { d.classList.toggle('pencil', m === 'pencil'); d.classList.toggle('test', m === 'test'); $$('text', d).forEach(t => t.classList.remove('rev')); });
      if (m === 'pencil') $$('.dg [stroke]', p).forEach(el => { try { el.style.setProperty('--len', Math.ceil(el.getTotalLength?.() || 1200)); } catch (e) { } });
      $('#dscore', p).textContent = m === 'test' ? 'Say each label aloud, then tap it to check.' : m === 'pencil' ? 'Watch how to draw it — clean lines, labels on the right.' : ''; };
    $$('#dm button', p).forEach(b => b.onclick = () => { $$('#dm button', p).forEach(z => z.classList.toggle('on', z === b)); mode(b.dataset.m); });
    let rev = 0; p.addEventListener('click', e => { const t = e.target.closest('.dg.test text'); if (t && !t.classList.contains('rev')) { t.classList.add('rev'); rev++; sfx('tap'); $('#dscore', p).textContent = `${rev} labels revealed`; } const z = e.target.closest('[data-z]'); if (z) { const d = list[+z.dataset.z]; sheet(d.title, `<div class="dg">${d.svg}</div>`, { wide: true, icon: 'diagram' }); } });
  }

  // ---------------- KEY FACTS / FORMULAS ----------------
  function factsHTML() {
    const eqs = (N?.subs || []).flatMap(sb => sb.eq || []);
    return `${c.f?.length ? `<h3>Formula drawer</h3>${c.f.map(f => `<div class="formula">${esc(f)}</div>`).join('')}` : ''}
      ${eqs.length ? `<h3 style="margin-top:14px">All equations in this chapter</h3>${eqs.map(f => `<div class="formula">${esc(f)}</div>`).join('')}` : ''}
      <h3 style="margin-top:14px">Key points</h3><ul>${c.pts.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }
  function tFormulas(p) { p.innerHTML = `<div class="card glass reader" style="margin-top:10px" ${hindi ? 'lang="hi"' : ''}>${factsHTML()}<button class="btn sub" id="tocards" style="margin-top:12px">${i3('cards', 22)} Turn formulas into flashcards</button></div>`;
    $('#tocards', p).onclick = () => { let n = 0; (c.f || []).forEach((f, i) => { const [a, b] = f.split(/\s*[=:]\s*(.+)/); if (b && srsAdd(c.key + '#f' + i, { f: 'Complete: ' + a + ' = ?', b: f, ch: c.key })) n++; }); c.pts.forEach((x, i) => { if (srsAdd(c.key + '#p' + i, { f: 'Recall a key point from “' + c.t + '” (#' + (i + 1) + ')', b: x, ch: c.key })) n++; }); toast(n ? `${n} cards added to spaced repetition` : 'Already in your deck', 'ok'); }; }

  // ---------------- PRACTICE ----------------
  async function tPractice(p) {
    const all = await pool(sid, cid);
    p.innerHTML = `<div class="row" style="margin:10px 0"><span class="muted">${all.length} questions for this chapter</span><span class="grow"></span><div class="seg" id="qt"><button class="on" data-t="">All types</button><button data-t="C">Concept</button><button data-t="A">Application</button><button data-t="R">Reasoning</button><button data-t="AR">A–R</button><button data-t="CB">Case</button></div></div><div id="qhost"></div>`;
    const go = t => { const qs = shuffle(all.filter(q => !t || q.t === t)).slice(0, 10); if (!qs.length) { $('#qhost', p).innerHTML = '<div class="empty">No questions of this type yet.</div>'; return; } runQuiz($('#qhost', p), qs, { sc: s.color, onDone: () => go(t) }); };
    $$('#qt button', p).forEach(b => b.onclick = () => { $$('#qt button', p).forEach(z => z.classList.toggle('on', z === b)); go(b.dataset.t); }); go('');
  }

  // ---------------- FLASHCARDS (chapter deck) ----------------
  async function tCards(p) {
    const qb = await qbank(sid); const cards = Object.entries(qb[cid] || {}).flatMap(([si, pk]) => (pk.c || []).map((x, k) => ({ id: `${c.key}#c${si}.${k}`, ...x })));
    let i = 0;
    p.innerHTML = `<div class="row" style="margin:10px 0"><span class="muted">${cards.length} cards</span><span class="grow"></span><button class="btn sub" id="addall">${i3('revise', 22)} Add all to spaced repetition</button></div><div id="fc"></div>`;
    const draw = () => { if (!cards.length) { $('#fc', p).innerHTML = '<div class="empty">No cards for this chapter.</div>'; return; } const x = cards[i];
      $('#fc', p).innerHTML = `<div class="flip" id="fl" tabindex="0" role="button" aria-label="Flip card"><div class="in"><div class="f">${esc(x.f)}</div><div class="b">${esc(x.b)}</div></div></div><div class="row" style="justify-content:center;margin-top:14px"><button class="btn" id="pv">${ic('back', 16)}</button><span class="tiny">${i + 1} / ${cards.length} · tap card to flip</span><button class="btn" id="nx">${ic('next', 16)}</button></div>`;
      const fl = $('#fl', p); fl.onclick = fl.onkeydown = e => { if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault?.(); fl.classList.toggle('on'); sfx('tap'); };
      $('#pv', p).onclick = () => { i = (i - 1 + cards.length) % cards.length; draw(); }; $('#nx', p).onclick = () => { i = (i + 1) % cards.length; draw(); }; };
    draw();
    $('#addall', p).onclick = () => { let n = 0; cards.forEach(x => { if (srsAdd(x.id, { f: x.f, b: x.b, ch: c.key })) n++; }); toast(n ? `${n} cards scheduled — review them from Revise` : 'All cards already scheduled', 'ok'); };
  }

  // ---------------- CHEAT SHEET ----------------
  function tCheat(p) {
    p.innerHTML = `<div class="card glass reader" style="margin-top:10px" ${hindi ? 'lang="hi"' : ''}><div class="row"><h2 class="grow" style="margin:0">${esc(c.t)} — one-page sheet</h2><button class="btn sm noprint" id="pr">${ic('print', 16)} Print / save PDF</button></div>
      ${c.f?.length ? `<h3>Formulas</h3>${c.f.map(f => `<div class="formula">${esc(f)}</div>`).join('')}` : ''}
      <h3>Must-know facts</h3><ul>${(N?.cheat || c.pts).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${N?.subs?.some(sb => sb.mist?.length) ? `<h3>Never lose marks on</h3><ul>${N.subs.flatMap(sb => (sb.mist || []).slice(0, 1)).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${N?.subs?.some(sb => sb.mn) ? `<h3>Memory hooks</h3><ul>${N.subs.filter(sb => sb.mn).map(sb => `<li>${esc(sb.mn)}</li>`).join('')}</ul>` : ''}</div>`;
    $('#pr', p).onclick = () => window.print();
  }

  // ---------------- BLURTING / FEYNMAN SCRATCHPAD ----------------
  function tBlurt(p) {
    const keys = [...(N?.flow || []), ...(N?.cheat || c.pts)].slice(0, 14);
    p.innerHTML = `<div class="grid g2" style="margin-top:10px;align-items:start"><div class="card glass"><h3>Blurt everything you remember</h3><p class="tiny">Close your notes. Write all you can recall about “${esc(c.t)}” — definitions, formulas, examples. Then compare.</p><textarea id="bl" rows="12" placeholder="Start typing from memory…" ${hindi ? 'lang="hi"' : ''}>${esc(S.state.blurt[c.key] || '')}</textarea><div class="row" style="margin-top:10px"><button class="btn pri" id="cmp">Compare with key points</button><span class="tiny" id="wc"></span></div></div><div class="card glass" id="res"><div class="empty">${i3('mindmap', 84)}<p>Your gaps will appear here after you compare.</p></div></div></div>`;
    const bl = $('#bl', p), wc = $('#wc', p); const upd = () => { wc.textContent = (bl.value.match(/\S+/g) || []).length + ' words'; S.state.blurt[c.key] = bl.value; save(); }; bl.oninput = upd; upd();
    $('#cmp', p).onclick = () => { const mine = new Set(kwords(bl.value)); let got = 0;
      const rows = keys.map(k => { const kw = kwords(k); const hit = kw.filter(w => mine.has(w) || [...mine].some(m => m.length > 4 && (m.startsWith(w.slice(0, 5)) || w.startsWith(m.slice(0, 5))))); const ok = kw.length && hit.length / kw.length >= .45; if (ok) got++; return `<li style="color:${ok ? 'var(--ok)' : 'inherit'}">${ok ? '✓ ' : '○ '}${esc(k)}</li>`; });
      $('#res', p).innerHTML = `<h3>You recalled ${got} of ${keys.length} key ideas (${Math.round(got / keys.length * 100)}%)</h3><p class="tiny">Green = covered. Hollow circles are your hidden gaps — reread those first.</p><ul>${rows.join('')}</ul>`; sfx(got / keys.length > .6 ? 'win' : 'open'); };
  }

  // ---------------- LECTURES (optional, needs internet) ----------------
  async function tLectures(p) {
    const C = await clips().catch(() => ({})); const e = C[c.key];
    const P = await import('../core/player.js'); P.wireOnline();
    const ctx = { key: c.key, sid, cid, chap: c, color: s.color, entry: e };
    const full = (e?.full || []).map(v => ({ ...v, sub: null }));
    const subs = Object.entries(e?.sub || {}).map(([i, L]) => [+i, L.slice(0, 2).map(v => ({ ...v, sub: +i }))]);
    const ask = S.state.prefs.askStream;
    p.innerHTML = `<div class="card glass" style="margin-top:10px"><div class="row"><div class="grow"><h3 style="margin:0">Lectures</h3><p class="tiny" style="margin:4px 0 0">Streams only when you tap play · use your own downloaded file · offline study card when there's no signal</p></div>
      <label class="row nw tiny"><input type="checkbox" id="askS" ${ask ? 'checked' : ''} style="width:18px;height:18px"> Ask before streaming</label></div>
      ${e ? `${full.length ? `<h3 style="margin-top:14px">Full chapter</h3><div class="grid g2" id="vf">${full.map(v => P.videoCard(v, ctx)).join('')}</div>` : ''}${subs.map(([i, L]) => `<h3 style="margin-top:16px">${esc(c.sub[i]?.[0] || 'Topic')}</h3><div class="grid g2" data-vs="${i}">${L.map(v => P.videoCard(v, ctx)).join('')}</div>`).join('')}` : '<div class="empty">No lecture timestamps for this chapter.</div>'}
      <p class="tiny" style="margin-top:14px">Videos belong to their creators (${[...new Set([...(e?.full || []), ...Object.values(e?.sub || {}).flat()].map(v => CH[v.ch] || v.ch))].map(esc).join(', ')}). Played with YouTube's privacy-enhanced player; nothing is downloaded by the app.</p></div>`;
    const vf = $('#vf', p); if (vf) P.bindCards(vf, full, ctx);
    subs.forEach(([i, L]) => P.bindCards($(`[data-vs="${i}"]`, p), L, ctx));
    $('#askS', p).onchange = ev => { S.state.prefs.askStream = ev.target.checked; save(); show('lectures'); };
  }

  // ---------------- FLOWCHART + MIND MAP ----------------
  function tFlow(p) {
    const steps = N?.flow?.length ? N.flow : c.pts.slice(0, 6);
    p.innerHTML = `<div class="row" style="margin:10px 0"><div class="seg" id="fm"><button class="on" data-m="mm">Mind map</button><button data-m="fc">Flowchart</button></div><span class="grow"></span><button class="btn sm" id="fz">${ic('expand', 15)} Full screen</button></div><div class="card glass" id="fbody" style="padding:14px;overflow:auto"></div>`;
    const body = $('#fbody', p);
    const draw = m => { $$('#fm button', p).forEach(b => b.classList.toggle('on', b.dataset.m === m)); body.innerHTML = m === 'mm' ? mindMap() : `<div class="flowv">${steps.map((x, i) => `${i ? '<div class="ar"></div>' : ''}<div class="fb" style="animation-delay:${i * .08}s" ${hindi ? 'lang="hi"' : ''}><span class="tag" style="margin-right:6px">${i + 1}</span>${esc(x)}</div>`).join('')}</div>`; };
    $$('#fm button', p).forEach(b => b.onclick = () => { sfx('tap'); draw(b.dataset.m); });
    $('#fz', p).onclick = () => sheet(c.t, body.innerHTML, { wide: true, icon: 'flow' });
    draw('mm');
  }
  function mindMap() {
    const subs = c.sub.slice(0, 8), n = subs.length || 1, W = 900, H = 640, cx = W / 2, cy = H / 2, R = 210;
    const wrap = (t, mx) => { const w = String(t).split(/\s+/), L = []; let cur = ''; w.forEach(x => { if ((cur + ' ' + x).trim().length > mx) { L.push(cur.trim()); cur = x; } else cur += ' ' + x; }); if (cur.trim()) L.push(cur.trim()); return L.slice(0, 3); };
    let g = '';
    subs.forEach((sb, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / n, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * .82;
      g += `<path d="M${cx},${cy} Q${(cx + x) / 2 + Math.sin(a) * 40},${(cy + y) / 2 - Math.cos(a) * 40} ${x},${y}" stroke="url(#mmg)" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>`;
      const leaves = (N?.subs?.[i]?.defs || []).slice(0, 2).map(d => d[0]);
      leaves.forEach((lf, j) => { const b = a + (j ? .32 : -.32), lx = cx + Math.cos(b) * (R + 150), ly = cy + Math.sin(b) * (R + 120) * .82;
        g += `<line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="${s.color}" stroke-width="2" stroke-dasharray="4 4" opacity=".7"/><g transform="translate(${lx},${ly})"><rect x="-70" y="-15" width="140" height="30" rx="15" fill="var(--card-solid)" stroke="${s.color}" stroke-opacity=".6"/><text text-anchor="middle" y="5" font-size="12" font-weight="600" fill="var(--ink2)">${esc(String(lf).slice(0, 22))}</text></g>`; });
      const L = wrap(sb[0], 18);
      g += `<g transform="translate(${x},${y})" filter="url(#mms)"><rect x="-84" y="${-14 - L.length * 8}" width="168" height="${28 + L.length * 16}" rx="18" fill="url(#mmb)" stroke="rgba(255,255,255,.5)"/><text text-anchor="middle" font-size="13.5" font-weight="800" fill="#fff">${L.map((l, k) => `<tspan x="0" y="${(k - (L.length - 1) / 2) * 16 + 5}">${esc(l)}</tspan>`).join('')}</text></g>`;
    });
    const T = wrap(c.t, 16);
    return `<svg class="mm" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mind map of ${esc(c.t)}" ${hindi ? 'lang="hi"' : ''}><defs>
      <linearGradient id="mmg" x1="0" x2="1"><stop offset="0" stop-color="${s.color}"/><stop offset="1" stop-color="#22D3EE"/></linearGradient>
      <linearGradient id="mmb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}"/><stop offset="1" stop-color="#2a1b6e"/></linearGradient>
      <radialGradient id="mmc" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="${s.color}"/><stop offset="1" stop-color="#1a1040"/></radialGradient>
      <filter id="mms" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="${s.color}" flood-opacity=".45"/></filter></defs>
      ${g}<g filter="url(#mms)"><circle cx="${cx}" cy="${cy}" r="92" fill="url(#mmc)" stroke="#fff" stroke-opacity=".6" stroke-width="2"/><text text-anchor="middle" font-size="17" font-weight="800" fill="#fff">${T.map((l, k) => `<tspan x="${cx}" y="${cy + (k - (T.length - 1) / 2) * 20 + 6}">${esc(l)}</tspan>`).join('')}</text></g></svg>`;
  }

  // ---------------- ENCYCLOPEDIA (Wikipedia REST API online, bundled extracts offline) ----------------
  async function tWiki(p) {
    const langs = hindi ? ['hi', 'en'] : ['en'];
    const items = [[c.wiki || c.t, c.t, -1], ...c.sub.map((x, i) => [x[1] || x[0], x[0], i])];
    p.innerHTML = `<p class="muted" style="margin:10px 0">${navigator.onLine !== false ? 'Real photos and diagrams from Wikipedia for this chapter and every sub-topic.' : 'You are offline — real images load when you reconnect. Offline text is shown where available.'}</p>
      <div class="wgal">${items.map(([w, n, i]) => `<article class="wcard glass ${i < 0 ? 'big' : ''}" data-i="${i}"><div class="wimg">${ci(c.key, 96)}</div><div class="wtx"><span class="kick">${i < 0 ? 'Chapter' : 'Topic ' + (i + 1)}</span><h3 ${hindi ? 'lang="hi"' : ''}>${esc(n)}</h3><p class="tiny wx">Loading…</p></div></article>`).join('')}</div>
      <p class="tiny" style="margin-top:12px">Images and text: Wikipedia / Wikimedia Commons (CC BY-SA). Tap a card to read more.</p>`;
    const W = await wiki().catch(() => ({}));
    $$('.wcard', p).forEach(async (card, n) => {
      const [title, name] = items[n]; let e = await wikiSummary(title, langs);
      if (!e) { const k = W[title] ? title : Object.keys(W).find(z => z.toLowerCase() === String(title).toLowerCase()); if (k) e = { t: W[k].t || k, x: W[k].x, img: '', url: '' }; }
      if (!card.isConnected) return;
      const tx = $('.wx', card); tx.textContent = e ? String(e.x).slice(0, 260) + (String(e.x).length > 260 ? '…' : '') : 'No encyclopedia entry yet.';
      if (e?.img) { const im = new Image(); im.alt = e.t; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.onload = () => { const w = $('.wimg', card); w.innerHTML = ''; w.append(im); w.classList.add('real'); }; im.src = e.img; }
      if (e) card.onclick = () => sheet(e.t, `${e.img ? `<img class="wfull" src="${esc(e.img)}" alt="" referrerpolicy="no-referrer">` : ''}<div class="reader" ${hindi ? 'lang="hi"' : ''}>${String(e.x).split(/\n+/).slice(0, 8).map(x => `<p>${esc(x)}</p>`).join('')}</div>${e.url ? `<p class="tiny"><a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">Full article on Wikipedia ↗</a></p>` : ''}`, { icon: 'wiki', wide: true });
    });
  }


  await show(tab);
  return () => { kill(); import('../core/player.js').then(P => P.destroyPlayer()); };
}

// small in-app prompt (native prompt() is blocked in some embedded viewers)
function prompt2(title, cb) {
  const s = sheet(title, `<textarea id="pt" rows="4" placeholder="Type your note…"></textarea><div class="row" style="margin-top:10px"><button class="btn pri" id="ok">Save</button></div>`, { icon: 'notes' });
  setTimeout(() => $('#pt', s.el).focus(), 60);
  $('#ok', s.el).onclick = () => { const v = $('#pt', s.el).value.trim(); if (v) cb(v); s.close(); };
}
function showHlBar(range, cb) {
  document.querySelector('.hlbar')?.remove();
  const r = range.getBoundingClientRect(); const bar = h(`<div class="hlbar" role="toolbar" aria-label="Highlight colour"><button style="background:#FFE27A" data-c="">Y</button><button style="background:#FFB3D6" data-c="pk">P</button><button style="background:#9EF0C4" data-c="gr">G</button><button data-c="ul"><u>U</u></button><button data-x>${ic('x', 14)}</button></div>`);
  bar.style.left = Math.max(8, Math.min(innerWidth - 230, r.left)) + 'px'; bar.style.top = Math.max(8, r.top - 52) + 'px'; document.body.append(bar);
  bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (!b.hasAttribute('data-x')) cb(b.dataset.c); bar.remove(); };
  setTimeout(() => document.addEventListener('mousedown', function f(e) { if (!bar.contains(e.target)) { bar.remove(); document.removeEventListener('mousedown', f); } }), 0);
}
function wrapRange(r, cls) { try { const m = document.createElement('mark'); m.className = 'hl ' + cls; m.append(r.extractContents()); r.insertNode(m); } catch (e) { } }
function applyHighlights(root, key) {
  (S.state.hl[key] || []).forEach(({ text, cls }) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const i = n.textContent.indexOf(text); if (i >= 0) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + text.length); wrapRange(r, cls); break; } }
  });
}
