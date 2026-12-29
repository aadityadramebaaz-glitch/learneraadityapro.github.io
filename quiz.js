import { DB, chap } from '../core/data.js';
import { esc, i3, ic, shuffle, $, $$ } from '../core/util.js';
import { pool, runQuiz } from './quizrun.js';
export async function render(root, [sid, cid], params) {
  const s = DB.byId[sid]; if (!s) return;
  document.documentElement.style.setProperty('--sc', s.color);
  const c = cid ? chap(sid + '/' + cid) : null;
  root.innerHTML = `<a class="crumb" style="margin-top:18px" href="${c ? '#/c/' + c.key : '#/s/' + sid}">${ic('back', 16)} ${esc(c ? c.t : s.name)}</a>
  <div class="row" style="margin:10px 0 14px">${i3('practice', 48)}<div class="grow"><h1>${c ? 'Chapter quiz' : 'Mixed ' + esc(s.name) + ' quiz'}</h1><p class="muted" style="margin:0">10 questions · instant explanations · misses go to your Mistake Notebook</p></div></div>
  <div class="seg" id="df" style="margin-bottom:12px"><button class="on" data-d="0">Any level</button><button data-d="1">Easy</button><button data-d="2">Medium</button><button data-d="3">Hard</button></div><div id="qh"></div>`;
  const all = await pool(sid, cid || '');
  const go = d => runQuiz($('#qh', root), shuffle(all.filter(q => !+d || q.d === +d)).slice(0, 10), { sc: s.color, onDone: () => go(d) });
  $$('#df button', root).forEach(b => b.onclick = () => { $$('#df button', root).forEach(z => z.classList.toggle('on', z === b)); go(b.dataset.d); });
  go(0);
}
