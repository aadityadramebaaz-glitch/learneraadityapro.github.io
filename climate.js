import { board, css, fx, ro } from './_kit.js';
const MO = 'JFMAMJJASOND'.split('');
// Illustrative practice data (not real station records)
const PRE = { 'Sample A — tropical monsoon': [[24, 26, 29, 32, 33, 31, 28, 28, 28, 27, 25, 23], [10, 15, 12, 20, 60, 280, 560, 480, 300, 90, 25, 8]], 'Sample B — cold desert-like': [[-6, -4, 2, 8, 13, 17, 20, 19, 15, 8, 1, -4], [8, 6, 9, 10, 12, 8, 14, 16, 10, 5, 4, 7]], 'Sample C — southern hemisphere': [[27, 27, 25, 21, 17, 14, 13, 15, 18, 21, 24, 26], [110, 95, 90, 70, 50, 40, 35, 40, 55, 75, 90, 105]] };
export function render(host) {
  host.innerHTML = `<div class="chips" id="pre">${Object.keys(PRE).map((k, i) => `<button class="chip ${i ? '' : 'on'}" data-k="${k}">${k}</button>`).join('')}</div><div id="bd" style="margin-top:10px"></div>
  <div class="scroll-x" style="margin-top:10px"><table class="cmp" style="min-width:640px"><thead><tr><th></th>${MO.map(m => `<th>${m}</th>`).join('')}</tr></thead><tbody><tr><th>Temp °C</th>${MO.map((_, i) => `<td><input type="number" data-t="${i}" style="min-height:34px;padding:4px;width:52px"></td>`).join('')}</tr><tr><th>Rain mm</th>${MO.map((_, i) => `<td><input type="number" data-r="${i}" style="min-height:34px;padding:4px;width:52px"></td>`).join('')}</tr></tbody></table></div><div id="out" style="margin-top:12px"></div><p class="tiny" style="margin-top:6px">Presets are made-up practice data. Enter values from your textbook or question paper to analyse a real station.</p>`;
  const B = board(host.querySelector('#bd'), .5, 240, 400); const get = k => [...host.querySelectorAll(`[data-${k}]`)].map(i => +i.value || 0);
  const load = k => { const [t, r] = PRE[k]; host.querySelectorAll('[data-t]').forEach((el, i) => el.value = t[i]); host.querySelectorAll('[data-r]').forEach((el, i) => el.value = r[i]); B.redraw(); };
  B.draw = () => {
    const { ctx, W, H } = B, T = get('t'), R = get('r'), p = 44, w = (W - p * 2) / 12, rMax = Math.max(100, ...R) * 1.1, tMin = Math.min(0, ...T) - 2, tMax = Math.max(...T) + 4;
    ctx.clearRect(0, 0, W, H); const yR = v => H - p - v / rMax * (H - p * 2), yT = v => H - p - (v - tMin) / (tMax - tMin) * (H - p * 2);
    ctx.font = '600 11px Jakarta,sans-serif'; ctx.fillStyle = css('--ink3'); ctx.strokeStyle = css('--line');
    for (let k = 0; k <= 4; k++) { const y = p + k * (H - p * 2) / 4; ctx.beginPath(); ctx.moveTo(p, y); ctx.lineTo(W - p, y); ctx.stroke(); ctx.fillText(Math.round(rMax * (1 - k / 4)), 4, y + 4); ctx.fillText(Math.round(tMax - (tMax - tMin) * k / 4) + '°', W - p + 6, y + 4); }
    R.forEach((v, i) => { const g = ctx.createLinearGradient(0, yR(v), 0, H - p); g.addColorStop(0, '#5AB8FF'); g.addColorStop(1, '#2A6FD1'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(p + i * w + w * .15, yR(v), w * .7, H - p - yR(v), [6, 6, 0, 0]); ctx.fill(); ctx.fillStyle = css('--ink2'); ctx.fillText(MO[i], p + i * w + w * .4, H - p + 16); });
    ctx.strokeStyle = '#FF4F9A'; ctx.lineWidth = 3; ctx.beginPath(); T.forEach((v, i) => { const x = p + i * w + w / 2; i ? ctx.lineTo(x, yT(v)) : ctx.moveTo(x, yT(v)); }); ctx.stroke(); T.forEach((v, i) => { ctx.fillStyle = '#FF4F9A'; ctx.beginPath(); ctx.arc(p + i * w + w / 2, yT(v), 4, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#2A6FD1'; ctx.fillText('Rainfall (mm)', 4, p - 14); ctx.fillStyle = '#FF4F9A'; ctx.fillText('Temperature (°C)', W - p - 90, p - 14);
    const mx = Math.max(...T), mn = Math.min(...T), tot = R.reduce((a, b) => a + b, 0), hot = T.indexOf(mx), wet = R.indexOf(Math.max(...R)); const summer = [4, 5, 6, 7].map(i => R[i]).reduce((a, b) => a + b, 0) + R[8];
    const hemi = [4, 5, 6, 7].includes(hot) ? 'Northern hemisphere (hottest in May–August)' : [11, 0, 1].includes(hot) ? 'Southern hemisphere (hottest in Dec–Feb)' : 'Unclear — near the equator?';
    const fullM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    host.querySelector('#out').innerHTML = ro([['Annual range', fx(mx - mn, 1) + ' °C'], ['Mean annual temp', fx(T.reduce((a, b) => a + b, 0) / 12, 1) + ' °C'], ['Total rainfall', tot + ' mm'], ['Hottest month', fullM[hot]], ['Wettest month', fullM[wet]], ['Hemisphere', hemi]]) + `<p class="tiny" style="margin-top:8px">${summer / tot > .7 ? 'Over 70% of rain falls May–September: a summer-monsoon pattern.' : tot < 250 ? 'Very low annual rainfall: arid conditions.' : 'Rainfall is spread across the year.'} Annual range = highest − lowest monthly temperature.</p>`;
  };
  host.querySelectorAll('input[type=number]').forEach(i => i.oninput = () => B.redraw());
  host.querySelectorAll('#pre .chip').forEach(b => b.onclick = () => { host.querySelectorAll('#pre .chip').forEach(x => x.classList.toggle('on', x === b)); load(b.dataset.k); });
  load(Object.keys(PRE)[0]); return () => B.dispose();
}
