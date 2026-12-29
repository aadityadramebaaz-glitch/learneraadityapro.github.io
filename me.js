import { DB, mastery } from '../core/data.js';
import { S, save, SCHEMA, exportState, importState, persistStorage, storageEstimate, storageMode } from '../core/store.js';
import { GFX, setPref, applyPrefs } from '../core/theme.js';
import { esc, i3, ic, $, $$, toast, download, today } from '../core/util.js';
import { voices, ttsSupported } from '../core/speech.js';
import { searchWorker } from '../main.js';


export function render(root) {
  const P = S.state.prefs, st = S.state.streak;
  const strong = DB.chapters.filter(c => mastery(c.key).k === 'strong');
  const answered = Object.values(S.state.quiz).reduce((a, q) => a + q.n, 0), right = Object.values(S.state.quiz).reduce((a, q) => a + q.c, 0);
  const seg = (k, list) => `<div class="seg" data-pref="${k}" role="radiogroup">${list.map(([v, t]) => `<button role="radio" aria-checked="${P[k] === v}" class="${P[k] === v ? 'on' : ''}" data-v="${v}">${esc(t)}</button>`).join('')}</div>`;
  root.innerHTML = `<div class="section" style="margin-top:24px"><div class="row nw">${i3('settings', 72)}<div class="grow"><h1>${esc(S.state.profile.name || 'Your studio')}</h1><p class="muted" style="margin:0">Settings · everything lives only on this device. No account, no cloud.</p></div></div>
</div>
  <section class="section"><div class="hd"><div><h2>Preferences</h2><p>Themes and colours have their own page — <a href="#/themes">open Themes &amp; colours</a>.</p></div></div><div class="card glass stack" style="gap:16px">
    <div><label class="fld" for="nm">Your name</label><input id="nm" value="${esc(S.state.profile.name)}" placeholder="Shown on your home screen" maxlength="40"></div>
    <div><label class="fld">Graphics quality</label>${seg('gfx', GFX)}<p class="tiny" style="margin-top:6px" id="gfxd">${esc(GFX.find(g => g[0] === P.gfx)?.[2] || '')}</p></div>
    <div><label class="fld" for="fs">Text size · <span id="fsv">${Math.round(P.font * 100)}%</span></label><input type="range" id="fs" min="0.85" max="1.4" step="0.05" value="${P.font}" style="width:100%"></div>
    <div><label class="fld">Motion</label>${seg('vibe', [['play', 'Full animation'], ['calm', 'Gentle animation']])}</div>
    <label class="row nw"><input type="checkbox" id="spl" ${P.splash !== false ? 'checked' : ''} style="width:20px;height:20px"> <span>Opening animation (logo, then the 3D book)</span></label>
    <label class="row nw"><input type="checkbox" id="hc" ${P.contrast ? 'checked' : ''} style="width:20px;height:20px"> <span>High-contrast reading (accessibility)</span></label>
    <label class="row nw"><input type="checkbox" id="snd" ${P.sound ? 'checked' : ''} style="width:20px;height:20px"> <span>Interface sounds (pop, chime, page flip)</span></label>
    <label class="row nw"><input type="checkbox" id="hap" ${P.haptics ? 'checked' : ''} style="width:20px;height:20px"> <span>Micro-haptics (vibration on supported phones)</span></label>
    <label class="row nw"><input type="checkbox" id="ask" ${P.askStream ? 'checked' : ''} style="width:20px;height:20px"> <span>Data saver: ask before streaming any video</span></label>
    ${ttsSupported ? `<div><label class="fld" for="vc">Read-aloud voice (offline voices only)</label><select id="vc"><option value="">Automatic</option></select><p class="tiny" id="vcn"></p></div>` : '<p class="tiny">This browser has no speech engine — read-aloud uses word-by-word highlighting instead.</p>'}
  </div></section>
  <section class="section"><div class="hd"><div><h2>Online extras</h2><p>Optional. Everything else works without internet.</p></div></div><div class="card glass stack">
    <div class="lrow">${i3('ai', 36)}<div class="grow"><b>Buddy AI</b><small>Works with free open-source AI online and the offline notes brain. Optional personal keys are set inside Buddy → AI setup.</small></div></div>
    <div><b>Saved lecture videos</b><div class="tiny" id="vids">Checking…</div></div>
  </div></section>
  <section class="section"><div class="hd"><div><h2>Your data</h2><p>Back up to a file and restore on any device — the only "sync" that never touches a server.</p></div></div><div class="card glass stack">
    <div class="row"><button class="btn pri" id="exp">${ic('download', 16)} Export backup</button><label class="btn" for="imp" tabindex="0">${ic('upload', 16)} Import backup</label><input type="file" id="imp" accept="application/json,.json" hidden></div>
    <p class="tiny" id="sto">Storage: ${storageMode()} · schema v${SCHEMA}</p>
    <div class="row"><button class="btn" id="per">${ic('check', 16)} Protect storage from cleanup</button><button class="btn" id="all">${ic('download', 16)} Download all subjects for offline</button><button class="btn" id="rep">${ic('refresh', 16)} Repair cache</button></div>
    <div class="row"><button class="btn ghost" id="rst" style="color:var(--bad)">${ic('trash', 16)} Reset all progress</button></div>
  </div></section>
`;

  $('#nm', root).onchange = e => { S.state.profile.name = e.target.value.trim(); save(); toast('Saved', 'ok'); };
  $$('[data-pref]', root).forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { setPref(g.dataset.pref, b.dataset.v); g.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); if (g.dataset.pref === 'gfx') $('#gfxd', root).textContent = GFX.find(x => x[0] === b.dataset.v)[2]; }));
  $('#fs', root).oninput = e => { setPref('font', +e.target.value); $('#fsv', root).textContent = Math.round(e.target.value * 100) + '%'; };
  $('#snd', root).onchange = e => setPref('sound', e.target.checked);
  $('#spl', root).onchange = e => setPref('splash', e.target.checked);
  $('#hc', root).onchange = e => setPref('contrast', e.target.checked);
  $('#hap', root).onchange = e => setPref('haptics', e.target.checked);
  $('#ask', root).onchange = e => setPref('askStream', e.target.checked);
  import('../core/player.js').then(async Pl => { const L = await Pl.listLocal(); const box = $('#vids', root); if (!box) return; if (!L.length) { box.textContent = 'None. When you open a downloaded video file in a lecture, you can keep it here for offline replay.'; return; }
    box.innerHTML = L.map(v => `<div class="row nw" style="margin-top:6px"><span class="grow">${esc(v.vid)} · ${(v.size / 1048576).toFixed(1)} MB</span><button class="btn sm ghost" data-dv="${esc(v.vid)}">${ic('trash', 14)} Remove</button></div>`).join('');
    $$('[data-dv]', box).forEach(b => b.onclick = async () => { await Pl.dropLocal(b.dataset.dv); b.parentElement.remove(); toast('Video removed'); }); });
  if (ttsSupported) { const fill = () => { const vs = [...voices('en'), ...voices('hi')]; const sel = $('#vc', root); if (!sel) return; sel.innerHTML = '<option value="">Automatic</option>' + vs.map(v => `<option ${v.name === P.voice ? 'selected' : ''} value="${esc(v.name)}">${esc(v.name)} (${esc(v.lang)})</option>`).join(''); $('#vcn', root).textContent = vs.length ? `${vs.length} on-device voices found.` : 'No on-device voices found — read-aloud will highlight words instead.'; }; fill(); speechSynthesis.onvoiceschanged = fill; $('#vc', root).onchange = e => setPref('voice', e.target.value); }
  $('#exp', root).onclick = () => { download(`learners-backup-${today()}.json`, exportState(), 'application/json'); toast('Backup saved', 'ok'); };
  $('#imp', root).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { importState(await f.text()); applyPrefs(); toast('Backup restored', 'ok'); render(root); } catch (err) { toast(err.message, 'bad'); } };
  $('#per', root).onclick = async () => toast(await persistStorage() ? 'Storage is protected — the browser won’t clear it automatically' : 'The browser declined for now. Installing the app usually allows it.', 'ok');
  storageEstimate().then(est => { if (est && est.usage != null) $('#sto', root).textContent += ` · using ${(est.usage / 1048576).toFixed(1)} MB of ${(est.quota / 1073741824).toFixed(1)} GB`; });
  const swMsg = (msg, reply, okText) => { const c = navigator.serviceWorker?.controller; if (!c) { toast('Offline engine not active yet — reload once', 'bad'); return; } toast('Working…'); const h = e => { if (e.data === reply) { toast(okText, 'ok'); navigator.serviceWorker.removeEventListener('message', h); } }; navigator.serviceWorker.addEventListener('message', h); c.postMessage(msg); };
  $('#all', root).onclick = () => swMsg('cache-all', 'cached-all', 'All 10 subjects saved for offline use');
  $('#rep', root).onclick = () => { searchWorker().postMessage({ type: 'reset' }); searchWorker().postMessage({ type: 'build' }); swMsg('repair', 'repaired', 'Cache repaired and search index rebuilt'); };
  $('#rst', root).onclick = () => { if (!confirm('Erase all progress, flashcards, mistakes and settings on this device? Export a backup first if unsure.')) return; const keep = S.state.prefs; importState(JSON.stringify({ state: { prefs: keep, quiz: {} } })); toast('Progress reset'); render(root); };
}
