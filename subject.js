// Subject page (Subjects tab): chapters → topics. Every topic opens its own video page. Strictly lessons here;
// notes, flowcharts and diagrams live in the Notes tab.
import { DB, META, clips, wikiSummary } from '../core/data.js';
import { S } from '../core/store.js';
import { esc, i3, ci, ic, $, $$ } from '../core/util.js';
import { sfx } from '../core/audio.js';
export async function render(root, [sid], params) {
  const s = DB.byId[sid]; if (!s) { root.innerHTML = '<div class="empty">Subject not found</div>'; return; }
  const m = META[sid], hindi = sid === 'hindi';
  document.documentElement.dataset.s = sid; document.documentElement.style.setProperty('--sc', s.color);
  const C = await clips().catch(() => ({})); const W = S.state.watched || {};
  const total = s.chapters.reduce((a, c) => a + Object.keys(C[c.key]?.sub || {}).length + ((C[c.key]?.full || []).length ? 1 : 0), 0);
  root.innerHTML = `<a class="crumb" href="#/subjects" style="margin-top:18px;display:inline-flex;gap:6px;align-items:center">${ic('back', 16)} Subjects</a>
  <section class="ghead" style="--sc:${s.color}">${i3(sid, 72)}<div class="grow"><small style="font-weight:800;letter-spacing:.12em;text-transform:uppercase">${esc(m.paper)} · video lessons</small><h1 ${hindi ? 'lang="hi"' : ''}>${esc(s.name)}</h1><small>${s.chapters.length} chapters · ${total} topic lessons</small></div></section>
  <div class="chlist" id="chl">${s.chapters.map(c => { const e = C[c.key] || {}; const subs = c.sub || []; const seen = subs.filter((_, i) => W[c.key + '|' + i]).length;
    return `<div class="chrow" data-c="${c.id}"><button aria-expanded="false"><span class="cicon sm">${ci(c.key, 46)}<span class="num">${c.idx + 1}</span></span><span class="grow"><b ${hindi ? 'lang="hi"' : ''}>${esc(c.t)}</b><small>${subs.length} topics · ${seen} watched${(e.full || []).length ? ' · full lecture' : ''}</small></span><span class="chev">${ic('next', 18)}</span></button>
      <div class="topics">${(e.full || []).length ? `<a class="topic" href="#/v/${sid}/${c.id}?sub=full"><span class="pb">${ic('play', 14)}</span><span>Full chapter lecture</span>${W[c.key + '|full'] ? '<span class="done">✓</span>' : ''}</a>` : ''}
      ${subs.map((t, i) => `<a class="topic" href="#/v/${sid}/${c.id}?sub=${i}"><span class="tth" data-w="${esc(t[1] || t[0])}"></span><span class="pb">${ic('play', 14)}</span><span ${hindi ? 'lang="hi"' : ''}>${esc(t[0])}</span>${W[c.key + '|' + i] ? '<span class="done">✓</span>' : `<span class="done" style="color:var(--ink3)">${(e.sub?.[i] || []).length || ((e.full || []).length ? '▶' : '')}</span>`}</a>`).join('')}</div></div>`; }).join('')}</div>`;
  // real Wikipedia picture for each topic, loaded only when its chapter is opened (online)
  const thumbs = row => $$('.tth:not([data-done])', row).forEach(async el => { el.dataset.done = 1; const e = await wikiSummary(el.dataset.w, hindi ? ['hi', 'en'] : ['en']); if (e?.img && el.isConnected) { const im = new Image(); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.onload = () => { el.append(im); el.classList.add('on'); }; im.src = e.img; } });
  $$('.chrow>button', root).forEach(b => b.onclick = () => { const r = b.parentElement, on = !r.classList.contains('open'); r.classList.toggle('open', on); b.setAttribute('aria-expanded', on); sfx(on ? 'open' : 'tap'); if (on) thumbs(r); });
  const first = params.c ? $(`.chrow[data-c="${params.c}"]`, root) : $('.chrow', root); if (first) { first.classList.add('open'); first.firstElementChild.setAttribute('aria-expanded', 'true'); thumbs(first); if (params.c) setTimeout(() => first.scrollIntoView({ block: 'start', behavior: 'smooth' }), 100); }
}
