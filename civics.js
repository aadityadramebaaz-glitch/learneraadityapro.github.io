import { esc } from '../core/util.js';
const M = [
  ['Lok Sabha vs Rajya Sabha', ['Lok Sabha', 'Rajya Sabha'], [
    ['Also called', 'House of the People (lower house)', 'Council of States (upper house)'],
    ['Maximum strength', '550 elected members (nomination of 2 Anglo-Indians ended in 2020); present strength 543', '250 — 238 elected + 12 nominated by the President for art, literature, science, social service'],
    ['Election', 'Directly by voters (universal adult franchise)', 'Indirectly by elected MLAs, by proportional representation (single transferable vote)'],
    ['Term', '5 years; can be dissolved earlier', 'Permanent house; members serve 6 years, one-third retire every 2 years'],
    ['Minimum age', '25 years', '30 years'],
    ['Presiding officer', 'Speaker', 'Vice-President (Chairman, ex officio)'],
    ['Money bills', 'Introduced only here; final say', 'Can only delay for 14 days'],
    ['Special powers', 'No-confidence motion; Council of Ministers is responsible to it', 'Can empower Parliament to legislate on a State List subject (Art. 249); can create new All-India Services (Art. 312)']]],
  ['President vs Prime Minister', ['President', 'Prime Minister'], [
    ['Role', 'Head of State; nominal (constitutional) executive', 'Head of Government; real executive'],
    ['How chosen', 'Elected indirectly by an electoral college of elected MPs and elected MLAs of states and the UTs of Delhi and Puducherry', 'Appointed by the President — the leader of the majority party or coalition in the Lok Sabha'],
    ['Term', '5 years; eligible for re-election', 'No fixed term — holds office while enjoying majority support in the Lok Sabha'],
    ['Removal', 'Impeachment by Parliament for violating the Constitution', 'Loss of majority / no-confidence motion'],
    ['Qualification', 'Citizen, at least 35, qualified to be a Lok Sabha member', 'Must be (or within 6 months become) a Member of Parliament'],
    ['Key powers', 'Emergency powers (Art. 352, 356, 360), ordinances (Art. 123), pardons (Art. 72)', 'Leads the Council of Ministers, advises the President, link between President and Cabinet']]],
  ['Supreme Court vs High Court', ['Supreme Court', 'High Court'], [
    ['Level', 'Highest court of India', 'Highest court of a state'],
    ['Composition', 'Chief Justice of India + up to 33 other judges', 'Chief Justice + other judges as the President decides'],
    ['Appointment', 'By the President (collegium system)', 'By the President, consulting the CJI and the Governor'],
    ['Retirement age', '65 years', '62 years'],
    ['Writs', 'Article 32 — only for Fundamental Rights', 'Article 226 — Fundamental Rights and other legal rights'],
    ['Jurisdiction', 'Original, appellate and advisory (Art. 143); court of record', 'Original, appellate, supervisory over subordinate courts; court of record']]],
];
export function render(host) {
  host.innerHTML = `<div class="seg" id="mt">${M.map((m, i) => `<button class="${i ? '' : 'on'}" data-i="${i}">${esc(m[0])}</button>`).join('')}</div><label class="row nw" style="margin-top:10px"><input type="checkbox" id="hide"> Hide answers (tap a cell to reveal)</label><div id="mx" style="margin-top:12px"></div><p class="tiny" style="margin-top:10px">Check numbers against your current textbook edition — amendments change them.</p>`;
  let i = 0; const draw = () => { const [, h, rows] = M[i], hide = host.querySelector('#hide').checked; host.querySelector('#mx').innerHTML = `<div class="scroll-x"><table class="cmp"><thead><tr><th></th><th>${h[0]}</th><th>${h[1]}</th></tr></thead><tbody>${rows.map(r => `<tr><th>${esc(r[0])}</th>${[r[1], r[2]].map(c => `<td ${hide ? 'data-h style="cursor:pointer;color:transparent;background:repeating-linear-gradient(45deg,var(--bg2),var(--bg2) 6px,transparent 6px,transparent 12px)"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
  host.querySelector('#mx').onclick = e => { const td = e.target.closest('[data-h]'); if (td) { td.removeAttribute('style'); td.removeAttribute('data-h'); } };
  host.querySelectorAll('#mt button').forEach(b => b.onclick = () => { i = +b.dataset.i; host.querySelectorAll('#mt button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  host.querySelector('#hide').onchange = draw; draw();
}
