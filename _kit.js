// Shared helpers for labs: HiDPI canvas with resize, pointer drag, CSS colour lookup
export function board(host, ratio = 0.55, min = 260, max = 520) {
  const cv = document.createElement('canvas'); cv.className = 'board'; host.append(cv);
  const ctx = cv.getContext('2d'); let W = 0, H = 0, draw = () => { };
  const fit = () => { const w = cv.clientWidth || host.clientWidth; const hh = Math.max(min, Math.min(max, w * ratio)); const d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = hh * d; cv.style.height = hh + 'px'; ctx.setTransform(d, 0, 0, d, 0, 0); W = w; H = hh; draw(); };
  const ro = new ResizeObserver(fit); ro.observe(cv);
  return { cv, ctx, get W() { return W; }, get H() { return H; }, set draw(f) { draw = f; fit(); }, redraw: () => draw(), dispose: () => ro.disconnect() };
}
export function drag(cv, { down, move, up }) {
  let on = false; const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => { on = down ? down(pt(e)) !== false : true; if (on) cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (on && move) move(pt(e)); });
  const end = e => { if (on) { on = false; up && up(pt(e)); } }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}
export const css = (k, el = document.documentElement) => getComputedStyle(el).getPropertyValue(k).trim() || '#888';
export const fx = (n, d = 2) => (Math.abs(n) === Infinity || isNaN(n)) ? '∞' : (+n.toFixed(d)).toString();
export function arrow(ctx, x1, y1, x2, y2, s = 8) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - s * Math.cos(a - .4), y2 - s * Math.sin(a - .4)); ctx.lineTo(x2 - s * Math.cos(a + .4), y2 - s * Math.sin(a + .4)); ctx.closePath(); ctx.fill(); }
export const slider = (id, label, min, max, step, val, unit = '') => `<div><label class="fld" for="${id}">${label} · <span id="${id}v">${val}${unit}</span></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
export function bindSliders(host, ids, cb, units = {}) { ids.forEach(id => { const el = host.querySelector('#' + id); el.oninput = () => { host.querySelector('#' + id + 'v').textContent = el.value + (units[id] || ''); cb(); }; }); }
export const val = (host, id) => +host.querySelector('#' + id).value;
export const ro = items => `<div class="readout">${items.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
