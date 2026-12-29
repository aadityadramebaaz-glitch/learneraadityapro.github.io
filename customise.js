// Themes & colours: 5 themed worlds (each with its own animated environment and full 3D icon set)
// plus an accent colour palette. Colours only — no layout or icon-pack switches.
import { S, save } from '../core/store.js';
import { esc, i3, $, $$, toast } from '../core/util.js';
import { THEMES, PALETTE, applyPrefs } from '../core/theme.js';
import { tick } from '../core/fx.js';
import { renderDock, renderRail } from '../main.js';
const PREV = ['subjects', 'buddy', 'games', 'explore'];
export function render(root) {
  const p = S.state.prefs;
  const draw = () => {
    root.innerHTML = `<div class="ptitle">${i3('palette', 72)}<div><span class="kick">Make it yours</span><h1>Themes & colours</h1><p>Each theme changes the colours, the moving background and every 3D icon in the app.</p></div></div>
    <div class="thgrid">${THEMES.map(t => `<button class="thcard ${p.surface === t.id ? 'on' : ''}" data-t="${t.id}" data-pv="${t.id}" aria-pressed="${p.surface === t.id}">
      <span class="thsky"></span><span class="thicons">${PREV.map(k => `<img src="assets/icons/${t.id}/${k}.webp" alt="" width="54" height="54" loading="lazy">`).join('')}</span>
      <span class="thtx"><b>${esc(t.name)}</b><small>${esc(t.d)}</small></span><span class="thsw">${t.sw.map(c => `<i style="background:${c}"></i>`).join('')}</span>${p.surface === t.id ? '<span class="thon">Active</span>' : ''}</button>`).join('')}</div>
    <h2 class="sh2">Colour palette</h2><p class="tiny" style="margin-top:-4px">Changes the accent colour of buttons, highlights and active tabs.</p>
    <div class="palette">${PALETTE.map(([c, n]) => `<button class="sw ${(p.accent || '') === c ? 'on' : ''}" data-c="${c}" aria-label="${esc(n)}" title="${esc(n)}" style="--c:${c || 'var(--acc0)'}"><i></i><small>${esc(n)}</small></button>`).join('')}</div>`;
    $$('[data-t]', root).forEach(b => b.onclick = () => { p.surface = b.dataset.t; save(); applyPrefs(); renderDock(); renderRail(); tick('chime'); toast(THEMES.find(t => t.id === p.surface).name + ' theme on'); draw(); });
    $$('[data-c]', root).forEach(b => b.onclick = () => { p.accent = b.dataset.c; save(); applyPrefs(); tick('pop'); draw(); });
  };
  draw();
}
