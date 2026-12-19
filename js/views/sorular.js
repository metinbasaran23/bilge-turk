// Sorular: soru üretme, yazılı hazırlama, tekrar sorulacaklar (görüntü/ses kaydı), tahta oyunları
import { $, esc, ymd, parseYmd, addDays, fmtDate, store, modal, toast, confirmBox, uid, S, md,
  ask, aiError, aiReady, runAI, download, docHTML, copyText, mediaButtons, bindMedia, mediaHTML, micButton, shrink, blobOf, slug } from '../core.js';
import { sinifSelect, dersSelect } from '../secim.js';
import { haftaSatiri, yillikFor, programSatiri } from '../okul.js';
import { OYUN_TURLERI } from '../data.js';
import { runGame, gameFile } from '../game.js';
import { prefill } from './dersler.js';

let el, tab = 'soru';
const TABS = [['soru', 'Soru üret'], ['yazili', 'Yazılı hazırla'], ['tekrar', 'Tekrar sorulacaklar'], ['oyun', 'Tahta oyunları'], ['banka', 'Soru bankası']];

export function render(root, hash) {
  el = root;
  const h = (hash || '').split('-')[1];
  tab = TABS.some(t => t[0] === h) ? h : 'soru';
  root.innerHTML = `<h2>Sorular ve oyunlar</h2>
    <div class="tabs">${TABS.map(([k, v]) => `<button data-tab="${k}">${v}</button>`).join('')}</div><div id="sBody"></div>`;
  root.addEventListener('click', onClick);
  draw();
}

// Sınıf seçilince o sınıfın dersleri gelir; programdaki şube seçilirse dersi kendiliğinden seçilir
const sinifSec = (id, v = '') => `<label class="f">Sınıf${sinifSelect(id, v, id.replace(/S$/, 'D'))}</label>`;
const dersIn = (id, v) => { const sid = id.replace(/D$/, 'S'); return `<label class="f">Ders${dersSelect(id, dersSinif[sid] || '', v || '')}</label>`; };
const dersSinif = {};
const kazanimOf = (sinif, ders) => { const y = yillikFor(sinif, ders); const r = y && haftaSatiri(y); return r ? `${r.konu} — ${r.cikti}` : ''; };

