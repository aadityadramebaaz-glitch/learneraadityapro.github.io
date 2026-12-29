// Offline fuzzy search across all 10 subjects. Runs in a Web Worker so heavy JSON
// parsing and indexing never block scrolling or 3D rendering.
import { toDeva, devaKey, hasDeva } from '../core/translit.js';
let post = m => postMessage(m); export function setPost(f) { post = f; }
const docs = []; let ready = false, building = null;
const norm = s => String(s || '').toLowerCase().normalize('NFC');
function add(d) { d.t = norm(d.title); d.x = norm(d.text); d.k = devaKey(d.t + ' ' + d.x); docs.push(d); }

async function build() {
  const idx = await (await fetch(new URL('../../data/', import.meta.url).href+'index.json')).json();
  for (const s of idx.subjects) for (const c of s.chapters) {
    const key = s.id + '/' + c.id;
    add({ kind: 'Chapter', sid: s.id, title: c.t, text: c.sum + ' ' + c.pts.join(' '), route: `#/c/${key}` });
    c.sub.forEach((x, i) => add({ kind: 'Topic', sid: s.id, title: x[0], text: c.t, route: `#/c/${key}?sub=${i}` }));
    (c.f || []).forEach(f => add({ kind: 'Formula', sid: s.id, title: f, text: c.t, route: `#/c/${key}?tab=formulas` }));
  }
  post({ type: 'progress', n: docs.length });
  for (const s of idx.subjects) {
    try {
      const n = await (await fetch(new URL('../../data/', import.meta.url).href+`notes/${s.id}.json`)).json();
      for (const [cid, note] of Object.entries(n)) {
        const key = s.id + '/' + cid, ct = s.chapters.find(c => c.id === cid)?.t || cid;
        (note.subs || []).forEach((sb, i) => {
          (sb.defs || []).forEach(d => add({ kind: 'Definition', sid: s.id, title: d[0], text: d[1] + ' · ' + ct, route: `#/c/${key}?sub=${i}` }));
          (sb.sec || []).forEach(sec => add({ kind: 'Note', sid: s.id, title: sec.h, text: sec.p + ' · ' + ct, route: `#/c/${key}?sub=${i}` }));
          (sb.eq || []).forEach(e => add({ kind: 'Formula', sid: s.id, title: e, text: ct, route: `#/c/${key}?sub=${i}` }));
        });
        (note.cheat || []).forEach(t => add({ kind: 'Key fact', sid: s.id, title: t.slice(0, 90), text: t + ' · ' + ct, route: `#/c/${key}?tab=cheat` }));
      }
    } catch (e) { }
    post({ type: 'progress', n: docs.length });
  }
  try { const w = await (await fetch(new URL('../../data/', import.meta.url).href+'wiki.json')).json(); for (const v of Object.values(w)) add({ kind: 'Encyclopedia', sid: '', title: v.t, text: (v.x || '').slice(0, 400), route: `#/wiki/${encodeURIComponent(v.t)}` }); } catch (e) { }
  ready = true; post({ type: 'ready', n: docs.length });
}
function lev1(a, b) { // true if edit distance <= 1 (cheap typo tolerance)
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return e + (a.length - i) + (b.length - j) <= 1;
}
function search(q, sid, full) {
  const raw = norm(q).trim(); if (!raw) return [];
  const toks = raw.split(/\s+/).filter(Boolean);
  const dv = !hasDeva(raw) ? devaKey(toDeva(raw)) : devaKey(raw);
  const res = [];
  for (const d of docs) {
    if (sid && d.sid !== sid) continue;
    let sc = 0, hit = 0;
    for (const t of toks) {
      let s = 0;
      if (d.t.includes(t)) s = d.t.startsWith(t) ? 9 : 6; else if (d.x.includes(t)) s = 2;
      else if (t.length > 3 && d.t.split(/[^\p{L}\p{N}]+/u).some(w => w.length > 3 && lev1(w, t))) s = 3;
      if (s) { sc += s; hit++; }
    }
    if (dv.length > 1 && d.k.includes(dv)) { sc += 5; hit = toks.length; }
    if (hit === toks.length && sc) res.push([sc + (d.kind === 'Chapter' ? 2 : 0), d]);
  }
  return res.sort((a, b) => b[0] - a[0]).slice(0, 40).map(([, d]) => ({ kind: d.kind, sid: d.sid, title: d.title, text: d.text.slice(0, full ? 700 : 160), route: d.route }));
}
export const handle = async e => {
  const m = e.data;
  if (m.type === 'build') { building = building || build(); await building; post({ type: 'ready', n: docs.length }); }
  if (m.type === 'query') { if (!ready) { building = building || build(); await building; } post({ type: 'results', id: m.id, q: m.q, results: search(m.q, m.sid, m.full) }); }
  if (m.type === 'reset') { docs.length = 0; ready = false; building = null; }
};

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = handle;
