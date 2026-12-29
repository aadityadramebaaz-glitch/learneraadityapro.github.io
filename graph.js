import { esc } from '../core/util.js';
import { board, drag, css, fx, ro } from './_kit.js';
import { compile } from './expr.js';
const COL = ['#FF4F9A', '#7B5CFF', '#2EC5A0'];
export function render(host) {
  host.innerHTML = `<div class="grid g2" style="align-items:start"><div><div id="bd"></div><p class="tiny" style="margin-top:6px">Drag to pan · tap a point on the grid to place point P.</p></div><div class="stack">
  <div class="card glass"><h3>Plot y = f(x)</h3>${[0, 1, 2].map(k => `<div class="row nw" style="margin-top:8px"><span style="width:12px;height:12px;border-radius:50%;background:${COL[k]}"></span><input type="text" id="f${k}" value="${['2x+1', 'x^2-4', ''][k]}" placeholder="e.g. 3x-2, x^2-5x+6, sqrt(x)" spellcheck="false" aria-label="Function ${k + 1}"></div>`).join('')}<p class="tiny" id="ferr" style="color:var(--bad)"></p></div>
  <div class="card glass"><h3>Reflection of P</h3><div class="grid g2" style="margin-top:6px"><div><label class="fld" for="px">P x</label><input type="number" id="px" value="3"></div><div><label class="fld" for="py">P y</label><input type="number" id="py" value="2"></div></div><div class="seg" id="rf" style="margin-top:8px"><button class="on" data-r="x">in x-axis</button><button data-r="y">in y-axis</button><button data-r="o">in origin</button><button data-r="xa">x = a</button><button data-r="yb">y = b</button></div><div class="row nw" style="margin-top:8px"><label class="fld" for="ab" style="margin:0">a / b =</label><input type="number" id="ab" value="1" style="max-width:100px"></div><div id="rout" style="margin-top:8px"></div></div>
  <div class="card glass"><h3>Section formula & line through A, B</h3><div class="grid g4" style="grid-template-columns:repeat(4,1fr);margin-top:6px">${[['ax', -2], ['ay', 1], ['bx', 4], ['by', 5]].map(([i, v]) => `<div><label class="fld" for="${i}">${i[0].toUpperCase()}${i[1]}</label><input type="number" id="${i}" value="${v}"></div>`).join('')}</div><div class="grid g2" style="margin-top:6px"><div><label class="fld" for="m">m</label><input type="number" id="m" value="1"></div><div><label class="fld" for="n">n</label><input type="number" id="n" value="2"></div></div><div id="sout" style="margin-top:8px"></div></div></div></div>`;
  const B = board(host.querySelector('#bd'), .9, 300, 560); let cx = 0, cy = 0, sc = 28, rf = 'x';
  const g = id => +host.querySelector('#' + id).value;
  const fns = () => { const out = []; host.querySelector('#ferr').textContent = ''; [0, 1, 2].forEach(k => { const v = host.querySelector('#f' + k).value.trim(); if (!v) return; try { out.push([compile(v), COL[k]]); } catch (e) { host.querySelector('#ferr').textContent = `Line ${k + 1}: ${e.message}`; } }); return out; };
  const refl = () => { const x = g('px'), y = g('py'), a = g('ab'); return { x: [x, -y], y: [-x, y], o: [-x, -y], xa: [2 * a - x, y], yb: [x, 2 * a - y] }[rf]; };
  B.draw = () => {
    const { ctx, W, H } = B, ox = W / 2 + cx, oy = H / 2 + cy, X = v => ox + v * sc, Y = v => oy - v * sc; ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1; ctx.strokeStyle = css('--line'); ctx.fillStyle = css('--ink3'); ctx.font = '600 10px Jakarta,sans-serif';
    for (let i = Math.floor(-ox / sc); i <= (W - ox) / sc; i++) { ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), H); ctx.stroke(); if (i && i % 2 === 0) ctx.fillText(i, X(i) - 4, oy + 12); }
    for (let i = Math.floor((oy - H) / sc); i <= oy / sc; i++) { ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(W, Y(i)); ctx.stroke(); if (i && i % 2 === 0) ctx.fillText(i, ox + 4, Y(i) + 3); }
    ctx.strokeStyle = css('--ink'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(W, oy); ctx.moveTo(ox, 0); ctx.lineTo(ox, H); ctx.stroke();
    fns().forEach(([f, c]) => { ctx.strokeStyle = c; ctx.lineWidth = 2.6; ctx.beginPath(); let pen = false; for (let px = 0; px <= W; px += 1.5) { const x = (px - ox) / sc, y = f(x); if (!isFinite(y) || Math.abs(y) > 1e4) { pen = false; continue; } const py = Y(y); pen ? ctx.lineTo(px, py) : ctx.moveTo(px, py); pen = true; } ctx.stroke(); });
    const P = [g('px'), g('py')], Q = refl(), a = g('ab');
    ctx.setLineDash([5, 5]); ctx.strokeStyle = '#FF7A2F'; ctx.lineWidth = 1.6; if (rf === 'xa') { ctx.beginPath(); ctx.moveTo(X(a), 0); ctx.lineTo(X(a), H); ctx.stroke(); } if (rf === 'yb') { ctx.beginPath(); ctx.moveTo(0, Y(a)); ctx.lineTo(W, Y(a)); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(X(P[0]), Y(P[1])); ctx.lineTo(X(Q[0]), Y(Q[1])); ctx.stroke(); ctx.setLineDash([]);
    const dot = ([x, y], c, t) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(x), Y(y), 6, 0, 7); ctx.fill(); ctx.font = '800 12px Jakarta,sans-serif'; ctx.fillText(`${t}(${fx(x)}, ${fx(y)})`, X(x) + 8, Y(y) - 8); };
    dot(P, '#FF7A2F', 'P'); dot(Q, '#7B5CFF', "P'");
    const A = [g('ax'), g('ay')], Bp = [g('bx'), g('by')], m = g('m'), n = g('n'), S = [(m * Bp[0] + n * A[0]) / (m + n), (m * Bp[1] + n * A[1]) / (m + n)];
    ctx.strokeStyle = '#2EC5A0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(A[0]), Y(A[1])); ctx.lineTo(X(Bp[0]), Y(Bp[1])); ctx.stroke(); dot(A, '#2EC5A0', 'A'); dot(Bp, '#2EC5A0', 'B'); dot(S, '#FFB020', 'S');
    host.querySelector('#rout').innerHTML = ro([['P', `(${P})`], ["Image P'", `(${Q.map(v => fx(v))})`]]);
    const sl = (Bp[1] - A[1]) / (Bp[0] - A[0]), c = A[1] - sl * A[0], d = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]);
    host.querySelector('#sout').innerHTML = ro([['S divides AB in ' + m + ':' + n, `(${fx(S[0])}, ${fx(S[1])})`], ['Mid-point', `(${fx((A[0] + Bp[0]) / 2)}, ${fx((A[1] + Bp[1]) / 2)})`], ['Slope m', isFinite(sl) ? fx(sl, 3) : 'undefined (vertical)'], ['Equation', isFinite(sl) ? `y = ${fx(sl, 3)}x ${c < 0 ? '−' : '+'} ${fx(Math.abs(c), 3)}` : `x = ${A[0]}`], ['Distance AB', fx(d, 3)]]) + `<p class="tiny" style="margin-top:6px">S = ((m·x₂ + n·x₁)/(m+n), (m·y₂ + n·y₁)/(m+n)); slope = (y₂ − y₁)/(x₂ − x₁).</p>`;
  };
  host.querySelectorAll('input').forEach(i => i.oninput = () => B.redraw());
  host.querySelectorAll('#rf button').forEach(b => b.onclick = () => { rf = b.dataset.r; host.querySelectorAll('#rf button').forEach(x => x.classList.toggle('on', x === b)); B.redraw(); });
  let st, moved; drag(B.cv, { down: p => { st = p; moved = false; }, move: p => { cx += p.x - st.x; cy += p.y - st.y; if (Math.abs(p.x - st.x) + Math.abs(p.y - st.y) > 2) moved = true; st = p; B.redraw(); }, up: p => { if (!moved) { host.querySelector('#px').value = Math.round((p.x - B.W / 2 - cx) / sc); host.querySelector('#py').value = Math.round(-(p.y - B.H / 2 - cy) / sc); B.redraw(); } } });
  B.cv.addEventListener('wheel', e => { e.preventDefault(); sc = Math.max(8, Math.min(80, sc * (e.deltaY < 0 ? 1.1 : .9))); B.redraw(); }, { passive: false });
  return () => B.dispose();
}