function draw() {
  el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const b = $('#sBody');
  if (tab === 'soru') {
    b.innerHTML = `<div class="card"><div class="form">${sinifSec('qS')}${dersIn('qD')}
      <label class="f full">Konu / öğrenme çıktısı<input id="qK" placeholder="Boş bırakırsanız bu haftanın konusu alınır"></label>
      <label class="f">Soru türü<select id="qT"><option>Yeni nesil (beceri temelli)</option><option>Çoktan seçmeli</option><option>Açık uçlu</option><option>Doğru-yanlış ve boşluk doldurma</option><option>LGS tarzı</option><option>Uygulamalı / performans</option></select></label>
      <label class="f">Soru sayısı<input id="qN" type="number" min="1" max="30" value="8"></label>
      <label class="f">Zorluk<select id="qZ"><option>Karışık</option><option>Kolay</option><option>Orta</option><option>Zor</option></select></label></div>
      <div class="row end" style="margin-top:10px"><button class="btn red" id="qGo">Soruları hazırla</button></div></div>
      <div class="out" id="qOut"></div><div class="row" id="qAct" hidden style="margin-top:8px"><button class="btn ghost sm" id="qSave">Soru bankasına kaydet</button><button class="btn ghost sm" id="qDl">İndir</button><button class="btn ghost sm" id="qCp">Kopyala</button></div>`;
    let last = null;
    $('#qGo').onclick = async e => {
      const sinif = $('#qS').value.trim(), ders = $('#qD').value.trim(), konu = $('#qK').value.trim() || kazanimOf(sinif, ders);
      if (!sinif) return toast('Sınıf yazın', 'err');
      const r = await runAI(e.target, $('#qOut'), `${sinif} sınıfı ${ders} dersi${konu ? ', konu/öğrenme çıktısı: ' + konu : ''}. ${$('#qN').value} adet "${$('#qT').value}" soru hazırla, zorluk: ${$('#qZ').value}.
MEB ölçme materyalleri (ODSGM, MEB kazanım kavrama testleri, LGS örnek soruları) tarzına uy; yeni nesil sorularda günlük hayat bağlamı, tablo/grafik/görsel tarifi ve akıl yürütme olsun. Görsel gerekiyorsa [GÖRSEL: ne çizileceği] diye tarif et.
Sonunda "## Cevap anahtarı" ve her sorunun öğrenme çıktısıyla ilişkisini ver.`, { search: true });
      if (r?.text) { last = { sinif, ders, konu, text: r.text }; $('#qAct').hidden = false; }
    };
    $('#qSave').onclick = async () => { if (last) { await store.save('questions', uid('q'), { kind: 'bank', ...last, created: new Date().toISOString() }); toast('Soru bankasına kaydedildi'); } };
    $('#qDl').onclick = () => last && download(`sorular-${slug(last.sinif)}-${ymd()}.html`, docHTML(`${last.sinif} ${last.ders} — Sorular`, md(last.text)));
    $('#qCp').onclick = () => last && copyText(last.text);
  }
  if (tab === 'yazili') {
    b.innerHTML = `<div class="card"><div class="form">${sinifSec('wS')}${dersIn('wD')}
      <label class="f">Dönem<select id="wP"><option value="1">1. dönem</option><option value="2">2. dönem</option></select></label>
      <label class="f">Yazılı<select id="wY"><option>1. yazılı</option><option>2. yazılı</option><option>Ortak yazılı</option></select></label>
      <label class="f">Soru sayısı<input id="wN" type="number" min="3" max="30" value="10"></label>
      <label class="f">Süre (dk)<input id="wT" type="number" value="40"></label>
      <label class="f full">Kapsadığı konular<textarea id="wK" placeholder="Boş bırakırsanız yıllık plandan bu güne kadar işlenen konular alınır"></textarea></label></div>
      <p class="muted">Ölçme ve Değerlendirme Yönetmeliği'ne göre: sorular işlenen öğrenme çıktılarından olur, puanlar soruların yanında yazılır, cevap anahtarı ve dağılım tablosu hazırlanır. MEB'in yayımladığı ortak yazılı senaryoları varsa onlara uyulur.</p>
      <div class="row end"><button class="btn red" id="wGo">Yazılıyı hazırla</button></div></div>
      <div class="out" id="wOut"></div><div class="row" id="wAct" hidden style="margin-top:8px"><button class="btn ghost sm" id="wDl">Word/HTML indir</button><button class="btn ghost sm" id="wCp">Kopyala</button></div>
      <div class="sec"><h3>Hazırlanan yazılılar</h3></div><ul class="list" id="wList"></ul>`;
    let last = null;
    $('#wGo').onclick = async e => {
      const sinif = $('#wS').value.trim(), ders = $('#wD').value.trim();
      if (!sinif) return toast('Sınıf yazın', 'err');
      let konular = $('#wK').value.trim();
      if (!konular) { const y = yillikFor(sinif, ders); const t = ymd(); konular = (y?.weeks || []).filter(w => w.bas && w.bas <= t).map(w => `${w.konu} (${w.cikti})`).join('; '); }
      const r = await runAI(e.target, $('#wOut'), `${sinif} sınıfı ${ders} dersi ${$('#wP').value}. dönem ${$('#wY').value} sınavı hazırla. ${$('#wN').value} soru, ${$('#wT').value} dakika, toplam 100 puan.
Kapsam: ${konular || 'bu döneme kadar işlenen konular (TYMM programına göre)'}.
${programSatiri(ders)}
MEB'in bu yıl için yayımladığı ortak sınav/senaryo yönergelerini ara ve uygula.
Biçim: üstte okul adı/ad-soyad/numara için boş satırlar; sorular numaralı ve yanında puanı; en sonda "## Cevap anahtarı" ve "## Soru-öğrenme çıktısı dağılım tablosu" (tablo).`, { search: true });
      if (r?.text) {
        last = { title: `${sinif} ${ders} ${$('#wP').value}. dönem ${$('#wY').value}`, sinif, ders, body: r.text, created: new Date().toISOString() };
        await store.save('exams', uid('w'), last); $('#wAct').hidden = false;
      }
    };
    $('#wDl').onclick = () => last && download(`${slug(last.title)}.html`, docHTML(last.title, md(last.body)));
    $('#wCp').onclick = () => last && copyText(last.body);
  }
  if (tab === 'tekrar') {
    b.innerHTML = `<div class="card"><h3>Sorulamayan / yapılamayan soruyu kaydet</h3>
      <p class="muted">Derste cevaplanamayan ya da çözülemeyen soruyu fotoğrafla, sesli ya da görüntülü kaydedin. Belirlediğiniz gün ana sayfada hatırlatılır. Öğrenci yüzü ve adı kayda girmesin.</p>
      <div class="form">${sinifSec('tS')}${dersIn('tD')}<label class="f">Konu<input id="tK"></label>
      <label class="f">Tekrar sorulacak gün<input type="date" id="tA" value="${ymd(addDays(new Date(), 7))}"></label>
      <label class="f full">Soru / not<textarea id="tT"></textarea></label></div>
      <div class="row">${micButton('tT')}</div>${mediaButtons('tm')}
      <div class="row end"><button class="btn red" id="tGo">Kaydet</button></div></div>
      <div class="sec"><h3>Bekleyenler</h3></div><div id="tList"></div>`;
    const media = [];
    bindMedia(b, 'tm', media);
    $('#tGo').onclick = async () => {
      const d = { kind: 'kayit', sinif: $('#tS').value.trim(), ders: $('#tD').value.trim(), konu: $('#tK').value.trim(), text: $('#tT').value.trim(), askOn: $('#tA').value, durum: 'acik', media: media.map(({ file, ...x }) => x), created: new Date().toISOString() };
      if (!d.text && !d.media.length) return toast('Soru yazın ya da kayıt ekleyin', 'err');
      await store.save('questions', uid('q'), d); toast('Kaydedildi'); draw();
    };
  }
  if (tab === 'oyun') {
    const p = prefill.oyun || {}; prefill.oyun = null;
    b.innerHTML = `<div class="card"><h3>Yeni tahta oyunu</h3>
      <p class="muted">Pardus ETAP tahtada tam ekran oynanır. "İndir" ile tek dosya olarak alıp tahtada internetsiz açabilirsiniz.</p>
      <div class="form"><label class="f">Oyun türü<select id="gT">${OYUN_TURLERI.map(o => `<option value="${o.k}">${o.t} — ${o.d}</option>`).join('')}</select></label>
      ${(dersSinif.gS = p.sinif || '', sinifSec('gS', p.sinif || ''))}${dersIn('gD', p.ders)}<label class="f">Konu<input id="gK" value="${esc(p.konu || '')}" placeholder="Boşsa bu haftanın konusu"></label>
      <label class="f">Soru/kart sayısı<input id="gN" type="number" min="4" max="20" value="10"></label></div>
      <div class="row end"><button class="btn red" id="gGo">Oyunu üret</button></div><div id="gOut"></div></div>
      <div class="sec"><h3>Oyunlarım</h3></div><div class="grid" id="gList"></div>`;
    $('#gGo').onclick = genGame;
  }
  if (tab === 'banka') b.innerHTML = `<div class="row" style="margin-bottom:10px"><input id="bF" placeholder="Ara: sınıf, konu…" style="max-width:320px"></div><div id="bList"></div>`, $('#bF').oninput = refresh;
  refresh();
}

