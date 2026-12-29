// Buddy AI Pro — works offline from the built-in notes; online it mixes several free, open,
// no-sign-up AI endpoints (OpenAI-compatible) and, optionally, the student's own free-tier keys.
// Auto = race the free lanes, fastest good answer wins. Council = 3 lanes answer, one merges.
import { S, save } from '../core/store.js';
import { DB, srsDue, priorityQueue, chap, logWrong } from '../core/data.js';
import { $, $$, esc, i3, ic, sheet, toast, shuffle, dayDiff, today } from '../core/util.js';
import { buddySvg, tick, confetti } from '../core/fx.js';
import { searchWorker } from '../main.js';
import { pool, optsShuffled } from './quizrun.js';


// OpenAI-compatible endpoints. Free tiers and model names change — every field is editable in setup.
export const PROVIDERS = [
  { id: 'gemini', name: 'Google Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash', where: 'Google AI Studio' },
  { id: 'groq', name: 'Groq', base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-20b', where: 'console.groq.com' },
  { id: 'openrouter', name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-oss-20b:free', where: 'openrouter.ai (models ending in :free)' },
  { id: 'cloudflare', name: 'Cloudflare Workers AI', base: 'https://api.cloudflare.com/client/v4/accounts/{account}/ai/v1', model: '@cf/meta/llama-3.1-8b-instruct', where: 'Cloudflare dashboard → Workers AI (needs account ID)', acct: true },
  { id: 'cohere', name: 'Cohere', base: 'https://api.cohere.ai/compatibility/v1', model: 'command-r7b-12-2024', where: 'dashboard.cohere.com (trial key)' },
  { id: 'sambanova', name: 'SambaNova', base: 'https://api.sambanova.ai/v1', model: 'gpt-oss-120b', where: 'cloud.sambanova.ai' },
  { id: 'nvidia', name: 'NVIDIA NIM', base: 'https://integrate.api.nvidia.com/v1', model: 'meta/llama-3.1-8b-instruct', where: 'build.nvidia.com' },
  { id: 'zai', name: 'Z.AI (GLM)', base: 'https://api.z.ai/api/paas/v4', model: 'glm-4.5-flash', where: 'z.ai open platform' },
  { id: 'ollama', name: 'Ollama (this computer)', base: 'http://localhost:11434/v1', model: 'llama3.2', where: 'runs fully offline on your own PC', nokey: true },
];
export const FREE = [
  { id: 'stonechat', name: 'FreeLLM Stonechat', base: 'https://flm.stonech.at/v1', model: 'auto' },
  { id: 'kilo', name: 'Kilo Gateway (free)', base: 'https://ai-gateway.kilo.ai/api/v1', model: 'kilo-auto/free' },
  { id: 'pollinations', name: 'Pollinations', base: 'https://text.pollinations.ai/openai', model: 'openai' },
  { id: 'apisfree', name: 'APIsFreeLLM', base: 'https://api.apisfreellm.com/v1', model: 'free-ai' },
  { id: 'ovh', name: 'OVHcloud AI Endpoints (Llama 3.3 70B)', base: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1', model: 'Meta-Llama-3_3-70B-Instruct' },
].map(p => ({ ...p, free: true, nokey: true }));
const AMODES = { auto: ['Smart', 'Fastest free AI · notes when offline', 'ai'], council: ['Council', '3 AIs answer, one merges the best', 'brain'], notes: ['Offline', 'Only your built-in notes · no internet', 'offline'], hints: ['Hints only', 'Guides you with hints, not answers', 'bulb'] };
const soc = () => A().socratic || A().mode === 'hints';
const cool = {}; // lane id -> time it may be tried again (after a failure)
const freeOn = () => FREE.filter(p => A().free?.[p.id] !== false && !(cool[p.id] > Date.now()));
const lanes = () => [...ready(), ...freeOn()];
const A = () => S.state.ai;
const cfg = id => A().prov[id] || (A().prov[id] = { key: '', model: '', on: false, acct: '' });
const ready = () => PROVIDERS.filter(p => { const c = A().prov[p.id]; return c?.on && (p.nokey || c.key) && (!p.acct || c.acct); });

const SYS = `You are "Buddy", a warm, encouraging ICSE Class 10 tutor for an Indian student (CISCE board, 2026-27 syllabus).
Rules: be accurate and concise (under 180 words unless asked); use board-exam wording, keywords and SI units; show numbered steps for numericals;
give one memory hook or exam tip at the end. If NOTES are supplied, prefer them and do not contradict them. If unsure, say so.
Use simple Markdown (**bold**, bullet lists). Never use LaTeX or $ signs — write formulas in plain text like F = m × a. Never ask for personal information.`;
const SOC = `\nSOCRATIC MODE: do not give the final answer straight away. Ask one short guiding question at a time and give a small hint, so the student works it out.`;

// ---------------- search helper (local notes) ----------------
function localSearch(q, full = true) {
  return new Promise(res => { const w = searchWorker(), id = 'b' + Math.random(); const on = e => { if (e.data.type === 'results' && e.data.id === id) { w.removeEventListener('message', on); res(e.data.results); } }; w.addEventListener('message', on); w.postMessage({ type: 'query', id, q, full }); setTimeout(() => { w.removeEventListener('message', on); res([]); }, 6000); });
}
const STOP = /\b(what|is|are|the|a|an|of|explain|define|definition|meaning|tell|me|about|please|why|how|does|do|give|formula|for|quiz|test|on|in|and|to|can|you|i|my)\b/gi;
const topicOf = q => q.replace(STOP, ' ').replace(/[?!.,]/g, ' ').replace(/\s+/g, ' ').trim();

// ---------------- tiny safe Markdown ----------------
const TEX = { times: '×', cdot: '·', div: '÷', tau: 'τ', theta: 'θ', lambda: 'λ', mu: 'μ', omega: 'ω', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', pi: 'π', rho: 'ρ', sigma: 'σ', pm: '±', approx: '≈', neq: '≠', leq: '≤', geq: '≥', rightarrow: '→', to: '→', degree: '°', circ: '°', infty: '∞', sqrt: '√' };
const detex = t => String(t).replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+)\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g, (_, a, b, c, d) => (a || b || c || d))
  .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)').replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\([A-Za-z]+)/g, (m, w) => TEX[w] ?? w).replace(/\^\{([^}]*)\}/g, '^$1').replace(/_\{([^}]*)\}/g, '_$1').replace(/[{}]/g, '');
const md = t => esc(detex(t)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/^#{1,4}\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*•]\s+(.+)$/gm, '• $1').replace(/\n/g, '<br>');

// ---------------- offline brain ----------------
async function offline(q) {
  const ql = q.toLowerCase(); const st = S.state;
  if (/\b(plan|today|what should i|schedule|study next)\b/.test(ql)) {
    const pq = priorityQueue(3), due = srsDue().length, days = dayDiff(today(), st.profile.examDate);
    return { html: `<b>Your plan for today</b>${days > 0 ? ` · ${days} days to your first paper` : ''}<ol style="margin:6px 0 0 18px;padding:0">${due ? `<li>Review ${due} due flashcards (~${Math.ceil(due / 6)} min) — <a href="#/cards">open cards</a></li>` : ''}${pq.map(p => `<li><a href="#/c/${p.c.key}">${esc(p.c.t)}</a> · ${esc(DB.byId[p.c.sid].name)} (${esc(p.m.label.toLowerCase())}) — read, then a 10-question quiz</li>`).join('')}<li>Finish with a <a href="#/game/boss">3-minute Boss Round</a></li></ol>`, mood: 'happy' };
  }
  if (/\b(mistake|weak|wrong|error)/.test(ql)) {
    const open = st.mistakes.filter(m => !m.fixed); const by = {}; open.forEach(m => by[m.key] = (by[m.key] || 0) + 1);
    const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4);
    return { html: open.length ? `You have <b>${open.length}</b> open mistakes. Biggest clusters:<ul style="margin:6px 0 0 18px;padding:0">${top.map(([k, n]) => `<li><a href="#/c/${k}">${esc(chap(k)?.t || k)}</a> — ${n}</li>`).join('')}</ul>Beat them in the <a href="#/game/boss">Boss Round</a>: every one you get right turns green.` : 'Your Mistake Notebook is clear. Take a mock test to find new weak spots.', mood: open.length ? 'think' : 'cheer' };
  }
  const t = topicOf(q) || q;
  if (/\b(quiz|test me|practice|mcq)\b/.test(ql)) {
    const r = (await localSearch(t)).find(x => x.route.startsWith('#/c/'));
    const key = r ? r.route.match(/#\/c\/([\w]+\/[\w-]+)/)?.[1] : priorityQueue(1)[0]?.c.key; if (!key) return { html: 'Tell me a chapter or topic to quiz you on.', mood: 'think' };
    const [sid, cid] = key.split('/'); const qs = shuffle(await pool(sid, cid)).slice(0, 3).map(optsShuffled);
    if (!qs.length) return { html: `I couldn't find questions for that yet — try <a href="#/quiz/${sid}">the ${esc(DB.byId[sid].name)} quiz</a>.`, mood: 'think' };
    return { html: `Quick 3-question check on <b>${esc(chap(key)?.t || key)}</b>:`, quiz: qs, mood: 'happy' };
  }
  const res = await localSearch(t);
  if (!res.length) return { html: `I couldn't find “${esc(t)}” in your notes. Try a simpler keyword, or ask again when you're online.`, mood: 'think' };
  let pref = res;
  if (/\b(formula|equation)\b/.test(ql)) pref = res.filter(r => r.kind === 'Formula').concat(res);
  else if (/\b(define|definition|meaning|what is|what are)\b/.test(ql)) pref = res.filter(r => r.kind === 'Definition').concat(res);
  const b = pref[0], more = res.filter(r => r !== b).slice(0, 4);
  const body = `<b>${esc(b.title)}</b> <span class="tag tiny">${esc(b.kind)}</span><p style="margin:6px 0">${esc(b.text)}</p>`;
  const links = `<div class="tiny" style="margin-top:6px">Read more: <a href="${b.route}">${esc(b.title.slice(0, 40))}</a>${more.map(r => ` · <a href="${r.route}">${esc(r.title.slice(0, 40))}</a>`).join('')}</div>`;
  if (soc()) return { html: `Let's think first. <b>What do you already know about “${esc(t)}”?</b> Hint: it's linked to <i>${esc(b.kind.toLowerCase())}</i> “${esc(b.title.slice(0, 50))}”. Try saying it aloud, then check: <details><summary>Show the answer</summary>${body}</details>${links}`, mood: 'think' };
  return { html: body + links, mood: 'happy' };
}

// ---------------- online AI Mix ----------------
async function callAI(p, messages, signal) {
  const c = p.free ? { key: '', model: '' } : cfg(p.id); const base = p.base.replace('{account}', encodeURIComponent(c.acct || ''));
  const r = await fetch(base.replace(/\/$/, '') + '/chat/completions', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', ...(c.key ? { Authorization: 'Bearer ' + c.key } : {}) }, body: JSON.stringify({ model: c.model || p.model, messages, temperature: 0.4, max_tokens: 900 }) });
  if (!r.ok) { let m = ''; try { m = (await r.json()).error?.message || ''; } catch (e) { } throw new Error(`${p.name}: HTTP ${r.status} ${m}`.slice(0, 160)); }
  const j = await r.json(); const t = String(j.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim(); if (!t) throw new Error(p.name + ': empty reply'); return t;
}
function withTimeout(fn, ms = 25000, outer) { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); outer?.addEventListener('abort', () => ac.abort()); return fn(ac.signal).finally(() => clearTimeout(t)); }
async function mix(q, history) {
  const P = lanes(); if (!P.length) throw new Error('No AI lanes are available right now.');
  let notes = '';
  if (A().ground) { const r = (await localSearch(topicOf(q) || q)).slice(0, 4); if (r.length) notes = '\n\nNOTES from the student\'s offline textbook:\n' + r.map(x => `- ${x.title}: ${x.text}`).join('\n'); }
  const msgs = [{ role: 'system', content: SYS + (soc() ? SOC : '') + notes }, ...history.slice(-6), { role: 'user', content: q }];
  const run = (p, sig, ms = 30000) => withTimeout(s => callAI(p, msgs, s), ms, sig).then(t => [p.name, t, p], e => { cool[p.id] = Date.now() + 90000; throw e; });
  if (A().mode !== 'council') {
    const ac = new AbortController();
    try { const w = await Promise.any(P.map(p => run(p, ac.signal))); ac.abort(); return { parts: [w] }; }
    catch (e) { throw new Error('All AI lanes are busy: ' + (e.errors || []).map(x => x.message).join(' · ').slice(0, 220)); }
  }
  const pick = P.slice(0, 4);
  const all = await Promise.allSettled(pick.map(p => run(p, null, 35000)));
  const ok = all.filter(x => x.status === 'fulfilled').map(x => x.value).slice(0, 3);
  if (!ok.length) throw new Error('No AI answered: ' + all.map(x => x.reason?.message).join(' · ').slice(0, 220));
  if (ok.length === 1) return { parts: ok };
  const judges = [ok[0][2], ...P.filter(p => p !== ok[0][2])];
  for (const judge of judges.slice(0, 3)) {
    try {
      const merged = await withTimeout(s => callAI(judge, [{ role: 'system', content: SYS + notes }, { role: 'user', content: `Question: ${q}\n\nHere are answers from ${ok.length} AI tutors. Merge them into ONE best answer for an ICSE Class 10 student. Keep only points that are correct and agree with the NOTES; fix any errors; stay under 200 words.\n\n` + ok.map(([n, t], i) => `--- Answer ${i + 1} (${n}) ---\n${t}`).join('\n\n') }], s), 35000);
      return { parts: [[`Council of ${ok.length} · merged by ${judge.name}`, merged]], sources: ok };
    } catch (e) { cool[judge.id] = Date.now() + 90000; }
  }
  return { parts: ok, compare: true };
}

// Shared solver for other pages (Doubt Solver). Always resolves: online mix first, notes fallback.
export async function solve(q, mode) {
  const old = A().mode; if (mode) A().mode = mode;
  try {
    if (A().mode !== 'notes' && lanes().length && navigator.onLine) {
      const r = await Promise.race([mix(q, []), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 45000))]);
      return { text: r.parts[0][1], src: r.parts[0][0] };
    }
  } catch (e) { console.warn('solve', e); } finally { A().mode = old; }
  try { const r = await offline(q); const d = document.createElement('div'); d.innerHTML = r.html; return { text: d.innerText, src: 'From your notes' }; }
  catch (e) { return { text: 'I could not find that in your notes. Try a simpler keyword.', src: 'Notes' }; }
}
export const renderMd = t => md(t);

// ---------------- view ----------------
// Clean chat layout: message list + one composer. The mode picker lives inside the composer.
export async function render(root) {
  document.documentElement.dataset.s = '';
  const st = S.state; if (!st.chat) st.chat = [];
  const due = srsDue().length, pq = priorityQueue(1)[0], days = dayDiff(today(), st.profile.examDate);
  const SUG = [['plan', 'Plan my day', 'Plan my day'], ['practice', 'Quiz me on light', 'Quiz me on refraction of light'], ['formula', 'Lens formula', 'What is the lens formula?'], ['mist', 'My mistakes', 'Show my mistakes'], ['bio', 'Explain mitosis', 'Explain mitosis simply'], ['hist', '1857 revolt causes', 'Causes of the 1857 revolt']];
  root.innerHTML = `<div class="bx">
    <div class="bx-top"><div class="bx-title">${i3('buddy', 30)}<div><b>Buddy AI</b><small id="bstat"></small></div></div>
      <div class="row nw" style="gap:6px"><button class="iconbtn" id="bclr" aria-label="New chat" title="New chat">${ic('plus', 18)}</button><button class="iconbtn" id="bset" aria-label="AI setup" title="AI setup">${ic('sliders', 18)}</button></div></div>
    <div class="bx-chat" id="chat" aria-live="polite"></div>
    <form class="bx-comp" id="cf">
      <textarea id="cq" rows="1" autocomplete="off" placeholder="Ask anything…" aria-label="Message Buddy"></textarea>
      <div class="bx-bar"><button type="button" class="bx-mode" id="bmode" aria-haspopup="menu"></button><span class="grow"></span>
        <button class="bx-send" id="bsend" aria-label="Send">${ic('arrowUp', 18)}</button></div>
      <div class="bx-menu" id="bmenu" role="menu" hidden>${Object.entries(AMODES).map(([k, [n, d, icn]]) => `<button type="button" role="menuitemradio" data-m="${k}">${i3(icn, 28)}<span><b>${n}</b><small>${d}</small></span><i class="bx-dot"></i></button>`).join('')}</div>
    </form>
    <p class="bx-note">AI can make mistakes · offline answers come from your notes · your name is never sent</p></div>`;
  const chat = $('#chat', root), inp = $('#cq', root), menu = $('#bmenu', root);
  const empty = () => { chat.innerHTML = `<div class="bx-empty"><div class="bx-orb">${i3('buddy', 96)}</div><h2>What shall we learn today?</h2>
      <p>${days > 0 ? `${days} days to your exam` : 'Exam season — you’ve got this'}${due ? ` · ${due} cards due` : ''}${pq ? ` · next: <a href="#/c/${pq.c.key}">${esc(pq.c.t)}</a>` : ''}</p>
      <div class="bx-sugs">${SUG.map(([icn, l, q]) => `<button type="button" data-q="${esc(q)}">${i3(icn, 22)}<span>${esc(l)}</span></button>`).join('')}</div></div>`;
    $$('[data-q]', chat).forEach(b => b.onclick = () => ask(b.dataset.q)); };
  const paintStat = () => { const m = A().mode, n = lanes().length, on = navigator.onLine;
    $('#bstat', root).textContent = m === 'notes' ? 'Offline notes brain' : on ? `${AMODES[m][0]} · ${n} free AI${n === 1 ? '' : 's'} ready` : 'No internet · answering from notes';
    $('#bmode', root).innerHTML = `${i3(AMODES[m][2], 20)}<span>${AMODES[m][0]}</span>${ic('chevD', 14)}`;
    $$('[data-m]', menu).forEach(b => b.classList.toggle('on', b.dataset.m === m)); };
  const add = (who, html, extra = '') => { $('.bx-empty', chat)?.remove(); const d = document.createElement('div'); d.className = 'bm ' + who;
    d.innerHTML = who === 'bot' ? `<div class="bm-av">${i3('buddy', 26)}</div><div class="bm-body">${extra ? `<div class="bm-src">${esc(extra)}</div>` : ''}<div class="bm-txt">${html}</div></div>` : `<div class="bm-txt">${html}</div>`;
    chat.append(d); d.scrollIntoView({ block: 'end', behavior: 'smooth' }); return d; };
  const saveMsg = (role, content, html, src) => { st.chat.push({ role, content: String(content).slice(0, 2000), html, src, at: Date.now() }); if (st.chat.length > 60) st.chat.splice(0, st.chat.length - 60); save(); };
  if (!st.chat.length) empty(); else st.chat.forEach(m => add(m.role === 'user' ? 'me' : 'bot', m.html || md(m.content), m.src || ''));
  paintStat();
  const quizUI = (box, qs) => { let right = 0, done = 0; const tgt = $('.bm-body', box) || box;
    tgt.insertAdjacentHTML('beforeend', qs.map((q, i) => `<div class="bq" data-qi="${i}"><b>${i + 1}. ${esc(q.q)}</b><div class="bq-o">${q.o.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div><div class="tiny bq-x" hidden></div></div>`).join(''));
    $$('[data-qi]', tgt).forEach(c => { const q = qs[+c.dataset.qi]; $$('.opt', c).forEach(b => b.onclick = () => { const ok = +b.dataset.k === q.a; $$('.opt', c).forEach(x => x.disabled = true); b.classList.add(ok ? 'ok' : 'bad'); $$('.opt', c)[q.a].classList.add('ok');
      const x = $('.bq-x', c); if (q.x) { x.hidden = false; x.textContent = q.x; } done++; if (ok) right++; else logWrong(q, +b.dataset.k, 'Buddy quiz'); tick(ok ? 'ok' : 'bad');
      if (done === qs.length) { const m = add('bot', right === qs.length ? `Perfect ${right}/${qs.length}!` : `${right}/${qs.length}. ${right ? 'Good going — ' : ''}wrong ones are saved in your Mistake log.`); if (right === qs.length) confetti(m); } }); });
  };
  // Typewriter reveal so answers feel live, even when the lane returns all at once.
  const reveal = (el, html) => new Promise(res => { const words = html.split(/(\s+)/); let i = 0; el.innerHTML = '';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || words.length < 8) { el.innerHTML = html; return res(); }
    const step = () => { i = Math.min(words.length, i + 6); el.innerHTML = words.slice(0, i).join('') + (i < words.length ? '<span class="caret"></span>' : ''); if (i < words.length) requestAnimationFrame(step); else res(); chat.scrollTop = chat.scrollHeight; }; step(); });
  let busy = false;
  const ask = async q => {
    q = String(q || '').trim(); if (!q || busy) return; busy = true; $('#bsend', root).disabled = true;
    add('me', esc(q)); saveMsg('user', q, esc(q)); inp.value = ''; inp.style.height = '';
    const typing = add('bot', '<span class="typing"><i></i><i></i><i></i></span>', 'Thinking');
    const online = A().mode !== 'notes' && lanes().length && navigator.onLine;
    const fallback = async why => { let r; try { r = await offline(q); } catch (e) { r = { html: 'I could not find that in your notes. Try a simpler keyword.' }; }
      typing.remove(); const m = add('bot', (why ? `<div class="bm-warn">Online AI was busy, so here’s your notes’ answer.</div>` : '') + r.html, 'From your notes'); if (r.quiz) quizUI(m, r.quiz); else saveMsg('assistant', m.innerText.slice(0, 600), r.html, 'From your notes'); tick('pop'); };
    try {
      if (online) {
        const hist = st.chat.filter(m => m.content).slice(-7, -1).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content }));
        const r = await Promise.race([mix(q, hist), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 45000))]); typing.remove();
        if (r.compare && r.parts.length > 1) { const html = `<div class="cmpgrid">${r.parts.map(([n, t]) => `<div class="bq"><div class="bm-src">${esc(n)}</div>${md(t)}</div>`).join('')}</div>`; add('bot', html, 'Council · side by side'); saveMsg('assistant', r.parts[0][1], html, 'Council'); }
        else { const [n, t] = r.parts[0]; const html = md(t) + (r.sources ? `<details class="tiny" style="margin-top:8px"><summary>See the ${r.sources.length} original answers</summary>${r.sources.map(([sn, st2]) => `<div style="margin-top:6px"><b>${esc(sn)}</b><br>${md(st2)}</div>`).join('')}</details>` : '');
          const m = add('bot', '', n); await reveal($('.bm-txt', m), html); saveMsg('assistant', t, html, n); }
        tick('chime');
      } else await fallback(false);
    } catch (e) { console.warn('buddy', e); await fallback(true); }
    busy = false; $('#bsend', root).disabled = false;
  };
  $('#cf', root).onsubmit = e => { e.preventDefault(); ask(inp.value); };
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(inp.value); } };
  inp.oninput = () => { inp.style.height = ''; inp.style.height = Math.min(140, inp.scrollHeight) + 'px'; };
  { const pq0 = new URLSearchParams(location.hash.split('?')[1] || '').get('q'); if (pq0) { history.replaceState(null, '', '#/buddy'); ask(pq0); } }
  $('#bclr', root).onclick = () => { st.chat = []; save(); empty(); };
  $('#bmode', root).onclick = e => { e.stopPropagation(); menu.hidden = !menu.hidden; };
  const close = e => { if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true; }; document.addEventListener('click', close);
  $$('[data-m]', menu).forEach(b => b.onclick = () => { A().mode = b.dataset.m; A().socratic = false; save(); paintStat(); menu.hidden = true; tick('pop'); toast(AMODES[b.dataset.m][0] + ' mode'); });
  $('#bset', root).onclick = () => setup(paintStat);
  const onl = () => paintStat(); addEventListener('online', onl); addEventListener('offline', onl);
  return () => { removeEventListener('online', onl); removeEventListener('offline', onl); document.removeEventListener('click', close); };
}

