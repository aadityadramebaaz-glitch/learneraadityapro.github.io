import { slider, bindSliders, val, ro, fx } from './_kit.js';
export function render(host) {
  host.innerHTML = `<div class="seg" id="mode" style="margin-bottom:10px"><button class="on" data-m="s">Series</button><button data-m="p">Parallel</button><button data-m="m">R₁ + (R₂ ∥ R₃)</button></div>
  <div class="card glass" style="padding:8px"><svg id="sch" viewBox="0 0 600 300" style="width:100%;height:auto" role="img" aria-label="Circuit diagram"></svg></div>
  <div class="grid g3" style="margin-top:12px">${slider('E', 'EMF ε', 1, 24, .5, 12, ' V')}${slider('r', 'Internal resistance r', 0, 5, .5, 1, ' Ω')}${slider('R1', 'R₁', 1, 30, 1, 6, ' Ω')}${slider('R2', 'R₂', 1, 30, 1, 3, ' Ω')}${slider('R3', 'R₃', 1, 30, 1, 6, ' Ω')}</div><div id="out" style="margin-top:12px"></div><div class="box eq" id="wk" style="margin-top:12px"></div>`;
  let m = 's'; const sv = host.querySelector('#sch');
  host.querySelectorAll('#mode button').forEach(b => b.onclick = () => { m = b.dataset.m; host.querySelectorAll('#mode button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  bindSliders(host, ['E', 'r', 'R1', 'R2', 'R3'], () => draw(), { E: ' V', r: ' Ω', R1: ' Ω', R2: ' Ω', R3: ' Ω' });
  const res = (x, y, t, vert) => vert ? `<rect x="${x - 12}" y="${y - 30}" width="24" height="60" rx="6" fill="var(--card-solid)" stroke="currentColor" stroke-width="2.5"/><text x="${x + 20}" y="${y + 5}" font-size="15" fill="currentColor" font-weight="700">${t}</text>` : `<rect x="${x - 30}" y="${y - 12}" width="60" height="24" rx="6" fill="var(--card-solid)" stroke="currentColor" stroke-width="2.5"/><text x="${x - 12}" y="${y - 20}" font-size="15" fill="currentColor" font-weight="700">${t}</text>`;
  function draw() {
    const E = val(host, 'E'), r = val(host, 'r'), R1 = val(host, 'R1'), R2 = val(host, 'R2'), R3 = val(host, 'R3'); let R, parts, steps;
    if (m === 's') { R = R1 + R2 + R3; steps = `R = R₁ + R₂ + R₃ = ${R1} + ${R2} + ${R3} = ${fx(R)} Ω`; }
    else if (m === 'p') { R = 1 / (1 / R1 + 1 / R2 + 1 / R3); steps = `1/R = 1/${R1} + 1/${R2} + 1/${R3} ⇒ R = ${fx(R)} Ω`; }
    else { const p = R2 * R3 / (R2 + R3); R = R1 + p; steps = `R₂∥R₃ = (${R2}×${R3})/(${R2}+${R3}) = ${fx(p)} Ω; R = ${R1} + ${fx(p)} = ${fx(R)} Ω`; }
    const I = E / (R + r), V = E - I * r;
    if (m === 's') parts = [[R1, I], [R2, I], [R3, I]]; else if (m === 'p') parts = [[R1, V / R1], [R2, V / R2], [R3, V / R3]]; else { const Vp = V - I * R1; parts = [[R1, I], [R2, Vp / R2], [R3, Vp / R3]]; }
    const sp = Math.max(.4, 3.2 - I * .5);
    const wire = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"';
    const flow = `fill="none" stroke="#FFB020" stroke-width="3" stroke-dasharray="2 18" stroke-linecap="round" style="animation:flow ${sp}s linear infinite"`;
    let body = '';
    if (m === 's') { const p = 'M60 230 V60 H540 V230 H305 M285 230 H60'; body = `<path d="${p}" ${wire}/><path d="${p}" ${flow}/>${res(170, 60, 'R₁')}${res(300, 60, 'R₂')}${res(430, 60, 'R₃')}`; }
    else if (m === 'p') { const p = 'M60 230 V40 H540 V230 H305 M285 230 H60 M150 40 V120 H450 V40 M150 120 V200 H450 V120'; body = `<path d="${p}" ${wire}/><path d="${p}" ${flow}/>${res(300, 40, 'R₁')}${res(300, 120, 'R₂')}${res(300, 200, 'R₃')}`; }
    else { const p = 'M60 230 V80 H300 M300 40 V120 M300 40 H540 V80 M300 120 H540 V80 M540 80 V230 H305 M285 230 H60'; body = `<path d="${p}" ${wire}/><path d="${p}" ${flow}/>${res(160, 80, 'R₁')}${res(420, 40, 'R₂')}${res(420, 120, 'R₃')}`; }
    sv.innerHTML = `<style>@keyframes flow{to{stroke-dashoffset:-40}}</style><g style="color:var(--ink)">${body}<line x1="285" y1="205" x2="285" y2="255" stroke="currentColor" stroke-width="4"/><line x1="305" y1="215" x2="305" y2="245" stroke="currentColor" stroke-width="7"/><text x="270" y="285" font-size="15" font-weight="700" fill="currentColor">ε = ${E} V, r = ${r} Ω</text><circle cx="${m === 'p' ? 100 : 100}" cy="${m === 'p' ? 40 : m === 'm' ? 80 : 60}" r="17" fill="var(--card-solid)" stroke="#FF4F9A" stroke-width="3"/><text x="94" y="${m === 'p' ? 46 : m === 'm' ? 86 : 66}" font-weight="800" fill="#FF4F9A">A</text></g>`;
    host.querySelector('#out').innerHTML = ro([['Total R', fx(R) + ' Ω'], ['Current I', fx(I) + ' A'], ['Terminal V', fx(V) + ' V'], ['Lost volts Ir', fx(I * r) + ' V'], ['Power out', fx(V * I) + ' W']]) + `<div class="readout" style="margin-top:8px">${parts.map(([R, i], k) => `<div><span>R${'₁₂₃'[k]} = ${R} Ω</span><b>${fx(i)} A · ${fx(i * R)} V</b></div>`).join('')}</div>`;
    host.querySelector('#wk').innerHTML = `<b>Working</b><br>${steps}<br>I = ε/(R + r) = ${E}/(${fx(R)} + ${r}) = ${fx(I)} A<br>V = ε − Ir = ${E} − ${fx(I)}×${r} = ${fx(V)} V`;
  }
  draw();
}