export function refresh() {
  if (tab === 'yazili' && $('#wList')) {
    $('#wList').innerHTML = store.list('exams').sort((a, b) => (b.created || '').localeCompare(a.created || '')).map(x => `<li class="item"><span class="t"><b>${esc(x.title)}</b><small>${esc((x.created || '').slice(0, 10))}</small></span><button class="btn ghost sm" data-wv="${esc(x.id)}">Aç</button><button class="btn ghost sm" data-wd="${esc(x.id)}">İndir</button><button class="icon" data-wx="${esc(x.id)}" aria-label="Sil">🗑</button></li>`).join('') || '<li class="muted">Henüz yok.</li>';
  }
  if (tab === 'tekrar' && $('#tList')) {
    const t = ymd();
    const qs = store.list('questions').filter(q => q.kind === 'kayit').sort((a, b) => (a.durum === 'cozuldu') - (b.durum === 'cozuldu') || (a.askOn || '').localeCompare(b.askOn || ''));
    $('#tList').innerHTML = qs.map(q => `<div class="card" style="margin-bottom:10px">
      <div class="row"><b class="grow">${esc(q.sinif)} · ${esc(q.ders)} · ${esc(q.konu || '')}</b>
      ${q.durum === 'cozuldu' ? '<span class="tag green">Çözüldü</span>' : q.askOn <= t ? '<span class="tag red">Bugün sor</span>' : `<span class="tag">${esc(fmtDate(q.askOn))}</span>`}</div>
      ${q.text ? `<p>${esc(q.text)}</p>` : ''}<div class="medias">${mediaHTML(q.media)}</div>
      ${q.cozum ? `<details><summary>Çözüm / ipucu</summary><div class="out">${md(q.cozum)}</div></details>` : ''}
      <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-tc="${esc(q.id)}">Çözüm ve ipucu üret</button>
      <button class="btn ghost sm" data-tok="${esc(q.id)}">${q.durum === 'cozuldu' ? 'Yeniden aç' : 'Çözüldü'}</button>
      <button class="btn ghost sm" data-tl="${esc(q.id)}">1 hafta ertele</button><button class="icon" data-tx="${esc(q.id)}" aria-label="Sil">🗑</button></div><div class="out"></div></div>`).join('') || '<p class="muted">Kayıt yok.</p>';
  }
  if (tab === 'oyun' && $('#gList')) {
    $('#gList').innerHTML = store.list('games').sort((a, b) => (b.created || '').localeCompare(a.created || '')).map(g => `<div class="card"><h3>${esc(g.title)}</h3>
      <p class="muted">${esc(OYUN_TURLERI.find(o => o.k === g.type)?.t || '')} · ${esc(g.sinif || '')} · ${(g.items || []).length} soru</p>
      <div class="row"><button class="btn red sm" data-gp="${esc(g.id)}">▶ Oyna</button><button class="btn ghost sm" data-gd="${esc(g.id)}">İndir (tahta için)</button><button class="icon" data-gx="${esc(g.id)}" aria-label="Sil">🗑</button></div></div>`).join('') || '<p class="muted">Henüz oyun yok.</p>';
  }
  if (tab === 'banka' && $('#bList')) {
    const f = ($('#bF')?.value || '').toLocaleLowerCase('tr');
    const qs = store.list('questions').filter(q => q.kind === 'bank' && (!f || `${q.sinif} ${q.ders} ${q.konu}`.toLocaleLowerCase('tr').includes(f))).sort((a, b) => (b.created || '').localeCompare(a.created || ''));
    $('#bList').innerHTML = qs.map(q => `<details class="card" style="margin-bottom:8px"><summary><b>${esc(q.sinif)} · ${esc(q.ders)} · ${esc(q.konu || '')}</b> <small class="muted">${esc((q.created || '').slice(0, 10))}</small></summary><div class="out">${md(q.text)}</div>
      <div class="row"><button class="btn ghost sm" data-bd="${esc(q.id)}">İndir</button><button class="icon" data-bx="${esc(q.id)}" aria-label="Sil">🗑</button></div></details>`).join('') || '<p class="muted">Soru bankası boş.</p>';
  }
}

