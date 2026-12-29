import { esc, i3 } from '../core/util.js';
const USED = [
  ['Three.js r160', 'MIT License', '3D viewer, trophy shelf and the 3D solids lab. Bundled locally in vendor/three/ with its licence file.'],
  ['Plus Jakarta Sans', 'SIL Open Font License 1.1', 'Display and heading typeface, bundled as a local WOFF2.'],
  ['Mukta', 'SIL Open Font License 1.1', 'Body and Devanagari typeface with Hindi-friendly line height, bundled as local WOFF2.'],
  ['Learners ICSE 10 icon set', 'From the original Learners project', '63 glossy 3D icons, converted from inline JavaScript strings into small WebP sprites.'],
  ['Wikipedia concept extracts', 'CC BY-SA 4.0', 'Short "Read more" summaries in the offline encyclopedia. Text is shortened; reuse needs the same licence and attribution to Wikipedia contributors.'],
  ['Notes, questions, diagrams, labs', 'Original to this app', 'Chapter notes, 7,000+ practice questions, flashcards, procedural 3D models, SVG diagrams and all interactive labs.'],
];
const SOURCES = [
  ['NIH 3D', 'Medical and anatomy models', 'Check the licence on each model page; many are public domain or CC BY.'],
  ['BodyParts3D', 'Human anatomy meshes', 'CC BY-SA 2.1 Japan — credit the Database Center for Life Science.'],
  ['NASA 3D Resources', 'Planets, spacecraft', 'Free to use; NASA insignia rules apply.'],
  ['Smithsonian Open Access', 'Scanned artefacts and specimens', 'Items marked CC0 only.'],
  ['Poly Haven', 'HDRIs, textures, models', 'CC0 — no attribution needed (credit appreciated).'],
  ['ambientCG', 'PBR textures and materials', 'CC0.'],
  ['Kenney, Quaternius', 'Stylised game-style models', 'CC0.'],
  ['Poly Pizza', 'Low-poly models', 'Mixed CC0 and CC BY — record the author for CC BY.'],
  ['Bioicons, Servier Medical Art, SciDraw', 'Biology and lab illustrations', 'Mostly CC BY — attribution required; some CC0.'],
  ['PhyloPic', 'Organism silhouettes', 'Per-image: CC0, CC BY or CC BY-NC — avoid NC for a free app you may distribute.'],
  ['Openclipart', 'General illustrations', 'Public domain.'],
];
export function render(root) {
  root.innerHTML = `<div class="section" style="margin-top:24px;max-width:860px"><div class="row nw">${i3('sparkle', 56)}<div><h1>Credits & licences</h1><p class="muted" style="margin:0">Learners Pro is free forever, works offline and sends nothing anywhere.</p></div></div>
  <h2 style="margin-top:24px">Built with</h2><div class="stack">${USED.map(([a, l, d]) => `<div class="card glass"><div class="row"><b class="grow">${esc(a)}</b><span class="tag">${esc(l)}</span></div><p class="tiny" style="margin:4px 0 0">${esc(d)}</p></div>`).join('')}</div>
  <h2 style="margin-top:28px">Adding your own 3D models or illustrations</h2>
  <p>Drop a compressed <code>.glb</code> into <code>assets/models/</code>, map it to a chapter in <code>assets/models/models.json</code>, add a line to <code>CREDITS.md</code>, then run <code>python3 tools/build.py</code>. The build checks that every mapped file exists and has a credit entry. Recommended free sources (search them by name):</p>
  <div class="scroll-x"><table class="cmp"><thead><tr><th>Source</th><th>Good for</th><th>Licence rule</th></tr></thead><tbody>${SOURCES.map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>
  <div class="box tip" style="margin-top:16px"><b>Credit ledger format</b><pre style="white-space:pre-wrap;margin:6px 0 0;font-size:13px">file: assets/models/heart.glb
title: Human heart  ·  author: (creator name)
source: (site name and page title)  ·  licence: CC BY 4.0
changes: decimated to 12k triangles, Draco/Meshopt compressed</pre></div>
  <p class="tiny" style="margin-top:20px">ICSE is a registered name of the Council for the Indian School Certificate Examinations. This app is an independent study aid and is not affiliated with or endorsed by CISCE. Always confirm the current syllabus and timetable from your school.</p></div>`;
}
