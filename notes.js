// Notes: a glossy library. Bookshelf of themed hardcover books (one per subject) -> clean chapter
// list for that book -> chapter study page. Covers change with the theme.
import { DB, META, mastery } from '../core/data.js';
import { S } from '../core/store.js';
import { esc, i3, ci, ic, $$, cover } from '../core/util.js';
import { sfx } from '../core/audio.js';
const openBook = (a, href) => { a.classList.add('opening'); sfx('flip'); setTimeout(() => { location.hash = href; }, S.state.prefs.gfx === 'saver' ? 0 : 640); };
const ring = (p, sz = 40) => `<span class="nring" style="--p:${p};width:${sz}px;height:${sz}px"><b>${p}<small>%</small></b></span>`;
export function render(root, [sid]) {
  const st = S.state;
  if (!sid) {
    const total = DB.chapters.length, read = DB.chapters.filter(c => st.read[c.key]).length;
    const last = (st.recent || []).map(k => DB.chapters.find(c => c.key === k)).filter(Boolean)[0];
    root.innerHTML = `<div class="ptitle">${i3('notes', 72)}<div><span class="kick">The library</span><h1>Notes</h1><p>Pick a book. Every chapter has notes, formulas, a cheat sheet and real images.</p></div></div>
    <div class="nlib-top">
      <div class="nstat card glass">${ring(Math.round(read / total * 100), 54)}<div><b>${read} of ${total}</b><small>chapters read</small></div></div>
      ${last ? `<a class="ncont card glass lift" href="#/c/${last.key}">${ci(last.key, 54)}<div class="grow"><small>Continue reading</small><b ${last.sid === 'hindi' ? 'lang="hi"' : ''}>${esc(last.t)}</b></div>${ic('next', 18)}</a>` : ''}
    </div>
    <div class="nshelf">${DB.subjects.map((s, i) => { const r = s.chapters.filter(c => st.read[c.key]).length, p = Math.round(r / s.chapters.length * 100);
      return `<a class="nbook" href="#/notes/${s.id}" style="--sc:${s.color};--i:${i}" aria-label="${esc(s.name)} notes">
        <span class="nb-3d"><span class="nb-pages"></span><span class="nb-spine"></span><span class="nb-cover">${cover(s.id)}<span class="nb-shine"></span><span class="nb-band"><b ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(s.name)}</b><small>${s.chapters.length} chapters</small></span></span></span>
        <span class="nb-meta"><span class="nb-bar"><i style="width:${p}%"></i></span><small>${r}/${s.chapters.length} read</small></span></a>`; }).join('')}</div>`;
  } else {
    const s = DB.byId[sid]; if (!s) { root.innerHTML = '<div class="empty">Subject not found</div>'; return; }
    document.documentElement.dataset.s = sid; document.documentElement.style.setProperty('--sc', s.color);
    const hindi = sid === 'hindi', r = s.chapters.filter(c => st.read[c.key]).length, p = Math.round(r / s.chapters.length * 100);
    root.innerHTML = `<a class="crumb" href="#/notes">${ic('back', 16)} Library</a>
    <section class="nhero" style="--sc:${s.color}"><span class="nh-book">${cover(sid)}<span class="nb-shine"></span></span>
      <div class="nh-copy"><small>${esc(META[sid].paper)} · ${META[sid].marks} marks</small><h1 ${hindi ? 'lang="hi"' : ''}>${esc(s.name)}</h1>
        <div class="nh-kpi"><span><b>${s.chapters.length}</b>chapters</span><span><b>${r}</b>read</span><span><b>${s.chapters.reduce((a, c) => a + c.sub.length, 0)}</b>topics</span></div>
        <div class="nb-bar big"><i style="width:${p}%"></i></div></div></section>
    <div class="nfilter seg" id="nf"><button class="on" data-f="all">All</button><button data-f="new">Not read</button><button data-f="read">Read</button></div>
    <div class="nchaps">${s.chapters.map((c, i) => { const m = mastery(c.key), done = !!st.read[c.key];
      return `<a class="nch lift ${done ? 'read' : 'new'}" href="#/c/${c.key}" style="--i:${i}"><span class="nch-no">${String(c.idx + 1).padStart(2, '0')}</span><span class="nch-ic">${ci(c.key, 60)}</span>
        <span class="nch-tx"><b ${hindi ? 'lang="hi"' : ''}>${esc(c.t)}</b><small ${hindi ? 'lang="hi"' : ''}>${esc((c.sum || '').slice(0, 96))}</small><span class="nch-tags"><i>${c.sub.length} topics</i><i class="${m.k}">${m.label}</i>${done ? '<i class="ok">Read</i>' : ''}</span></span>${ic('next', 18)}</a>`; }).join('')}</div>`;
    $$('#nf button', root).forEach(b => b.onclick = () => { $$('#nf button', root).forEach(x => x.classList.toggle('on', x === b)); const f = b.dataset.f; $$('.nch', root).forEach(a => { a.hidden = f !== 'all' && !a.classList.contains(f); }); });
  }
  $$('.nbook', root).forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); openBook(a, a.getAttribute('href')); }));
}