async function onClick(e) {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.tab) { tab = d.tab; history.replaceState(null, '', '#sorular-' + tab); return draw(); }
  if (d.wv) { const x = store.get('exams', d.wv); return modal(x.title, `<div class="out">${md(x.body)}</div>`, { wide: true }); }
  if (d.wd) { const x = store.get('exams', d.wd); return download(`${slug(x.title)}.html`, docHTML(x.title, md(x.body))); }
  if (d.wx) { if (await confirmBox('Silinsin mi?')) await store.del('exams', d.wx); return; }
  if (d.tok) { const q = store.get('questions', d.tok); return store.patch('questions', q.id, { durum: q.durum === 'cozuldu' ? 'acik' : 'cozuldu' }); }
  if (d.tl) { const q = store.get('questions', d.tl); return store.patch('questions', q.id, { askOn: ymd(addDays(parseYmd(q.askOn || ymd()), 7)) }); }
  if (d.tx) { if (await confirmBox('Kayıt silinsin mi?')) await store.del('questions', d.tx); return; }
  if (d.tc) {
    const q = store.get('questions', d.tc);
    const imgs = [];
    for (const m of (q.media || []).filter(m => m.type === 'image')) { try { imgs.push(await shrink(await blobOf(m))); } catch {} }
    const r = await runAI(t, t.closest('.card').querySelector('.out'), `${q.sinif} ${q.ders} dersinde, "${q.konu}" konusunda derste cevaplanamayan soru: """${q.text || '(fotoğrafta)'}""". Önce çözümü adım adım ver, sonra öğrencilere bir sonraki derste soracak şekilde 2 ipucu ve benzer 2 alıştırma sorusu yaz.${(q.media || []).some(m => m.type !== 'image') ? ' (Ses/video kaydı da var; öğretmen dinleyecek.)' : ''}`, { images: imgs });
    if (r?.text) await store.patch('questions', q.id, { cozum: r.text });
    return;
  }
  if (d.gp) return play(store.get('games', d.gp));
  if (d.gd) { const g = store.get('games', d.gd); return download(`oyun-${slug(g.title)}.html`, gameFile(g)); }
  if (d.gx) { if (await confirmBox('Oyun silinsin mi?')) await store.del('games', d.gx); return; }
  if (d.bd) { const q = store.get('questions', d.bd); return download(`sorular-${slug(q.sinif + '-' + q.konu)}.html`, docHTML(`${q.sinif} ${q.ders} — ${q.konu}`, md(q.text))); }
  if (d.bx) { if (await confirmBox('Silinsin mi?')) await store.del('questions', d.bx); }
}

