import { logWrong } from '../core/data.js';
import { esc, shuffle } from '../core/util.js';
const D = [
  ['Simile', 'A comparison using "like" or "as".', '"My love is like a red, red rose." — Robert Burns', 'Name the device and explain what the comparison shows.'],
  ['Metaphor', 'A direct comparison without "like" or "as".', '"All the world\'s a stage." — Shakespeare, As You Like It', 'Explain both sides of the comparison.'],
  ['Personification', 'Giving human qualities to non-human things.', '"Because I could not stop for Death, / He kindly stopped for me." — Emily Dickinson', 'Show what human trait is given and why.'],
  ['Alliteration', 'Repetition of the same initial consonant sound in nearby words.', '"The fair breeze blew, the white foam flew" — Coleridge', 'Comment on the sound effect created.'],
  ['Onomatopoeia', 'A word that imitates the sound it describes.', 'buzz, hiss, crackle, thud', 'Link the sound to the mood of the scene.'],
  ['Hyperbole', 'Deliberate exaggeration for effect.', '"Will all great Neptune\'s ocean wash this blood / Clean from my hand?" — Macbeth', 'Explain the emotion being exaggerated.'],
  ['Oxymoron', 'Two contradictory words placed together.', '"Parting is such sweet sorrow." — Romeo and Juliet', 'Explain the mixed feeling it captures.'],
  ['Irony', 'A contrast between what is said or expected and what really happens.', 'A fire station burning down', 'Distinguish verbal, situational and dramatic irony.'],
  ['Dramatic irony', 'The audience knows something a character does not.', 'In Julius Caesar, the audience knows of the conspiracy while Caesar trusts Brutus.', 'Say how it builds tension.'],
  ['Foreshadowing', 'Hints about what will happen later.', 'The Soothsayer\'s "Beware the Ides of March" in Julius Caesar', 'Link the hint to the later event.'],
  ['Soliloquy', 'A character speaks thoughts aloud, alone on stage.', 'Brutus: "It must be by his death…" (Julius Caesar, Act II)', 'Explain what it reveals about the character\'s mind.'],
  ['Aside', 'A remark to the audience that other characters on stage do not hear.', 'Common in Shakespeare\'s plays', 'Contrast with a soliloquy.'],
  ['Pun', 'A play on words with two meanings.', '"A cobbler… a mender of bad soles." — Julius Caesar, Act I', 'Give both meanings.'],
  ['Imagery', 'Language that appeals to the senses.', 'Descriptions of colour, sound, smell, touch, taste', 'Name the sense and the effect.'],
  ['Rhetorical question', 'A question asked for effect, not for an answer.', '"If you prick us, do we not bleed?" — The Merchant of Venice', 'Explain the point it makes.'],
  ['Refrain', 'A line or phrase repeated at intervals in a poem.', 'A chorus-like repeated line', 'Explain what the repetition emphasises.'],
];
export function render(host) {
  host.innerHTML = `<div class="row"><div class="seg" id="md"><button class="on" data-m="deck">Deck</button><button data-m="quiz">Spot the device</button></div></div><div id="b" style="margin-top:12px"></div><p class="tiny" style="margin-top:10px">Quotations are from public-domain classics.</p>`;
  const b = host.querySelector('#b');
  const deck = () => { b.innerHTML = `<div class="grid g3">${D.map(d => `<div class="flip" tabindex="0" style="min-height:190px"><div class="in"><div class="f"><b style="font:800 22px var(--fd)">${esc(d[0])}</b><small class="tiny">${esc(d[1])}</small></div><div class="b" style="font-size:15px;text-align:left"><div>${esc(d[2])}<p class="tiny" style="margin-top:8px"><b>In the exam:</b> ${esc(d[3])}</p></div></div></div></div>`).join('')}</div>`; b.querySelectorAll('.flip').forEach(f => { f.onclick = () => f.classList.toggle('on'); f.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.classList.toggle('on'); } }; }); };
  const quiz = () => { const d = D[Math.random() * D.length | 0], opts = shuffle([d, ...shuffle(D.filter(x => x !== d)).slice(0, 3)]); b.innerHTML = `<div class="card glass" style="max-width:680px"><p style="font-size:19px">${esc(d[2])}</p><div class="stack" style="margin-top:10px">${opts.map(o => `<button class="opt" data-n="${esc(o[0])}">${esc(o[0])}</button>`).join('')}</div></div>`; b.querySelectorAll('.opt').forEach(o => o.onclick = () => { if (o.dataset.n !== d[0]) logWrong({ s: 'engl', q: d[2], o: opts.map(z => z[0]), a: opts.indexOf(d), x: d[1] }, opts.findIndex(z => z[0] === o.dataset.n), 'Devices lab'); b.querySelectorAll('.opt').forEach(x => { x.disabled = true; x.classList.add(x.dataset.n === d[0] ? 'right' : x === o ? 'wrong' : ''); }); setTimeout(quiz, 1400); }); };
  host.querySelectorAll('#md button').forEach(x => x.onclick = () => { host.querySelectorAll('#md button').forEach(y => y.classList.toggle('on', y === x)); x.dataset.m === 'deck' ? deck() : quiz(); });
  deck();
}
