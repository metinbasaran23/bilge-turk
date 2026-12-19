// Ana sayfa: tarih, saat, sıradaki ders, haftanın öğrenme çıktıları, bugün, bekleyenler
import { $, esc, ymd, pad, GUN, AY, fmtDate, store, S, cap, md, addDays, modal, toast } from '../core.js';
import { haftaNo, donem, siradakiOlay, gunFarki, donemIlerleme, simdikiDers, haftaSatiri, bekleyenEvrak, tatilMi, gununDersleri, yillikFor, secilenDersler, dersListem } from '../okul.js';
import { YIL, TAKVIM } from '../data.js';
import { icerikOner } from '../icerik.js';

let timer = null, calUnsub = null, calEvents = null, el = null;

export function render(root) {
  el = root;
  root.innerHTML = `
  <div id="hAcil"></div>
  <section class="hero">
    <div class="clock">
      <div class="time" id="hTime"></div>
      <div class="date" id="hDate"></div>
      <div class="meta" id="hMeta"></div>
      <div class="bar" aria-hidden="true"><i id="hBar"></i></div>
      <div class="meta" id="hNext"></div>
    </div>
    <div class="card now" id="hNow"></div>
  </section>
  <div id="hSetup"></div>
  <div class="sec"><h3>Derslerimin bu haftaki öğrenme çıktıları</h3><button class="btn ghost sm" id="hSec" type="button">+ Ders ekle</button></div>
  <div class="grid" id="hKaz"></div>
  <div class="grid2" style="margin-top:14px">
    <div class="card"><h3>Bugün</h3><ul class="list" id="hToday"></ul>
      <div class="row" style="margin-top:10px"><a class="btn ghost sm" href="#ajanda">Ajandaya git</a></div></div>
    <div class="card"><h3>Öğretmen dosyası</h3><div id="hWant"></div></div>
  </div>
  <div class="sec"><h3>Hızlı işlemler</h3></div>
  <div class="quick">
    <a href="#dersler"><span>✎</span>Günlük planı hazırla</a>
    <a href="#sorular-yazili"><span>📝</span>Yazılı hazırla</a>
    <a href="#sorular-soru"><span>❓</span>Soru üret</a>
    <a href="#sorular-oyun"><span>🎮</span>Tahta oyunu üret</a>
    <a href="#sorular-tekrar"><span>🎙</span>Sorulamayan soruyu kaydet</a>
    <a href="#ajanda-yeni"><span>＋</span>Ajandaya not, foto, ses</a>
    <a href="#evrak"><span>📂</span>Evrakları hazırla</a>
    <a href="#asistan"><span>✦</span>Yapay zekâya sor</a>
    <a href="#mevzuat"><span>§</span>Mevzuat güncellemeleri</a>
  </div>
  <div class="grid2" style="margin-top:14px">
    <div class="card"><h3>Yaklaşan takvim</h3><ul class="list" id="hCal"></ul></div>
    <div class="card"><h3>Mevzuat</h3><div id="hMev"></div></div>
  </div>`;
  $('#hSec').onclick = secimAc;
  $('#hKaz').addEventListener('click', e => {
    const b = e.target.closest('[data-hvid]'); if (!b) return;
    const y = store.get('yillik', b.dataset.hvid), r = y && haftaSatiri(y, new Date()); if (!r) return;
    const m = modal(`${y.sinif}. sınıf ${y.ders}: ${r.konu || 'bu hafta'}`, '<div class="out"></div><p class="muted">Öneriler, o günün planına "Video ve içerik öner" ile de eklenebilir.</p>', { wide: true });
    icerikOner({ sinif: y.sinif + '. sınıf', ders: y.ders, konu: r.konu, cikti: r.cikti }, null, m.el.querySelector('.out'));
  });
  tickClock();
  timer = setInterval(tickClock, 1000);
  refresh();
  watchCalendar();
}

export function leave() { clearInterval(timer); calUnsub?.(); calUnsub = null; }

function tickClock() {
  const d = new Date();
  const t = $('#hTime'); if (!t) return;
  t.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  if (d.getSeconds() === 0 || !$('#hDate').textContent) { drawTop(d); drawNow(d); }
}

