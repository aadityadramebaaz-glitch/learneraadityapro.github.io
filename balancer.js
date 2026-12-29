import { esc } from '../core/util.js';
import { ro, fx } from './_kit.js';
const AM = { H: 1, He: 4, Li: 7, C: 12, N: 14, O: 16, F: 19, Ne: 20, Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, Ar: 40, K: 39, Ca: 40, Cr: 52, Mn: 55, Fe: 56, Co: 59, Ni: 59, Cu: 63.5, Zn: 65, Br: 80, Ag: 108, I: 127, Ba: 137, Pb: 207, Hg: 201, Sn: 119, Au: 197, B: 11, Be: 9 };
const SUB = s => s.replace(/(?<=[A-Za-z)\]])\d+/g, n => [...n].map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('')).replace(/\./g, '·');
export function parse(f) { // returns {El: count}; supports (), [], ·hydrate
  const out = {}; f.split(/[.·*]/).forEach((part, pi) => {
    let mult = 1; const mm = part.match(/^(\d+)(.*)$/); if (pi > 0 && mm) { mult = +mm[1]; part = mm[2]; }
    const st = [{}]; const re = /([A-Z][a-z]?)(\d*)|([(\[])|([)\]])(\d*)/g; let m, used = 0;
    while ((m = re.exec(part))) { used += m[0].length; if (m[1]) { const t = st[st.length - 1]; t[m[1]] = (t[m[1]] || 0) + (+m[2] || 1); } else if (m[3]) st.push({}); else { const t = st.pop(), k = +m[5] || 1, p = st[st.length - 1]; if (!p) throw Error('Unbalanced brackets'); for (const e in t) p[e] = (p[e] || 0) + t[e] * k; } }
    if (used !== part.length || st.length !== 1) throw Error(`Can't read “${part}”`); for (const e in st[0]) out[e] = (out[e] || 0) + st[0][e] * mult;
  }); return out;
}
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
function frac(n, d = 1) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; }
const fa = (a, b) => frac(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), fm = (a, b) => frac(a[0] * b[0], a[1] * b[1]), fd = (a, b) => frac(a[0] * b[1], a[1] * b[0]);
export function balance(eq) {
  const [L, R] = eq.replace(/→|->|=/, '>').split('>'); if (!R) throw Error('Use → or = between reactants and products');
  const sp = s => s.split('+').map(x => x.trim()).filter(Boolean); const lhs = sp(L), rhs = sp(R), all = [...lhs, ...rhs];
  const P = all.map(parse); const els = [...new Set(P.flatMap(o => Object.keys(o)))];
  const M = els.map(e => P.map((o, j) => frac((o[e] || 0) * (j < lhs.length ? 1 : -1))));
  const n = all.length, rows = M.length; let r = 0; const piv = [];
  for (let c = 0; c < n && r < rows; c++) { let p = r; while (p < rows && M[p][c][0] === 0) p++; if (p === rows) continue; [M[r], M[p]] = [M[p], M[r]]; const pv = M[r][c]; M[r] = M[r].map(x => fd(x, pv)); for (let i = 0; i < rows; i++) if (i !== r && M[i][c][0]) { const k = M[i][c]; M[i] = M[i].map((x, j) => fa(x, fm(frac(-k[0], k[1]), M[r][j]))); } piv.push(c); r++; }
  const free = [...Array(n).keys()].filter(c => !piv.includes(c)); if (free.length !== 1) throw Error(free.length ? 'More than one way to balance — check the formulae' : 'This equation cannot be balanced');
  const x = Array(n).fill(null); x[free[0]] = frac(1); piv.forEach((c, i) => { x[c] = frac(-M[i][free[0]][0], M[i][free[0]][1]); });
  const l = x.reduce((a, v) => a * v[1] / gcd(a, v[1]), 1); let co = x.map(v => v[0] * l / v[1]); if (co.some(v => v <= 0)) { if (co.every(v => v < 0)) co = co.map(v => -v); else throw Error('No positive solution — a species may be on the wrong side'); }
  const g = co.reduce(gcd); co = co.map(v => v / g);
  const fmt = (arr, off) => arr.map((s, i) => (co[i + off] > 1 ? co[i + off] : '') + SUB(s)).join(' + ');
  return { text: fmt(lhs, 0) + ' → ' + fmt(rhs, lhs.length), co, els, all, P, nL: lhs.length };
}
export const molar = f => { const p = parse(f); let m = 0; for (const e in p) { if (!AM[e]) throw Error(`No atomic mass stored for ${e}`); m += AM[e] * p[e]; } return { m, p }; };
const EX = ['Fe + O2 → Fe3O4', 'C3H8 + O2 → CO2 + H2O', 'Cu + HNO3 → Cu(NO3)2 + NO + H2O', 'Al + H2SO4 → Al2(SO4)3 + H2', 'NH3 + O2 → NO + H2O', 'KMnO4 + HCl → KCl + MnCl2 + Cl2 + H2O', 'Pb(NO3)2 → PbO + NO2 + O2'];
export function render(host) {
  host.innerHTML = `<div class="grid g2" style="align-items:start"><div class="card glass"><h3>Balance an equation</h3><label class="fld" for="eq" style="margin-top:8px">Equation (use → or =)</label><input type="text" id="eq" value="${EX[2]}" autocomplete="off" spellcheck="false"><div class="chips" style="margin-top:8px">${EX.map(e => `<button class="chip" data-e="${esc(e)}">${esc(SUB(e))}</button>`).join('')}</div><div id="bo" style="margin-top:12px"></div></div>
  <div class="card glass"><h3>Mole calculator</h3><label class="fld" for="mf" style="margin-top:8px">Formula</label><input type="text" id="mf" value="CaCO3" spellcheck="false"><div class="grid g2" style="margin-top:8px"><div><label class="fld" for="mk">I know the</label><select id="mk"><option value="g">Mass (g)</option><option value="mol">Moles</option><option value="L">Gas volume at STP (L)</option><option value="n">Number of particles</option></select></div><div><label class="fld" for="mv">Value</label><input type="number" id="mv" value="50" step="any"></div></div><div id="mo" style="margin-top:12px"></div></div></div>`;
  const eq = host.querySelector('#eq'), bo = host.querySelector('#bo');
  const run = () => { try { const r = balance(eq.value); bo.innerHTML = `<div class="formula" style="font-size:18px">${esc(r.text)}</div><div class="scroll-x" style="margin-top:8px"><table class="cmp"><thead><tr><th>Atom</th><th>Left</th><th>Right</th></tr></thead><tbody>${r.els.map(e => { const cnt = (from, to) => r.all.slice(from, to).reduce((a, _, j) => a + r.co[j + from] * (r.P[j + from][e] || 0), 0); return `<tr><th>${e}</th><td>${cnt(0, r.nL)}</td><td>${cnt(r.nL)}</td></tr>`; }).join('')}</tbody></table></div>`; } catch (e) { bo.innerHTML = `<div class="box trap">${esc(e.message)}</div>`; } };
  eq.oninput = run; host.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { eq.value = b.dataset.e; run(); }); run();
  const mrun = () => { const o = host.querySelector('#mo'); try { const { m, p } = molar(host.querySelector('#mf').value.trim()); const k = host.querySelector('#mk').value, v = +host.querySelector('#mv').value; const mol = { g: v / m, mol: v, L: v / 22.4, n: v / 6.022e23 }[k];
    o.innerHTML = ro([['Molar mass', fx(m, 1) + ' g/mol'], ['Moles', fx(mol, 4)], ['Mass', fx(mol * m, 3) + ' g'], ['Volume at STP (if gas)', fx(mol * 22.4, 3) + ' L'], ['Particles', (mol * 6.022e23).toExponential(3)]]) + `<p class="tiny" style="margin-top:8px">${Object.entries(p).map(([e, n]) => `${e}: ${n} × ${AM[e]}`).join(' + ')} = ${fx(m, 1)}. Uses ICSE values: Cl = 35.5, 1 mole of gas = 22.4 L at STP, Nₐ = 6.022 × 10²³. % composition: ${Object.entries(p).map(([e, n]) => `${e} ${fx(AM[e] * n / m * 100, 1)}%`).join(', ')}</p>`; } catch (e) { o.innerHTML = `<div class="box trap">${esc(e.message)}</div>`; } };
  ['mf', 'mk', 'mv'].forEach(id => host.querySelector('#' + id).oninput = mrun); mrun();
}
