// All-in-one: one page that holds every feature — the 14 key features and every older tool.
import { S } from '../core/store.js';
import { esc, i3, ic, $, $$ } from '../core/util.js';
import { FEATURES, KEY } from '../core/nav.js';
const MORE = [
  ['Study tools', [
    ['#/home', 'home', 'Home dashboard', 'Greeting, capsule & achievements'],
    ['#/achievements', 'achieve', 'Achievements', 'Badges, streaks & milestones'],
    ['#/cheat/phy', 'sheet', 'Cheat sheets', 'One-page summaries per subject'],
    ['#/quickref', 'quickref', 'Quick reference', 'Formulas & facts in a flash'],
    ['#/wiki/Light', 'wiki', 'Encyclopedia', 'Wikipedia articles with real images'],
    ['#/subjects', 'video', 'Video lessons', 'Stream inside the app'],
  ]],
  ['Test & revise', [
    ['#/tests', 'mock', 'Mock tests', 'Timed board-style papers'],
    ['#/revise', 'cards', 'Flashcards', 'Spaced repetition'],
    ['#/game/boss', 'boss', 'Boss Round', 'Beat your mistake log'],
    ['#/diary', 'diary', 'Mistake diary', 'Write why it went wrong'],
  ]],
  ['Plan', [
    ['#/plan', 'examplan', 'Exam planner', 'Dates, chapters & today'],
    ['mentor', 'owl', 'Study mentor', 'Tips from your own mistakes'],
    ['search', 'search', 'Search everything', 'Every note, formula & topic'],
  ]],
  ['Make it yours', [
    ['#/themes', 'palette', 'Themes & colours', '5 themes + colour palette'],
    ['#/me', 'settings', 'Settings', 'Profile, sound, backup & data'],
    ['#/credits', 'credits', 'Credits', 'Licences & sources'],
  ]],
];
export function render(root) {
  const card = (href, icon, t, d, i) => `<a class="aicard" href="${href.startsWith('#') ? href : '#/all'}" data-act="${href.startsWith('#') ? '' : href}" style="--i:${i}"><span class="aiic">${i3(icon, 64)}</span><b>${esc(t)}</b><small>${esc(d)}</small></a>`;
  let i = 0;
  root.innerHTML = `<div class="ptitle">${i3('alltools', 76)}<div><span class="kick">Everything in one place</span><h1>All-in-one</h1><p>Every feature of Learners Pro — the key ones and all the extra tools.</p></div></div>
    <div class="aiq"><span>${ic('search', 18)}</span><input id="aq" type="search" placeholder="Find a tool…" aria-label="Find a tool" autocomplete="off"></div>
    <h2 class="sh2">Key features</h2><div class="aigrid">${KEY.map(k => { const f = FEATURES[k]; return card(f.href, f.icon, f.label, f.d, i++); }).join('')}</div>
    ${MORE.map(([g, L]) => `<h2 class="sh2">${esc(g)}</h2><div class="aigrid">${L.map(x => card(...x, i++)).join('')}</div>`).join('')}`;
  root.querySelectorAll('[data-act]').forEach(a => { const act = a.dataset.act; if (!act) return; a.onclick = async e => { e.preventDefault();
    if (act === 'mentor') (await import('./mentor.js')).openMentor(); if (act === 'search') document.getElementById('openSearch')?.click(); }; });
  $('#aq', root).oninput = e => { const q = e.target.value.trim().toLowerCase(); $$('.aicard', root).forEach(c => { c.hidden = !!q && !c.textContent.toLowerCase().includes(q); }); $$('.aigrid', root).forEach(g => { g.hidden = ![...g.children].some(c => !c.hidden); g.previousElementSibling.hidden = g.hidden; }); };
}