function drawTop(d) {
  $('#hDate').textContent = `${d.getDate()} ${AY[d.getMonth()]} ${d.getFullYear()}, ${GUN[(d.getDay() + 6) % 7]}`;
  const dn = donem(d), hn = haftaNo(d), tt = tatilMi(d);
  $('#hMeta').textContent = `${YIL} eğitim-öğretim yılı · ${dn ? dn + '. dönem' : 'dönem dışı'}${hn ? ' · ' + hn + '. hafta' : ''}${tt ? ' · ' + tt.t : ''}`;
  $('#hBar').style.width = Math.round(donemIlerleme(d) * 100) + '%';
  const nx = siradakiOlay(d);
  $('#hNext').textContent = nx ? `${nx.t}: ${gunFarki(d, new Date(nx.d))} gün kaldı (${fmtDate(nx.d)})` : '';
}

function drawNow(d = new Date()) {
  const box = $('#hNow'); if (!box) return;
  const { now, next, list } = simdikiDers(d);
  const kaz = p => { const y = p && yillikFor(p.sinif, p.ders); const r = y && haftaSatiri(y, d); return r ? `<div class="kaz"><b>${esc(r.cikti || r.kazanim || r.konu)}</b><small>${esc(r.unite || '')}${r.konu ? ' · ' + esc(r.konu) : ''}</small></div>` : ''; };
  if (!S().program?.length) {
    box.innerHTML = `<h3>Ders programı</h3><p class="muted">Ders programınızı girince burada şu anki ve sıradaki dersiniz, o dersin bu haftaki öğrenme çıktısı görünür.</p><a class="btn red" href="#ayarlar">Ders programını gir</a>`;
    return;
  }
  const line = p => `<b>${esc(p.bas)}–${esc(p.bit || '')}</b> ${esc(p.sinif)} ${esc(p.ders || '')}`;
  box.innerHTML = now
    ? `<span class="tag pri">Şu an derstesiniz</span><div class="big">${esc(now.sinif)} · ${esc(now.ders || '')}</div><div class="muted">${esc(now.bas)}–${esc(now.bit || '')}</div>${kaz(now)}${next ? `<div class="muted">Sıradaki: ${line(next)}</div>` : ''}`
    : next
      ? `<span class="tag blue">Sıradaki ders</span><div class="big">${esc(next.sinif)} · ${esc(next.ders || '')}</div><div class="muted">${esc(next.bas)} başlıyor</div>${kaz(next)}`
      : `<span class="tag">Bugün</span><div class="big">${list.length ? 'Bugünkü dersler bitti' : 'Bugün dersiniz yok'}</div>`;
  if (list.length) box.insertAdjacentHTML('beforeend', `<ul class="list">${list.map(p => `<li class="item"><span class="t">${line(p)}</span><a class="btn ghost sm" href="#dersler">Plan</a></li>`).join('')}</ul>`);
}

