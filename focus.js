// Pomodoro focus timer with the one study sound: Tanpura Lofi. The timer survives tab switches.
import { S, save } from '../core/store.js';
import { esc, i3, ic, $, $$, fmtTime, toast } from '../core/util.js';
import { soundscape, stopScape, scapeKind, sfx } from '../core/audio.js';
const T = (globalThis.__pomo = globalThis.__pomo || { mode: 'focus', len: 25, brk: 5, left: 25 * 60, run: false, iv: null, ui: null });
function tick() {
  T.left--;
  if (T.left <= 0) { sfx('bell'); if (T.mode === 'focus') { S.state.pomo.sessions++; S.state.pomo.minutes += T.len; save(); T.mode = 'break'; T.left = T.brk * 60; toast('Break time — stand up, stretch, drink water', 'ok'); } else { T.mode = 'focus'; T.left = T.len * 60; toast('Back to focus'); } }
  T.ui?.();
}
export function render(root) {
  const draw = () => {
    if (!root.isConnected) { T.ui = null; return; }
    const tot = (T.mode === 'focus' ? T.len : T.brk) * 60, p = 1 - T.left / tot, R = 120, C = 2 * Math.PI * R;
    root.innerHTML = `<div class="ptitle">${i3('timer', 64)}<div><span class="kick">Focus</span><h1>Pomodoro</h1><p>${S.state.pomo.sessions} sessions · ${S.state.pomo.minutes} focused minutes so far</p></div></div>
    <div class="card glass pomo"><div class="seg" id="pl">${[[25, 5], [50, 10], [15, 3], [90, 15]].map(([a, b]) => `<button data-l="${a}" data-b="${b}" class="${T.len === a ? 'on' : ''}">${a}/${b}</button>`).join('')}</div>
      <div class="ring"><svg viewBox="0 0 280 280" aria-hidden="true"><defs><linearGradient id="pg" x1="0" x2="1"><stop offset="0" stop-color="var(--b1)"/><stop offset=".5" stop-color="var(--b3)"/><stop offset="1" stop-color="var(--b2)"/></linearGradient></defs><circle cx="140" cy="140" r="${R}" stroke="rgba(255,255,255,.08)" stroke-width="18" fill="none"/><circle cx="140" cy="140" r="${R}" stroke="url(#pg)" stroke-width="18" fill="none" id="parc" data-m="${T.mode}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" style="transition:stroke-dashoffset 1s linear"/></svg>
        <div class="c">${i3(T.mode === 'focus' ? 'brain' : 'diya', 64)}<b id="ptime">${fmtTime(T.left)}</b><span class="kick">${T.mode === 'focus' ? 'Focus' : 'Break'}</span></div></div>
      <div class="row" style="justify-content:center"><button class="btn pri" id="ps" style="min-width:140px">${ic(T.run ? 'pause' : 'play', 16)} ${T.run ? 'Pause' : 'Start'}</button><button class="btn" id="pr">${ic('refresh', 16)} Reset</button><button class="btn" id="sk">Skip ${ic('next', 14)}</button></div></div>
    <section class="section"><div class="hd"><div><h2>Study sound</h2><p>One peaceful sound, made live on your device — works offline.</p></div></div>
      <button class="lofi glass ${scapeKind() !== 'off' ? 'on' : ''}" id="lofi" aria-pressed="${scapeKind() !== 'off'}"><span class="lart">${i3('music', 72)}</span><span class="grow"><b>Tanpura Lofi</b><small>${scapeKind() !== 'off' ? 'Playing · tap to stop' : 'Tanpura drone + soft lofi beat · tap to play'}</small><span class="eq" aria-hidden="true">${'<i></i>'.repeat(14)}</span></span><span class="lplay">${ic(scapeKind() !== 'off' ? 'pause' : 'play', 22)}</span></button>
      <label class="fld" style="margin-top:12px" for="sv">Sound volume</label><input type="range" id="sv" min="0" max="1" step="0.05" value="${S.state.prefs.scapeVol ?? .5}"></section>`;
    $('#ps', root).onclick = () => { T.run = !T.run; clearInterval(T.iv); if (T.run) T.iv = setInterval(tick, 1000); sfx('tap'); draw(); };
    $('#pr', root).onclick = () => { T.run = false; clearInterval(T.iv); T.mode = 'focus'; T.left = T.len * 60; draw(); };
    $('#sk', root).onclick = () => { T.left = 1; tick(); };
    $$('#pl button', root).forEach(b => b.onclick = () => { T.len = +b.dataset.l; T.brk = +b.dataset.b; T.left = T.len * 60; T.mode = 'focus'; draw(); });
    $('#lofi', root).onclick = () => { const on = scapeKind() !== 'off'; S.state.prefs.scape = on ? 'off' : 'tanpuraLofi'; save(); on ? stopScape() : soundscape('tanpuraLofi', S.state.prefs.scapeVol ?? .5); setTimeout(draw, 40); };
    $('#sv', root).onchange = e => { S.state.prefs.scapeVol = +e.target.value; save(); const k = scapeKind(); if (k !== 'off') soundscape(k, +e.target.value); };
  };
  const light = () => { if (!root.isConnected) { T.ui = null; return; } const arc = $('#parc', root); if (!arc || arc.dataset.m !== T.mode) return draw(); const tot = (T.mode === 'focus' ? T.len : T.brk) * 60, C = 2 * Math.PI * 120; arc.setAttribute('stroke-dashoffset', C * (T.left / tot)); $('#ptime', root).textContent = fmtTime(T.left); };
  T.ui = light; draw();
  return () => { T.ui = null; };
}
