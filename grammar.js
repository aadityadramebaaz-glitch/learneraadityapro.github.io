import { logWrong } from '../core/data.js';
import { esc, shuffle } from '../core/util.js';
import { sfx } from '../core/audio.js';
// [instruction, sentence, model answer]
const D = [
  ['Change into the passive voice.', 'The gardener waters the plants every morning.', 'The plants are watered by the gardener every morning.'],
  ['Change into the passive voice.', 'Someone has stolen my bicycle.', 'My bicycle has been stolen.'],
  ['Change into the passive voice.', 'They will announce the results tomorrow.', 'The results will be announced tomorrow.'],
  ['Change into the active voice.', 'The letter was written by Meera.', 'Meera wrote the letter.'],
  ['Change into indirect speech.', 'He said, "I am tired."', 'He said that he was tired.'],
  ['Change into indirect speech.', 'She said to me, "Where do you live?"', 'She asked me where I lived.'],
  ['Change into indirect speech.', 'The teacher said, "Do not make a noise."', 'The teacher told us not to make a noise.'],
  ['Begin: "No sooner…"', 'As soon as the bell rang, the students rushed out.', 'No sooner did the bell ring than the students rushed out.'],
  ['Begin: "Hardly…"', 'The train had just left when we reached the station.', 'Hardly had we reached the station when the train left.'],
  ['Use "too…to".', 'The box is so heavy that I cannot lift it.', 'The box is too heavy for me to lift.'],
  ['Use "unless".', 'If you do not work hard, you will fail.', 'Unless you work hard, you will fail.'],
  ['Begin: "Not only…"', 'He is clever and he is also hardworking.', 'Not only is he clever but he is also hardworking.'],
  ['Join using "although".', 'He was ill. He went to school.', 'Although he was ill, he went to school.'],
  ['Join using a relative pronoun.', 'I met a boy. His father is a pilot.', 'I met a boy whose father is a pilot.'],
  ['Use the comparative degree.', 'Mount Everest is the highest peak in the world.', 'Mount Everest is higher than any other peak in the world.'],
  ['Begin: "Despite…"', 'Though it rained heavily, the match continued.', 'Despite the heavy rain, the match continued.'],
  ['Rewrite using "as soon as".', 'No sooner had he arrived than it began to rain.', 'As soon as he arrived, it began to rain.'],
  ['Begin: "It is…"', 'You should start revising now.', 'It is time you started revising.'],
];
const words = s => s.replace(/[.,!?"“”]/g, m => ' ' + m + ' ').split(/\s+/).filter(Boolean);
export function diff(a, b) { // LCS word diff: marks words in b not in common with a
  const A = words(a.toLowerCase()), Bw = words(b), Bl = Bw.map(x => x.toLowerCase()); const m = A.length, n = Bl.length, L = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = A[i] === Bl[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0; while (j < n) { if (i < m && A[i] === Bl[j]) { out.push([Bw[j], 0]); i++; j++; } else if (i < m && L[i + 1][j] >= L[i][j + 1]) i++; else { out.push([Bw[j], 1]); j++; } }
  return out.map(([w, c]) => c ? `<mark class="hl">${esc(w)}</mark>` : esc(w)).join(' ').replace(/ ([.,!?])/g, '$1');
}
const norm = s => s.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
export function render(host) {
  let Q = shuffle(D.slice()), i = 0, sc = 0;
  const ask = () => { if (i >= Q.length) { host.innerHTML = `<div class="empty"><h2>${sc} / ${Q.length}</h2><button class="btn pri" id="ag">Again</button></div>`; host.querySelector('#ag').onclick = () => { Q = shuffle(D.slice()); i = sc = 0; ask(); }; return; }
    const [ins, s, a] = Q[i]; host.innerHTML = `<div class="qcard card glass" style="max-width:720px"><p class="tiny">${i + 1} / ${Q.length} · score ${sc}</p><b>${esc(ins)}</b><p style="font-size:19px;margin:8px 0 12px">${esc(s)}</p><textarea id="an" rows="3" placeholder="Type your answer" style="font-size:17px"></textarea><div class="row" style="margin-top:10px"><button class="btn pri" id="ck">Check</button><button class="btn ghost" id="sk">Show answer</button></div><div id="fb" style="margin-top:12px"></div></div>`;
    const done = (ok) => { const v = host.querySelector('#an').value.trim(); host.querySelector('#fb').innerHTML = `${v ? `<div class="box ${ok ? 'tip' : 'trap'}"><b>${ok ? 'Correct' : 'Compare'}</b><br>Your answer: ${esc(v)}</div>` : ''}<div class="box def" style="margin-top:8px"><b>Model answer</b> — changed words highlighted<br><span style="font-size:17px">${diff(s, a)}</span></div><button class="btn pri" id="nx" style="margin-top:10px">Next</button>`; host.querySelector('#nx').onclick = () => { i++; ask(); }; };
    host.querySelector('#ck').onclick = () => { const ok = norm(host.querySelector('#an').value) === norm(a); if (ok) sc++; else logWrong({ s: 'engl', q: ins + ': ' + s, ans: a }, -1, 'Grammar lab'); sfx(ok ? 'ok' : 'bad'); done(ok); };
    host.querySelector('#sk').onclick = () => done(false); };
  ask();
}