const SEMA = {
  quiz: '{"items":[{"q":"soru","a":["A","B","C","D"],"c":0,"e":"kısa açıklama"}]} (c doğru şıkkın 0-3 sırası; doğru şıkları karıştır)',
  dy: '{"items":[{"q":"önerme","v":true,"e":"kısa açıklama"}]} (yaklaşık yarısı yanlış olsun)',
  eslestir: '{"items":[{"a":"kavram (en çok 4 kelime)","b":"anlamı (en çok 8 kelime)"}]} (en çok 8 çift)',
  kelime: '{"items":[{"w":"KELİME","h":"ipucu cümlesi"}]} (kelime en çok 12 harf)',
};
async function genGame(e) {
  if (!aiReady()) return toast('Yapay zekâ bu görünümde kapalı.', 'err');
  const type = $('#gT').value, sinif = $('#gS').value.trim(), ders = $('#gD').value.trim();
  const konu = $('#gK').value.trim() || kazanimOf(sinif, ders);
  if (!konu && !sinif) return toast('Sınıf ya da konu yazın', 'err');
  const btn = e.target; btn.disabled = true; btn.textContent = 'Üretiliyor…';
  const out = $('#gOut'); out.innerHTML = '';
  try {
    const r = await ask(`${sinif} sınıfı ${ders} dersi, konu: ${konu || 'bu haftanın konusu'}. Akıllı tahtada sınıfça oynanacak "${OYUN_TURLERI.find(o => o.k === type).t}" oyunu için ${$('#gN').value} öğe üret. Doğru bilgi, sınıf düzeyine uygun dil.
Yalnızca JSON döndür: {"title":"kısa oyun adı",${SEMA[type].slice(1)}`, { json: true });
    const items = (r?.items || []).filter(Boolean);
    if (!items.length) throw { message: 'Öğe üretilemedi' };
    const g = { title: r.title || konu, type, sinif, ders, konu, items, created: new Date().toISOString() };
    const id = await store.save('games', uid('g'), g);
    out.innerHTML = `<div class="ok-note">Oyun hazır: ${esc(g.title)} <button class="btn red sm" data-gp="${esc(id)}">▶ Oyna</button></div>`;
  } catch (err) { out.innerHTML = `<p class="err">${esc(aiError(err))}</p>`; }
  finally { btn.disabled = false; btn.textContent = 'Oyunu üret'; }
}

function play(g) {
  const root = $('#game');
  runGame(root, { ...g, items: JSON.parse(JSON.stringify(g.items)), onClose: () => { root.innerHTML = ''; } });
}