export function refresh() {
  if (!el || !$('#hKaz')) return;
  const d = new Date(), today = ymd(d);
  drawTop(d); drawNow(d); drawAcil(d);

  // kurulum uyarısı
  const setup = [];
  if (!cap.db) setup.push('Verileriniz kaydedilemiyor: claude.ai\'de oturum açık olmalı.');
  if (!S().brans && window.__btYerel?.aktif()) setup.push('<b>BİLGE TÜRK\'e hoş geldiniz.</b> Verileriniz yalnızca bu cihazda saklanır. Önce <a href="#rehber">Nasıl kullanılır</a> sayfasına göz atın.');
  if (!S().brans) setup.push('<a href="#ayarlar">Ayarlar</a> sayfasında branşınızı ve ders programınızı girin.');
  $('#hSetup').innerHTML = setup.length ? `<div class="note" style="margin:10px 0">${setup.join('<br>')}</div>` : '';

  // derslerin bu haftaki öğrenme çıktıları: dersler ders programından kendiliğinden gelir
  const dl = dersListem(), sec = secilenDersler();
  const kart = (y, baslik) => { const r = haftaSatiri(y, d); return `<div class="card"><h3>${baslik}</h3>${r ? `<div class="kaz"><b>${esc(r.cikti || r.kazanim || '')}</b><small>${esc(r.unite || '')}${r.konu ? ' · ' + esc(r.konu) : ''}</small></div>` : '<p class="muted">Bu hafta için satır yok (tatil ya da plan dışı).</p>'}${r ? `<div class="row" style="margin-top:8px"><button class="btn ghost sm" type="button" data-hvid="${esc(y.id)}">▶ Video ve içerik öner</button></div>` : ''}</div>`; };
  if (dl.length) $('#hKaz').innerHTML = dl.map(x => {
    const bas = `${esc(x.sinif)}. sınıf · ${esc(x.ders)}${x.subeler.length ? ` <small class="muted">(${esc(x.subeler.join(', '))})</small>` : ''}`;
    return x.yillik ? kart(x.yillik, bas) : `<div class="card"><h3>${bas}</h3><p class="muted">Bu dersin yıllık planı henüz yok. Uygulama öğretim programına göre hazırlar.</p><div class="row"><button class="btn red sm" type="button" data-yplan="${esc(x.sinif)}|${esc(x.ders)}">Yıllık planı hazırla</button></div></div>`;
  }).join('');
  else if (sec) $('#hKaz').innerHTML = sec.length ? sec.map(y => kart(y, `${esc(y.sinif)}. sınıf · ${esc(y.ders)}`)).join('') : '<p class="muted">Ders yok. "+ Ders ekle" ile ekleyin.</p>';
  else $('#hKaz').innerHTML = `<div class="card full"><h3>Derslerinizi tanıyalım</h3><p class="muted">Ayarlar'da ders programınızı yazın ya da fotoğrafını okutun; girdiğiniz dersler ve sınıflar kendiliğinden tanınır.</p><div class="row"><a class="btn red" href="#ayarlar">Ders programını gir</a></div></div>`;
  $('#hKaz').querySelectorAll('[data-yplan]').forEach(b => b.addEventListener('click', async () => { const [sinif, ders] = b.dataset.yplan.split('|'); (await import('./dersler.js')).newYillik({ sinif, ders }); }));

  // bugün: ajanda + Google Takvim
  const ag = store.list('agenda').filter(a => a.date === today).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  const due = store.list('questions').filter(q => q.kind === 'kayit' && q.durum !== 'cozuldu' && q.askOn && q.askOn <= today);
  let html = ag.map(a => `<li class="item ${a.done ? 'done' : ''}"><span class="t"><b>${esc(a.title)}</b><small>${esc(a.time || 'Gün içinde')}</small></span></li>`).join('');
  if (due.length) html += `<li class="item"><span class="t"><b>Tekrar sorulacak ${due.length} soru var</b><small>${due.slice(0, 3).map(q => esc(q.sinif + ' · ' + (q.konu || ''))).join(', ')}</small></span><a class="btn ghost sm" href="#sorular-tekrar">Aç</a></li>`;
  if (calEvents?.length) html += calEvents.map(e => `<li class="item"><span class="t"><b>${esc(e.summary || 'Etkinlik')}</b><small>Google Takvim · ${esc(e.time)}</small></span></li>`).join('');
  $('#hToday').innerHTML = html || '<li class="muted">Bugün için kayıt yok.</li>';

  // benden istenenler (evrak)
  const be = bekleyenEvrak(d);
  $('#hWant').innerHTML = be.length
    ? `<ul class="list">${be.slice(0, 6).map(e => `<li class="item"><span class="t"><b>${esc(e.t)}</b><small>${e.ist ? 'Sizden istenir · ' : e.ai ? 'Uygulama hazırlar · ' : ''}${e.gecti ? 'Süresi geçti' : 'Son tarih'}: ${fmtDate(e.s)}${e.kayit?.durum === 'yuklendi' ? ' · yüklendi, kontrol bekliyor' : ''}</small></span><a class="btn ${e.gecti ? 'red' : 'ghost'} sm" href="#evrak-${e.k.replace(/_/g, '-')}">${e.ist || !e.ai ? 'Yükle' : 'Hazırla'}</a></li>`).join('')}</ul>${be.length > 6 ? `<p class="muted">ve ${be.length - 6} evrak daha</p>` : ''}`
    : '<p class="ok-note">Şu an bekleyen evrak yok.</p>';

  // takvim
  $('#hCal').innerHTML = TAKVIM.filter(t => (t.e || t.d) >= today).slice(0, 5).map(t => `<li class="item"><span class="t"><b>${esc(t.t)}</b><small>${fmtDate(t.d)}${t.e ? ' – ' + fmtDate(t.e) : ''} · ${gunFarki(d, new Date(t.d)) > 0 ? gunFarki(d, new Date(t.d)) + ' gün sonra' : 'devam ediyor'}</small></span></li>`).join('');

  // mevzuat
  const mv = store.get('mevzuat', 'news');
  $('#hMev').innerHTML = mv?.checked
    ? `<p class="muted">Son kontrol: ${fmtDate(mv.checked.slice(0, 10), true)}</p><ul class="list">${(mv.items || []).slice(0, 3).map(i => `<li class="item"><span class="t"><b>${esc(i.title)}</b><small>${esc(i.date || '')}</small></span></li>`).join('')}</ul>${daysSince(mv.checked) >= 7 ? '<a class="btn red sm" href="#mevzuat">Haftalık kontrolü yap</a>' : ''}`
    : '<p>Mevzuat değişiklikleri henüz kontrol edilmedi.</p><a class="btn red sm" href="#mevzuat">İlk kontrolü yap</a>';
}
// Ders ekle: programdaki dersler kendiliğinden gelir, burada yalnızca program dışı dersler eklenir
function secimAc() {
  const ciz = () => {
    const dl = dersListem();
    return `<p class="muted">Ders programınızdaki dersler kendiliğinden listelenir. Programda olmayan bir dersi (ör. başka okulda girdiğiniz ders) buradan ekleyin.</p>
      <ul class="list">${dl.map(x => `<li class="item"><span class="t"><b>${esc(x.sinif)}. sınıf · ${esc(x.ders)}</b><small>${x.kaynak === 'program' ? 'Ders programından' + (x.subeler.length ? ': ' + esc(x.subeler.join(', ')) : '') : 'Sizin eklediğiniz'}${x.yillik ? ' · yıllık plan var' : ' · yıllık plan yok'}</small></span>${x.kaynak === 'ek' ? `<button class="icon" type="button" data-eksil="${esc(x.sinif)}|${esc(x.ders)}" aria-label="Kaldır">🗑</button>` : ''}</li>`).join('') || '<li class="muted">Henüz ders yok. Ayarlar\'dan ders programınızı girin.</li>'}</ul>
      <div class="form" style="margin-top:12px"><label class="f">Sınıf düzeyi<select id="ekS">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => `<option ${i === 5 ? 'selected' : ''}>${i}</option>`).join('')}</select></label><label class="f">Ders adı<input id="ekD" placeholder="Ör. Robotik Kodlama"></label></div>
      <div class="row end"><button class="btn red" id="ekOk" type="button">Dersi ekle</button></div>`;
  };
  const m = modal('Derslerim', `<div id="ekBox">${ciz()}</div>`);
  const bagla = () => {
    const box = m.el.querySelector('#ekBox');
    box.querySelector('#ekOk').onclick = async () => {
      const ders = box.querySelector('#ekD').value.trim(), sinif = box.querySelector('#ekS').value;
      if (!ders) return toast('Ders adını yazın', 'err');
      await store.patch('settings', 'main', { ekDersler: [...(S().ekDersler || []), { sinif, ders }] });
      toast('Ders eklendi'); box.innerHTML = ciz(); bagla();
    };
    box.querySelectorAll('[data-eksil]').forEach(b => b.onclick = async () => {
      const [sinif, ders] = b.dataset.eksil.split('|');
      await store.patch('settings', 'main', { ekDersler: (S().ekDersler || []).filter(e => !(String(e.sinif) === sinif && e.ders === ders)) });
      box.innerHTML = ciz(); bagla();
    });
  };
  bagla();
}