export function setup(after) {
  const a = A(); if (!a.free) a.free = {};
  const s = sheet('AI setup', `<p class="tiny" style="margin-top:0">Buddy mixes these <b>free, no-sign-up</b> AI services automatically. Switch any off, or test it. Free public services can be slow or busy — Buddy skips a busy one for 90 seconds and uses the others.</p>
    <div class="row" style="margin:8px 0"><label class="row nw"><input type="checkbox" id="agr" ${a.ground ? 'checked' : ''} style="width:18px;height:18px"> Ground answers in my notes</label></div>
    <h3 class="sh3">${i3('ai', 22)} Free AI lanes (no key)</h3>
    ${FREE.map(p => `<div class="card lane" data-fp="${p.id}"><label class="row nw grow"><input type="checkbox" ${a.free[p.id] !== false ? 'checked' : ''} style="width:18px;height:18px"><b>${esc(p.name)}</b></label><span class="tiny" data-st></span><button class="btn sm" data-a="test">Test</button></div>`).join('')}
    <details style="margin-top:14px"><summary><b>Optional: add your own free-tier keys</b> <span class="tiny">(more lanes, higher limits)</span></summary>
    <p class="tiny">Keys stay on this device, are never in backups, and are sent only to that provider.</p>
    ${PROVIDERS.map(p => { const c = cfg(p.id); return `<div class="card" style="padding:10px;margin-top:8px" data-p="${p.id}"><div class="row nw"><label class="row nw grow"><input type="checkbox" data-f="on" ${c.on ? 'checked' : ''} style="width:18px;height:18px"><b>${esc(p.name)}</b></label><span class="tiny" data-st></span></div>
      <div class="tiny" style="margin:2px 0 6px">Get a key: ${esc(p.where)}</div>
      ${p.nokey ? '' : `<input type="password" data-f="key" value="${esc(c.key)}" placeholder="API key" autocomplete="off" aria-label="${esc(p.name)} API key">`}
      ${p.acct ? `<input data-f="acct" value="${esc(c.acct)}" placeholder="Cloudflare account ID" style="margin-top:6px" aria-label="Cloudflare account ID">` : ''}
      <div class="row nw" style="margin-top:6px"><input data-f="model" value="${esc(c.model)}" placeholder="${esc(p.model)}" aria-label="${esc(p.name)} model" class="grow"><button class="btn sm" data-a="test">Test</button></div></div>`; }).join('')}</details>`, { icon: 'settings', wide: true });
  const el = s.el;
  const test = async (p, stEl) => { if (!navigator.onLine) { stEl.textContent = 'You are offline'; return; } stEl.textContent = 'Testing…'; const t0 = performance.now(); try { const t = await withTimeout(sg => callAI(p, [{ role: 'user', content: 'Reply with just: OK' }], sg), 25000); delete cool[p.id]; stEl.textContent = `✓ ${Math.round(performance.now() - t0)} ms`; tick('ok'); } catch (e) { stEl.textContent = '✗ ' + e.message.slice(0, 90); tick('bad'); } };
  $('#agr', el).onchange = e => { a.ground = e.target.checked; save(); };
  $$('[data-fp]', el).forEach(box => { const p = FREE.find(x => x.id === box.dataset.fp);
    $('input', box).onchange = e => { a.free[p.id] = e.target.checked; save(); after?.(); };
    $('[data-a="test"]', box).onclick = () => test(p, $('[data-st]', box)); });
  $$('[data-p]', el).forEach(box => { const p = PROVIDERS.find(x => x.id === box.dataset.p), c = cfg(p.id);
    $$('[data-f]', box).forEach(inp => inp.onchange = () => { c[inp.dataset.f] = inp.type === 'checkbox' ? inp.checked : inp.value.trim(); save(); after?.(); });
    $('[data-a="test"]', box).onclick = () => test(p, $('[data-st]', box)); });
}
