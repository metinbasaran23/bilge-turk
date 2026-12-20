// BİLGE TÜRK — giriş noktası ve yönlendirme
import { cap, initCaps, store, settings, $, $$, GUN, AY, pad, modal } from './core.js';
import * as ana from './views/ana.js';
import * as ajanda from './views/ajanda.js';
import * as dersler from './views/dersler.js';
import * as sorular from './views/sorular.js';
import * as evrak from './views/evrak.js';
import * as mevzuat from './views/mevzuat.js';
import * as baglantilar from './views/baglantilar.js';
import * as oneriler from './views/oneriler.js';
import * as ayarlar from './views/ayarlar.js';
import * as sablonlar from './views/sablonlar.js';
import * as arsiv from './views/arsiv.js';
import * as rehber from './views/rehber.js';
import * as asistan from './views/asistan.js';
import * as alarm from './alarm.js';

const VIEWS = { ana, ajanda, dersler, sorular, evrak, mevzuat, baglantilar, oneriler, ayarlar, sablonlar, arsiv, rehber, asistan };
const COLS = ['settings', 'agenda', 'plans', 'yillik', 'questions', 'exams', 'games', 'evrak', 'mevzuat', 'feedback', 'belgeler', 'sohbet', 'sablon'];
let current = null, curName = '';

function route() {
  const name = (location.hash || '#ana').slice(1).split('-')[0];
  const v = VIEWS[name] || ana;
  const el = $('#view');
  current?.leave?.();
  curName = VIEWS[name] ? name : 'ana';
  current = v;
  el.innerHTML = '';
  v.render(el, (location.hash || '').slice(1));
  $$('.side a, .tabbar a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + curName));
  window.scrollTo(0, 0);
}

store.on(col => {
  if (col === 'settings') settings.v = store.get('settings', 'main') || {};
  current?.refresh?.(col);
  if (col === 'agenda') alarm.planla();
});

// üst saat
function tick() {
  const d = new Date();
  $('#topClock').innerHTML = `${pad(d.getHours())}:${pad(d.getMinutes())}<br><span style="font-weight:600;opacity:.9">${d.getDate()} ${AY[d.getMonth()]} ${GUN[(d.getDay() + 6) % 7]}</span>`;
}
setInterval(tick, 1000 * 15); tick();

// "Diğer" menüsü (telefon)
$('#moreBtn').addEventListener('click', () => {
  const m = modal('Bölümler', `<div class="links">${$$('.side a').map(a => `<a href="${a.getAttribute('href')}">${a.textContent}</a>`).join('')}</div>`);
  m.el.addEventListener('click', e => { if (e.target.closest('a')) m.close(); });
});

// küçük ekranda tabloların hücre etiketleri
new MutationObserver(() => {
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; }
}).observe(document.body, { childList: true, subtree: true });

addEventListener('hashchange', route);
route();
initCaps(k => {
  if (k === 'db' && cap.db) COLS.forEach(c => store.watch(c));
  current?.refresh?.('cap:' + k);
});
alarm.baslat();
