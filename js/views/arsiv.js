// Hazırladıklarım: uygulamanın ürettiği her şey tek yerde
import { $, esc, store, modal, md, download, docHTML, copyText, slug, fmtDate } from '../core.js';
import { runGame, gameFile } from '../game.js';
import { SABLONLAR } from '../sablonlar.js';
import { EVRAK } from '../data.js';

let el, tab = 'plan';
const TABS = [
  ['plan', 'Günlük planlar', 'plans'],
  ['yillik', 'Yıllık planlar', 'yillik'],
  ['yazili', 'Yazılılar', 'exams'],
  ['soru', 'Soru bankası', 'questions'],
  ['oyun', 'Tahta oyunları', 'games'],
  ['belge', 'Belgeler ve tutanaklar', 'belgeler'],
];
const day = s => (s || '').slice(0, 10);
const when = x => day(x.date || x.created || x.updated);

export function render(root, hash) {
  el = root;
  const h = (hash || '').split('-')[1];
  if (TABS.some(t => t[0] === h)) tab = h;
  root.innerHTML = `<h2>Hazırladıklarım</h2>
  <p class="muted">BİLGE TÜRK'ün sizin için hazırladığı ve kaydettiği her şey burada. Yeni bir şey hazırlandığında kendiliğinden eklenir; açabilir, indirebilir ya da kopyalayabilirsiniz.</p>
  <div class="tabs" id="rTabs" role="tablist"></div>
  <input id="rQ" type="search" placeholder="Ara: sınıf, ders, konu…" style="margin:10px 0;width:100%">
  <ul class="list" id="rList"></ul>`;
  $('#rTabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; history.replaceState(null, '', '#arsiv-' + tab); refresh(); } });
  $('#rQ').addEventListener('input', refresh);
  root.addEventListener('click', onClick);
  refresh();
}

function items(t) {
  if (t === 'plan') return store.list('plans').map(p => ({ id: p.id, t: `${p.sinif} · ${p.ders || ''}`, s: `${fmtDate(p.date)} ${p.bas || ''} · ${p.konu || ''}${p.materyal ? ' · materyal var' : ''}${p.sorular ? ' · sorular var' : ''}`, d: p.date }));
  if (t === 'yillik') return store.list('yillik').map(y => ({ id: y.id, t: `${y.sinif}. sınıf · ${y.ders}`, s: `${(y.weeks || []).length} hafta · ${y.kaynak || ''}`, d: when(y), href: '#dersler-yillik' }));
  if (t === 'yazili') return store.list('exams').map(x => ({ id: x.id, t: x.title || 'Yazılı', s: fmtDate(when(x)), d: when(x) }));
  if (t === 'soru') return store.list('questions').filter(q => q.kind === 'bank').map(q => ({ id: q.id, t: `${q.sinif || ''} · ${q.konu || q.ders || 'Sorular'}`, s: fmtDate(when(q)), d: when(q) }));
  if (t === 'oyun') return store.list('games').map(g => ({ id: g.id, t: g.title || 'Oyun', s: `${g.sinif || ''} ${g.ders || ''} · ${(g.items || []).length} öğe`, d: when(g) }));
  if (t === 'belge') return [
    ...store.list('belgeler').map(b => ({ id: b.id, t: b.t || SABLONLAR.find(s => s.k === b.sab)?.t || 'Belge', s: `Şablondan · ${fmtDate(when(b))}`, d: when(b), href: '#sablonlar-' + b.sab })),
    ...store.list('evrak').filter(e => e.taslak).map(e => ({ id: e.id, t: EVRAK.find(x => x.k === e.id)?.t || e.id, s: `Yapay zekâ taslağı · ${fmtDate(when(e))}`, d: when(e), href: '#evrak-' + e.id.replace(/_/g, '-') })),
  ];
  return [];
}

export function refresh() {
  if (!$('#rList')) return;
  $('#rTabs').innerHTML = TABS.map(([k, n]) => `<button type="button" role="tab" data-t="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${n} <small>${items(k).length}</small></button>`).join('');
  const q = ($('#rQ').value || '').toLocaleLowerCase('tr');
  const list = items(tab).filter(x => !q || (x.t + ' ' + x.s).toLocaleLowerCase('tr').includes(q)).sort((a, b) => (b.d || '').localeCompare(a.d || ''));
  const empty = { plan: 'Dersler bölümünde "Bu günün planlarını hazırla"ya basın (ya da "Haftanın tümünü hazırla")ca planlar buraya gelir.', yillik: 'Dersler > Yıllık plan bölümünden plan yükleyin ya da oluşturun.', yazili: 'Sorular ve oyunlar > Yazılı bölümünden yazılı hazırlayın.', soru: 'Ders sonu soruları ve üretilen sorular buraya kaydedilir.', oyun: 'Sorular ve oyunlar > Oyun bölümünden tahta oyunu üretin.', belge: 'Şablonlar bölümünde bir belgeyi doldurup kaydedin.' }[tab];
  $('#rList').innerHTML = list.map(x => `<li class="item"><span class="t"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>
    ${x.href ? `<a class="btn ghost sm" href="${x.href}">Aç</a>` : `<button class="btn ghost sm" data-ro="${esc(x.id)}">Aç</button>${tab === 'oyun' ? `<button class="btn red sm" data-rp="${esc(x.id)}">▶ Oyna</button>` : ''}<button class="btn ghost sm" data-rd="${esc(x.id)}">İndir</button>`}</li>`).join('')
    || `<li class="muted">${q ? 'Aramaya uyan kayıt yok.' : 'Henüz kayıt yok. ' + empty}</li>`;
}

function doc(id) {
  if (tab === 'plan') { const p = store.get('plans', id); return p && { title: `${p.sinif} ${p.ders || ''} ${p.date} günlük plan`, text: [p.body, p.materyal && '## Materyaller\n' + p.materyal, p.sorular && '## Sorular\n' + p.sorular].filter(Boolean).join('\n\n') }; }
  if (tab === 'yazili') { const x = store.get('exams', id); return x && { title: x.title || 'Yazılı', text: x.body || '' }; }
  if (tab === 'soru') { const q = store.get('questions', id); return q && { title: `${q.sinif || ''} ${q.konu || 'sorular'}`, text: q.text || '' }; }
  return null;
}

function onClick(e) {
  const b = e.target.closest('[data-ro],[data-rd],[data-rp]'); if (!b) return;
  if (b.dataset.rp) { const g = store.get('games', b.dataset.rp); const root = $('#game'); return g && runGame(root, { ...g, items: JSON.parse(JSON.stringify(g.items)), onClose: () => { root.innerHTML = ''; } }); }
  if (tab === 'oyun') {
    const g = store.get('games', b.dataset.ro || b.dataset.rd); if (!g) return;
    if (b.dataset.rd) return download(`oyun-${slug(g.title)}.html`, gameFile(g));
    return modal(g.title, `<ol>${(g.items || []).map(i => `<li>${esc(i.q ? i.q : i.w ? i.w + ' — ' + (i.h || '') : (i.a || '') + ' — ' + (i.b || ''))}</li>`).join('')}</ol><p class="muted">İndirdiğiniz oyun dosyası Pardus tahtada internet olmadan da açılır.</p>`, { wide: true });
  }
  const d = doc(b.dataset.ro || b.dataset.rd); if (!d) return;
  if (b.dataset.rd) return download(`${slug(d.title)}.html`, docHTML(d.title, md(d.text)));
  const m = modal(d.title, `<div class="out">${md(d.text)}</div><div class="row end"><button class="btn ghost" id="rC">Kopyala</button><button class="btn red" id="rD">İndir</button></div>`, { wide: true });
  m.el.querySelector('#rC').onclick = () => copyText(d.text);
  m.el.querySelector('#rD').onclick = () => download(`${slug(d.title)}.html`, docHTML(d.title, md(d.text)));
}