// Acil ve yapılmayanlar: ana ekranın en üstü
function drawAcil(d) {
  const box = $('#hAcil'); if (!box) return;
  const today = ymd(d), items = [];
  const add = (acil, title, sub, href, btn) => items.push({ acil, title, sub, href, btn });
  const be = bekleyenEvrak(d);
  const uret = be.filter(e => !e.ist && e.ai && e.k !== 'yillik');
  const yakin = uret.filter(e => e.gecti || gunFarki(d, new Date(e.s)) <= 7);
  if (yakin.length) add(true, `${yakin.length} belge hazırlanmadı`, yakin.slice(0, 4).map(e => e.t).join(', ') + (yakin.length > 4 ? '…' : '') + ' · Uygulama hazırlar, siz yalnızca kendi alanlarınızı doldurursunuz.', '#evrak', 'Hazırla');
  for (const e of be.filter(e => e.ist || (!e.ai && e.k !== 'takvim'))) {
    const kalan = gunFarki(d, new Date(e.s));
    if (e.gecti || kalan <= 7) add(true, e.t, (e.gecti ? `Sizden istenir · son tarih geçti (${fmtDate(e.s)})` : `Sizden istenir · ${kalan} gün kaldı`), `#evrak-${e.k.replace(/_/g, '-')}`, 'Yükle');
  }
  for (const a of store.list('agenda').filter(a => !a.done && a.date && (a.acil || a.date < today)).sort((x, y) => x.date.localeCompare(y.date)))
    add(!!a.acil || a.date < today, a.title, a.date < today ? `Yapılmadı · ${fmtDate(a.date)} tarihliydi` : `${fmtDate(a.date)}${a.time ? ' ' + a.time : ''}`, '#ajanda', 'Ajanda');
  const plans = store.list('plans');
  for (const [gun, ad] of [[d, 'Bugün'], [addDays(d, 1), 'Yarın']]) {
    if (tatilMi(gun)) continue;
    const ds = ymd(gun);
    const eksik = gununDersleri(gun).filter(l => !plans.some(p => p.date === ds && p.sinif === l.sinif && (p.bas || '') === (l.bas || '')));
    if (eksik.length) add(ad === 'Bugün', `${ad} ${eksik.length} dersin günlük planı yok`, eksik.map(l => l.sinif).join(', '), '#dersler', 'Hazırla');
  }
  const due = store.list('questions').filter(q => q.kind === 'kayit' && q.durum !== 'cozuldu' && q.askOn && q.askOn <= today);
  if (due.length) add(false, `Tekrar sorulacak ${due.length} soru`, 'Derste yanıtlanamayan sorular', '#sorular-tekrar', 'Aç');
  const mv = store.get('mevzuat', 'news');
  if (!mv?.checked || daysSince(mv.checked) >= 7) add(false, 'Mevzuatın haftalık kontrolü yapılmadı', 'Yeni yönetmelik ve değişiklikler', '#mevzuat', 'Kontrol et');
  items.sort((a, b) => b.acil - a.acil);
  const n = items.filter(x => x.acil).length;
  box.innerHTML = items.length ? `<section class="acil-box" aria-label="Acil ve yapılmayan işler"><h3>⚠ Acil ve yapılmayan işler${n ? ` <span class="tag acil">${n} ACİL</span>` : ''}</h3>
    <ul class="list">${items.slice(0, 8).map(x => `<li class="item"><span class="t"><b>${x.acil ? '<span class="tag acil">ACİL</span> ' : ''}${esc(x.title)}</b><small>${esc(x.sub)}</small></span><a class="btn ${x.acil ? 'alarm' : 'ghost'} sm" href="${x.href}">${x.btn}</a></li>`).join('')}</ul>
    ${items.length > 8 ? `<p class="muted">ve ${items.length - 8} iş daha</p>` : ''}</section>` : '<div class="ok-note" style="margin-bottom:14px">Acil ya da geciken işiniz yok.</div>';
}
const daysSince = iso => Math.floor((Date.now() - new Date(iso)) / 864e5);

// Google Takvim'deki bugünkü etkinlikler (bağlıysa)
function watchCalendar() {
  if (!cap.mcp || calUnsub) return;
  const d = new Date(), t = ymd(d);
  try {
    calUnsub = cap.mcp.watchTool('Google Calendar', 'list_events', { startTime: `${t}T00:00:00`, endTime: `${t}T23:59:59`, pageSize: 20, orderBy: 'startTime' }, ev => {
      if (ev.type !== 'data') return;
      const p = ev.result?.payload;
      const list = (p && Array.isArray(p.events)) ? p.events : [];
      calEvents = list.map(e => ({ summary: e.summary, time: e.start?.dateTime ? e.start.dateTime.slice(11, 16) : 'Tüm gün' }));
      refresh();
    }, { refetchInterval: 15 * 60 * 1000 });
  } catch { calUnsub = null; }
}
export function onCap() { watchCalendar(); }
