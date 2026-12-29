// Exam planner: add any exam (unit test, half-yearly, pre-board, board), give every paper its own date,
// subject and syllabus ("up to chapter" + fine-tune), and get a day-by-day plan that re-plans itself.
import { DB, META, mastery } from '../core/data.js';
import { S, save } from '../core/store.js';
import { esc, i3, ic, $, $$, today, dayDiff, toast, sheet } from '../core/util.js';
import { sfx } from '../core/audio.js';

const WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const KINDS = ['Unit test', 'Half-yearly', 'Pre-board', 'ICSE Board 2027', 'Other'];
const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const fmtD = iso => new Date(iso + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const exams = () => (S.state.exams = S.state.exams || []);
export function upcomingPapers() {
  return exams().flatMap(x => (x.papers || []).map(p => ({ ...p, exam: x }))).filter(p => p.date && p.date >= today()).sort((a, b) => a.date.localeCompare(b.date));
}
function syncExamDate() { const n = upcomingPapers()[0]; if (n) S.state.profile.examDate = n.date; }

export function buildPlan() {
  const P = S.state.plan, doneAll = new Set(Object.values(P.done).flat()), papers = upcomingPapers();
  const per = Math.max(1, Math.round(P.hours / 1.5));
  // tasks: every syllabus chapter that is not yet strong, due the day before its paper
  const seen = new Set(), tasks = [];
  papers.forEach(p => (p.chapters || []).forEach(cid => { const key = p.sid + '/' + cid; if (seen.has(key)) return; seen.add(key); const c = DB.byId[p.sid]?.chapters.find(x => x.id === cid); if (!c || doneAll.has(key) || mastery(key).k === 'strong') return; tasks.push({ c, due: p.date, w: { weak: 0, untested: 1, rusty: 2 }[mastery(key).k] ?? 3 }); }));
  tasks.sort((a, b) => a.due.localeCompare(b.due) || a.w - b.w);
  const last = papers.length ? papers[papers.length - 1].date : null, n = last ? Math.min(150, dayDiff(today(), last) + 1) : 0, days = [];
  for (let d = 0; d < n; d++) {
    const dt = new Date(); dt.setDate(dt.getDate() + d); const iso = dt.toISOString().slice(0, 10), wd = WD[dt.getDay()];
    const paperToday = papers.filter(p => p.date === iso), paperTomorrow = papers.filter(p => dayDiff(iso, p.date) === 1);
    let kind = 'study', items = [];
    if (paperToday.length) kind = 'exam';
    else if (paperTomorrow.length) kind = 'revise';
    else if (wd === P.rest) kind = 'rest';
    else { const avail = tasks.filter(t => t.due > iso); items = avail.slice(0, per); items.forEach(t => tasks.splice(tasks.indexOf(t), 1)); }
    days.push({ iso, wd, kind, items: items.map(t => t.c), papers: paperToday.length ? paperToday : paperTomorrow });
  }
  return { days, left: tasks.length, per, total: seen.size };
}

export function render(root) {
  syncExamDate();
  const draw = () => {
    const P = S.state.plan, plan = buildPlan(), papers = upcomingPapers(), next = papers[0], d0 = plan.days[0], done = new Set(P.done[today()] || []);
    root.innerHTML = `<div class="ptitle">${i3('examplan', 64)}<div><span class="kick">Planner & syllabus</span><h1>Exam Planner</h1><p>Add your exams, paper dates and syllabus — the plan builds itself.</p></div></div>
    ${next ? `<section class="lvlhero" style="background:linear-gradient(135deg,${DB.byId[next.sid]?.color || '#6d4cff'},#2a1b6e 70%)"><div class="top">${i3(next.sid, 84)}<div class="grow"><small style="font-weight:800;letter-spacing:.12em;text-transform:uppercase">Next paper · ${esc(next.exam.name)}</small><h1>${Math.max(0, dayDiff(today(), next.date))} <small>days</small></h1><div>${esc(DB.byId[next.sid]?.name || '')} · ${fmtD(next.date)} · ${(next.chapters || []).length} chapters</div></div></div></section>` : ''}
    <div class="row" style="margin:16px 0 8px"><h2 class="grow" style="margin:0">Your exams</h2><button class="btn pri" id="add">${ic('plus', 16)} Add exam</button></div>
    <div class="stack" id="exl" style="display:grid;gap:12px">${exams().length ? exams().map(examCard).join('') : `<div class="card glass empty">${i3('calendar', 72)}<h3>No exams yet</h3><p class="muted">Add a unit test, half-yearly, pre-board or the board exam. Each paper gets its own date and chapters.</p><button class="btn pri" id="quick">${i3('exam', 20)} Add ICSE Board 2027 (all 10 papers)</button></div>`}</div>
    <section class="section"><div class="hd"><h2>Study settings</h2></div><div class="card glass"><div class="grid g3" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
      <div><label class="fld" for="hr">Study hours a day</label><input type="number" id="hr" min="1" max="12" value="${P.hours}"></div>
      <div><label class="fld" for="rd">Rest day</label><select id="rd">${WD.map(w => `<option ${w === P.rest ? 'selected' : ''} value="${w}">${w[0].toUpperCase() + w.slice(1)}day</option>`).join('')}<option value="none" ${P.rest === 'none' ? 'selected' : ''}>No rest day</option></select></div>
      <div><label class="fld">Plan load</label><div class="muted" style="padding-top:10px">${plan.total} syllabus chapters · ${plan.per}/study day${plan.left ? ` · <b style="color:var(--bad)">${plan.left} don't fit — add hours</b>` : ''}</div></div></div></div></section>
    ${d0 ? `<section class="section"><div class="hd"><h2>Today</h2><a class="btn sm" href="#/focus">${i3('timer', 20)} Start a Pomodoro</a></div><div class="card glass">${dayBody(d0, done, true)}</div></section>
    <section class="section"><div class="hd"><h2>Coming up</h2></div><div class="grid g3">${plan.days.slice(1, 22).map(d => `<div class="card glass" style="padding:14px"><div class="row"><b class="grow">${fmtD(d.iso)}</b><span class="tag ${{ study: '', rest: 'untested', revise: 'rusty', exam: 'weak' }[d.kind]}">${{ study: 'Study', rest: 'Rest', revise: 'Revision', exam: 'Exam day' }[d.kind]}</span></div>${dayBody(d, new Set(P.done[d.iso] || []), false)}</div>`).join('')}</div></section>` : ''}`;
    $('#add', root).onclick = () => editExam(null);
    $('#quick', root) && ($('#quick', root).onclick = () => { const base = new Date('2027-02-17T00:00'); exams().push({ id: uid(), name: 'ICSE Board 2027', kind: 'ICSE Board 2027', papers: DB.subjects.map((s, i) => { const d = new Date(base); d.setDate(d.getDate() + i * 3); return { id: uid(), sid: s.id, date: d.toISOString().slice(0, 10), chapters: s.chapters.map(c => c.id) }; }) }); save(); syncExamDate(); toast('Added — edit the dates to match the official CISCE timetable', 'ok'); draw(); });
    $('#hr', root).onchange = e => { P.hours = Math.max(1, Math.min(12, +e.target.value || 3)); save(); draw(); };
    $('#rd', root).onchange = e => { P.rest = e.target.value; save(); draw(); };
    $$('[data-edit]', root).forEach(b => b.onclick = () => editExam(exams().find(x => x.id === b.dataset.edit)));
    $$('[data-del]', root).forEach(b => b.onclick = () => { const x = exams().find(z => z.id === b.dataset.del); const sh = sheet('Delete exam?', `<p>Delete <b>${esc(x.name)}</b> and its ${x.papers.length} papers?</p><div class="row"><button class="btn bad" id="y">Delete</button><button class="btn ghost" data-close>Cancel</button></div>`, { icon: 'warn' }); $('#y', sh.el).onclick = () => { S.state.exams = exams().filter(z => z !== x); save(); syncExamDate(); sh.close(); draw(); }; });
    $$('[data-k]', root).forEach(cb => cb.onchange = () => { const L = new Set(P.done[today()] || []); cb.checked ? L.add(cb.dataset.k) : L.delete(cb.dataset.k); P.done[today()] = [...L]; save(); if (cb.checked) { sfx('ok'); toast('Nice — plan updated', 'ok'); } });
  };
  const dayBody = (d, done, live) => {
    if (d.kind === 'exam') return d.papers.map(p => `<div class="row nw" style="margin-top:8px">${i3(p.sid, 36)}<b>${esc(p.exam.name)} · ${esc(DB.byId[p.sid]?.name || '')}</b></div>`).join('') + '<p class="tiny">All the best — sleep well, eat well, read the paper fully in the 15 minutes.</p>';
    if (d.kind === 'revise') return `<p class="tiny" style="margin-top:6px">Revise for tomorrow: ${d.papers.map(p => esc(DB.byId[p.sid]?.name || '')).join(', ')} — cheat sheets, formulas, mistake log, one timed mock.</p>`;
    if (d.kind === 'rest') return '<p class="tiny" style="margin-top:6px">Rest day — light flashcards only.</p>';
    if (!d.items.length) return '<p class="tiny" style="margin-top:6px">Buffer day — catch up or take a mock test.</p>';
    return `<div class="stack" style="display:grid;gap:6px;margin-top:8px">${d.items.map(c => { const s = DB.byId[c.sid]; return live ? `<label class="lrow" style="--sc:${s.color}"><input type="checkbox" data-k="${c.key}" ${done.has(c.key) ? 'checked' : ''} style="width:22px;height:22px;accent-color:${s.color}"><div class="grow"><b ${c.sid === 'hindi' ? 'lang="hi"' : ''}>${esc(c.t)}</b><small>${esc(s.name)} · watch → notes → 10 MCQs → flashcards</small></div><a class="btn sm" href="#/c/${c.key}">Open</a></label>` : `<div class="tiny row nw">${i3(c.sid, 22)}<span ${c.sid === 'hindi' ? 'lang="hi"' : ''}>${esc(c.t)}</span></div>`; }).join('')}</div>`;
  };
  const examCard = x => {
    const ps = [...(x.papers || [])].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const total = ps.reduce((a, p) => a + (p.chapters || []).length, 0), strong = ps.reduce((a, p) => a + (p.chapters || []).filter(cid => mastery(p.sid + '/' + cid).k === 'strong').length, 0);
    return `<div class="card glass"><div class="row"><div class="grow"><span class="kick">${esc(x.kind || 'Exam')}</span><h3 style="margin:2px 0">${esc(x.name)}</h3><small class="muted">${ps.length} papers · syllabus ready ${total ? Math.round(strong / total * 100) : 0}% (${strong}/${total} chapters strong)</small></div><button class="btn sm" data-edit="${x.id}">${ic('pen', 14)} Edit</button><button class="btn sm ghost" data-del="${x.id}" aria-label="Delete exam">${ic('trash', 14)}</button></div>
      <div style="display:grid;gap:8px;margin-top:10px">${ps.map(p => { const s = DB.byId[p.sid]; if (!s) return ''; const dd = p.date ? dayDiff(today(), p.date) : null, dt = p.date ? new Date(p.date + 'T00:00') : null; const last = s.chapters.filter(c => (p.chapters || []).includes(c.id)).pop();
        return `<div class="examcard" style="--sc:${s.color}"><div class="dd">${dt ? `<b>${dt.getDate()}</b><small>${dt.toLocaleDateString(undefined, { month: 'short' })}</small>` : '<b>?</b><small>date</small>'}</div><div style="min-width:0"><b ${s.id === 'hindi' ? 'lang="hi"' : ''}>${esc(s.name)}</b><div class="tiny" ${s.id === 'hindi' ? 'lang="hi"' : ''}>${(p.chapters || []).length} of ${s.chapters.length} chapters${last ? ' · up to ' + esc(last.t) : ''}</div></div><div class="cd">${dd == null ? '—' : dd < 0 ? 'Done' : dd === 0 ? 'Today' : dd}<small>${dd > 0 ? 'days left' : ''}</small></div></div>`; }).join('')}</div></div>`;
  };

  function editExam(x) {
    const isNew = !x; x = x ? JSON.parse(JSON.stringify(x)) : { id: uid(), name: '', kind: 'Unit test', papers: [] };
    const sh = sheet(isNew ? 'Add exam' : 'Edit exam', '<div id="ee"></div>', { icon: 'examplan', wide: true }); const box = $('#ee', sh.el);
    const paint = () => {
      box.innerHTML = `<div class="grid g2" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><div><label class="fld" for="en">Exam name</label><input type="text" id="en" value="${esc(x.name)}" placeholder="e.g. Pre-board 1"></div><div><label class="fld" for="ek">Type</label><select id="ek">${KINDS.map(k => `<option ${k === x.kind ? 'selected' : ''}>${k}</option>`).join('')}</select></div></div>
      <h3 style="margin:16px 0 6px">Papers</h3><p class="tiny" style="margin:0 0 8px">Pick each subject, its date, and the last chapter in the syllabus. Untick any chapter that is not included.</p>
      <div style="display:grid;gap:12px">${x.papers.map((p, i) => { const s = DB.byId[p.sid]; return `<div class="card" style="--sc:${s.color};border-left:4px solid ${s.color};padding:12px" data-p="${i}">
        <div class="grid g3" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px"><div><label class="fld">Subject</label><select data-f="sid">${DB.subjects.map(z => `<option value="${z.id}" ${z.id === p.sid ? 'selected' : ''}>${esc(z.name)}</option>`).join('')}</select></div>
        <div><label class="fld">Date</label><input type="date" data-f="date" value="${p.date || ''}"></div>
        <div><label class="fld">Up to chapter</label><select data-f="upto"><option value="">Custom selection</option>${s.chapters.map(c => `<option value="${c.idx}">${c.idx + 1}. ${esc(c.t)}</option>`).join('')}<option value="all">Full syllabus</option></select></div></div>
        <details style="margin-top:8px"><summary class="tiny" style="cursor:pointer">${(p.chapters || []).length} of ${s.chapters.length} chapters selected — tap to fine-tune</summary><div class="chkgrid" style="margin-top:6px">${s.chapters.map(c => `<label><input type="checkbox" data-ch="${c.id}" ${(p.chapters || []).includes(c.id) ? 'checked' : ''}><span ${s.id === 'hindi' ? 'lang="hi"' : ''}>${c.idx + 1}. ${esc(c.t)}</span></label>`).join('')}</div></details>
        <button class="btn sm ghost" data-rm style="margin-top:6px">${ic('trash', 14)} Remove paper</button></div>`; }).join('')}</div>
      <div class="row" style="margin-top:12px"><select id="np" style="max-width:260px" aria-label="Subject for new paper">${DB.subjects.map(z => `<option value="${z.id}">${esc(z.name)}</option>`).join('')}</select><button class="btn" id="addp">${ic('plus', 16)} Add paper</button><button class="btn" id="addall">Add all subjects</button></div>
      <div class="row" style="margin-top:18px"><button class="btn pri" id="sv">${ic('check', 16)} Save exam</button><button class="btn ghost" data-close>Cancel</button></div>`;
      $('#en', box).oninput = e => { x.name = e.target.value; };
      $('#ek', box).onchange = e => { x.kind = e.target.value; if (!x.name) { x.name = e.target.value; $('#en', box).value = x.name; } };
      $$('[data-p]', box).forEach(row => { const p = x.papers[+row.dataset.p];
        $('[data-f=sid]', row).onchange = e => { p.sid = e.target.value; p.chapters = DB.byId[p.sid].chapters.map(c => c.id); paint(); };
        $('[data-f=date]', row).onchange = e => { p.date = e.target.value; };
        $('[data-f=upto]', row).onchange = e => { const v = e.target.value; if (v === '') return; const L = DB.byId[p.sid].chapters; p.chapters = (v === 'all' ? L : L.filter(c => c.idx <= +v)).map(c => c.id); paint(); };
        $$('[data-ch]', row).forEach(cb => cb.onchange = () => { const set = new Set(p.chapters || []); cb.checked ? set.add(cb.dataset.ch) : set.delete(cb.dataset.ch); p.chapters = DB.byId[p.sid].chapters.filter(c => set.has(c.id)).map(c => c.id); $('summary', row).textContent = `${p.chapters.length} of ${DB.byId[p.sid].chapters.length} chapters selected — tap to fine-tune`; });
        $('[data-rm]', row).onclick = () => { x.papers.splice(+row.dataset.p, 1); paint(); };
      });
      const lastDate = () => { const L = x.papers.map(p => p.date).filter(Boolean).sort(); if (!L.length) return ''; const d = new Date(L[L.length - 1] + 'T00:00'); d.setDate(d.getDate() + 2); return d.toISOString().slice(0, 10); };
      $('#addp', box).onclick = () => { const sid = $('#np', box).value; x.papers.push({ id: uid(), sid, date: lastDate(), chapters: DB.byId[sid].chapters.map(c => c.id) }); sfx('pop'); paint(); };
      $('#addall', box).onclick = () => { DB.subjects.forEach(s => { if (!x.papers.some(p => p.sid === s.id)) x.papers.push({ id: uid(), sid: s.id, date: lastDate(), chapters: s.chapters.map(c => c.id) }); }); paint(); };
      $('#sv', box).onclick = () => {
        if (!x.name.trim()) { toast('Give the exam a name', 'bad'); $('#en', box).focus(); return; }
        if (!x.papers.length) { toast('Add at least one paper', 'bad'); return; }
        if (x.papers.some(p => !p.date)) { toast('Every paper needs a date', 'bad'); return; }
        const L = exams(), i = L.findIndex(z => z.id === x.id); if (i >= 0) L[i] = x; else L.push(x);
        save(); syncExamDate(); sfx('win'); toast('Exam saved — plan updated', 'ok'); sh.close(); draw();
      };
    };
    paint();
  }
  draw();
}
