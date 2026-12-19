// Şablonlar: öğretmenin örneklerinden üretilen resmî belge şablonları.
// [KÖŞELİ PARANTEZ] alanları öğretmen doldurur; boş kalanlar sarı, dolanlar yeşil görünür.
import { $, esc, store, modal, toast, S, ask, aiError, aiReady, download, slug, fmtDate, AY, uid, shrink, confirmBox } from '../core.js';
import { docxOku, bosluklariAlanYap } from '../docxoku.js';
import { SABLONLAR } from '../sablonlar.js';
import { alanlar, htmlBelge, belgeHTMLDosya, wordIndir } from '../belge.js';
import { EVRAK, YIL, DONEM1, DONEM2 } from '../data.js';
import { yillikFor } from '../okul.js';
import { docId } from '../uret.js';

// Birden çok belgede ortak olan alanlar Ayarlar'a kaydedilir, sonraki şablonlara kendiliğinden gelir.
const ORTAK = /^(OKUL ADI|İL ADI|İLÇE ADI|İL|İLÇE|OKUL MÜDÜRÜ AD SOYAD|MÜDÜR YARDIMCISI AD SOYAD|EĞİTİM-ÖĞRETİM YILI|ÖĞRETİM YILI|DERS ÖĞRETMENİ AD SOYAD|ÖĞRETMEN AD SOYAD|BRANŞ|DERS ADI)$/;
// Kişisel veri: yapay zekâ bu alanlara hiçbir zaman öneri yazmaz.
const KISISEL = /AD SOYAD|ADI SOYADI|ÖĞRENCİ|OKUL NO|T\.?C|KİMLİK|TELEFON|E-POSTA|ADRES|VELİ|İMZA/;

let el, cur = null, bekle = '';
const ymdNow = () => new Date().toISOString().slice(0, 10);

export function render(root, hash) {
  el = root;
  const k = (hash || '').replace(/^sablonlar-?/, '');
  const sab = SABLONLAR.find(s => s.k === k) || ozel(k) || uretilen(k);
  bekle = '';
  if (sab) return editor(sab);
  cur = null;
  if (k) { bekle = k; root.innerHTML = '<p class="muted pad">Belge yükleniyor…</p>'; return; }
  root.innerHTML = `<h2>Şablonlar</h2>
  <p class="muted">Yüklediğiniz örneklerden hazırlanan belge şablonları. Maddeler örnektekiyle aynı kaldı; yalnızca sizin doldurmanız gereken yerler <mark style="background:#ffe866;color:#111">[SARI KÖŞELİ PARANTEZ]</mark> ile işaretli. Doldurdukça yeşile döner. Word (.docx) olarak indirebilirsiniz.</p>
  <div class="row" style="margin:10px 0"><button class="btn red" id="sEkle" type="button">+ Şablon ekle</button><span class="muted">Kendi Word belgenizi, fotoğrafını ya da metnini şablona çevirin.</span></div>
  <ul class="list" id="sList"></ul>
  <div class="sec"><h3>Uygulamanın hazırladığı belgeler</h3><a class="muted" href="#evrak">Öğretmen dosyası</a></div>
  <ul class="list" id="sGen"></ul>
  <div class="note" style="margin-top:14px">Okul adı, il, ilçe, müdür adı gibi ortak bilgileri bir kez yazmanız yeterli: diğer şablonlara kendiliğinden gelir. Öğrenci için yalnızca baş harf ve okul numarası kullanın.</div>`;
  $('#sEkle').onclick = sablonEkle;
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-osil]'); if (!b) return;
    if (await confirmBox('Bu şablon silinsin mi?')) { await store.del('sablon', b.dataset.osil); toast('Şablon silindi'); }
  });
  refresh();
}

// Öğretmenin eklediği şablonlar ("sablon" koleksiyonu, kimlik o-…)
function ozel(k) {
  if (!k.startsWith('o-')) return null;
  const d = store.get('sablon', k.slice(2));
  return d ? { k, t: d.t, b: d.b, kaynak: d.kaynak || 'Sizin eklediğiniz şablon', ozel: true } : null;
}

// Uygulamanın hazırladığı (şablonsuz) belgeler
function uretilen(k) {
  const d = store.get('belgeler', docId(k));
  return d?.gen ? { k, t: d.t, b: d.b0 || d.b, evrak: d.evrak, kaynak: d.kaynak, gen: true } : null;
}

export function refresh(col) {
  if (bekle) { const sab = ozel(bekle) || uretilen(bekle); if (sab) { bekle = ''; editor(sab); } return; }
  if (cur) { if (!cur.dirty && (col === 'belgeler' || col === 'settings')) editor(cur.sab); return; }
  const ul = $('#sList'); if (!ul) return;
  const ozeller = store.list('sablon').sort((a, b) => (b.created || '').localeCompare(a.created || '')).map(d => ({ k: 'o-' + d.id, t: d.t, b: d.b || [], kaynak: d.kaynak || 'Sizin eklediğiniz şablon', ozel: d.id }));
  ul.innerHTML = [...ozeller, ...SABLONLAR].map(s => {
    const d = store.get('belgeler', docId(s.k));
    const fs = alanlar(d?.b || s.b), v = { ...(S().alanlar || {}), ...(d?.v || {}) };
    const bos = fs.filter(f => !(v[f] || '').trim()).length;
    return `<li class="item"><span class="t"><b>${esc(s.t)}</b><small>${esc(s.kaynak || '')}${d ? ' · son kayıt ' + fmtDate((d.updated || '').slice(0, 10) || ymdNow()) : ''}</small>
      <small>${fs.length} doldurulacak yer${bos ? `, <b>${bos} boş</b>` : ', hepsi dolu'}</small></span>
      <span class="tag ${d ? (bos ? 'amber' : 'green') : ''}">${d ? (bos ? 'Taslak' : 'Hazır') : 'Yeni'}</span>
      <a class="btn ${d ? 'ghost' : 'red'} sm" href="#sablonlar-${s.k}">${d ? 'Devam et' : 'Doldur'}</a>${s.ozel ? `<button class="icon" type="button" data-osil="${esc(s.ozel)}" aria-label="Şablonu sil">🗑</button>` : ''}</li>`;
  }).join('');
  const gen = store.list('belgeler').filter(d => d.gen).sort((a, b) => (b.updated || '').localeCompare(a.updated || ''));
  $('#sGen').innerHTML = gen.map(d => {
    const v = { ...(S().alanlar || {}), ...(d.v || {}) }, fs = alanlar(d.b || []), bos = fs.filter(f => !(v[f] || '').trim()).length;
    return `<li class="item"><span class="t"><b>${esc(d.t)}</b><small>${esc(d.kaynak || '')}</small><small>${fs.length} doldurulacak yer${bos ? `, <b>${bos} boş</b>` : ', hepsi dolu'}</small></span><a class="btn ghost sm" href="#sablonlar-${esc(d.sab)}">Aç</a></li>`;
  }).join('') || '<li class="muted">Henüz yok. Öğretmen dosyasında "Belgeyi hazırla" ya da Yapay zekâ bölümünden isteyin.</li>';
}

function editor(sab) {
  const saved = store.get('belgeler', docId(sab.k));
  cur = { sab, b: structuredClone(saved?.b || sab.b), v: { ...(S().alanlar || {}), ...(saved?.v || {}) } };
  const ev = EVRAK.find(e => e.k === sab.evrak);
  el.innerHTML = `<p><a href="#sablonlar">← Şablonlar</a></p>
  <h2>${esc(sab.t)}</h2>
  <p class="muted">${esc(sab.kaynak || '')}. Belgedeki herhangi bir paragrafa ya da tablo hücresine dokunarak metnini değiştirebilirsiniz.</p>
  <div class="card">
    <div class="sec" style="margin-top:0"><h3>Doldurulacak yerler</h3><span class="muted" id="sCnt"></span></div>
    <div class="alan-grid" id="sAlan"></div>
    <div class="row" style="margin-top:12px">
      <button class="btn red" id="sSave">Kaydet</button>
      <button class="btn ghost" id="sDoc">Word (.docx) indir</button>
      <button class="btn ghost" id="sHtml">HTML indir</button>
      ${aiReady() ? '<button class="btn ghost" id="sAI">Boş yerlere öneri getir</button>' : ''}
      ${sab.bepTablo ? '<button class="btn ghost" id="sBep">Amaçları yıllık plandan doldur</button>' : ''}
      ${ev ? `<a class="btn ghost" href="#evrak-${ev.k.replace(/_/g, '-')}">Öğretmen dosyasında aç</a>` : ''}
      <button class="btn ghost" id="sReset">${sab.gen ? 'İlk hâline dön' : 'Şablonun aslına dön'}</button>
    </div>
  </div>
  <div class="sec"><h3>Önizleme</h3><span class="muted">Sarı: boş · Yeşil: dolu</span></div>
  <div class="belge" id="sPrev"></div>`;
  drawFields(); drawPrev();
  $('#sAlan').addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    cur.v[k] = e.target.value; cur.dirty = true; drawPrev(); count();
  });
  $('#sPrev').addEventListener('click', e => editBlock(e.target));
  $('#sSave').onclick = () => save(true);
  $('#sDoc').onclick = async e => { e.target.disabled = true; try { await wordIndir(sab.t, cur.b, cur.v); } finally { e.target.disabled = false; } };
  $('#sHtml').onclick = () => download(`${slug(sab.t)}.html`, belgeHTMLDosya(sab.t, cur.b, cur.v));
  $('#sAI')?.addEventListener('click', e => suggest(e.target));
  $('#sBep')?.addEventListener('click', bepDoldur);
  $('#sReset').onclick = () => { cur.b = structuredClone(sab.b); drawFields(); drawPrev(); toast('Şablon metni geri yüklendi (doldurduklarınız duruyor)'); };
}

function drawFields() {
  const fs = alanlar(cur.b);
  $('#sAlan').innerHTML = fs.map(f => {
    const long = /KARAR|GÜNDEM|AÇIKLAMA|GÖRÜŞ|KONU|DÜZENLEME|AMAÇ|DEĞERLENDİRME|METİN|NOT/.test(f);
    return `<label class="f${long ? ' full' : ''}">${esc(f)}${ORTAK.test(f) ? ' <small class="muted">(ortak)</small>' : ''}${KISISEL.test(f) && !ORTAK.test(f) ? ' <small class="muted">(siz yazın)</small>' : ''}
      ${long ? `<textarea data-k="${esc(f)}" rows="2">${esc(cur.v[f] || '')}</textarea>` : `<input data-k="${esc(f)}" value="${esc(cur.v[f] || '')}">`}</label>`;
  }).join('') || '<p class="muted">Bu belgede doldurulacak yer kalmadı.</p>';
  count();
}
function count() {
  const fs = alanlar(cur.b), bos = fs.filter(f => !(cur.v[f] || '').trim()).length;
  $('#sCnt').textContent = `${fs.length - bos} / ${fs.length} dolu`;
}
function bosSay() { return alanlar(cur.b).filter(f => !(cur.v[f] || '').trim()).length; }
function drawPrev() { $('#sPrev').innerHTML = htmlBelge(cur.b, cur.v); }

async function save(say) {
  const v = {};
  for (const f of alanlar(cur.b)) if ((cur.v[f] || '').trim()) v[f] = cur.v[f].trim();
  const ortak = { ...(S().alanlar || {}) };
  let ch = false;
  for (const [k, x] of Object.entries(v)) if (ORTAK.test(k) && ortak[k] !== x) { ortak[k] = x; ch = true; }
  const edited = JSON.stringify(cur.b) !== JSON.stringify(cur.sab.b);
  const { id: _i, ...old } = store.get('belgeler', docId(cur.sab.k)) || {};
  await store.save('belgeler', docId(cur.sab.k), cur.sab.gen
    ? { ...old, v, b: cur.b }
    : { sab: cur.sab.k, t: cur.sab.t, yil: YIL, v, b: edited ? cur.b : null, evrak: cur.sab.evrak || '' });
  if (ch) await store.patch('settings', 'main', { alanlar: ortak });
  if (cur.sab.evrak) {
    const e = store.get('evrak', cur.sab.evrak);
    if (!e || ['eksik', 'hazir'].includes(e.durum || 'eksik')) await store.patch('evrak', cur.sab.evrak, { durum: bosSay() ? 'hazir' : 'yuklendi', yil: YIL, sablon: cur.sab.k });
  }
  if (say) toast('Kaydedildi. "Hazırladıklarım" bölümünde de görünür.');
}

function editBlock(t) {
  const cell = t.closest('td'), p = t.closest('p[data-b]');
  const bi = +(cell ? cell.closest('table').dataset.b : p?.dataset.b);
  if (Number.isNaN(bi) || !cur.b[bi]) return;
  const blk = cur.b[bi];
  const ri = cell ? +cell.dataset.r : -1, ci = cell ? +cell.dataset.c : -1;
  const text = cell ? blk.t[ri][ci] : blk.p;
  const m = modal(cell ? 'Hücreyi düzenle' : 'Paragrafı düzenle', `
    <p class="muted">Köşeli parantez içindeki yerler doldurulacak alan olarak kalır. Yeni alan eklemek için [ALAN ADI] yazın.</p>
    <textarea id="bT" rows="8" style="width:100%">${esc(text)}</textarea>
    <div class="row end">${cell ? '<button class="btn ghost" id="bRow">Altına satır ekle</button>' : '<button class="btn ghost" id="bAdd">Altına paragraf ekle</button><button class="btn ghost" id="bDel">Paragrafı sil</button>'}<button class="btn red" id="bOk">Tamam</button></div>`, { wide: true });
  const done = () => { cur.dirty = true; m.close(); drawFields(); drawPrev(); };
  m.el.querySelector('#bOk').onclick = () => { if (cell) blk.t[ri][ci] = m.el.querySelector('#bT').value; else blk.p = m.el.querySelector('#bT').value; done(); };
  m.el.querySelector('#bAdd')?.addEventListener('click', () => { blk.p = m.el.querySelector('#bT').value; cur.b.splice(bi + 1, 0, { p: '[YENİ MADDE]' }); done(); });
  m.el.querySelector('#bDel')?.addEventListener('click', () => { cur.b.splice(bi, 1); done(); });
  m.el.querySelector('#bRow')?.addEventListener('click', () => { blk.t[ri][ci] = m.el.querySelector('#bT').value; blk.t.splice(ri + 1, 0, blk.t[ri].map(() => '')); done(); });
}

// Yapay zekâ: kişisel olmayan boş alanlara bu yıla uygun öneri
async function suggest(btn) {
  const bos = alanlar(cur.b).filter(f => !(cur.v[f] || '').trim() && !KISISEL.test(f) && !ORTAK.test(f));
  if (!bos.length) return toast('Öneri getirilecek boş yer yok. Kişisel alanları siz doldurun.');
  const s = S();
  btn.disabled = true; const lbl = btn.textContent; btn.textContent = 'Hazırlanıyor…';
  try {
    const metin = cur.b.map(b => b.p ?? (b.t || []).map(r => r.join(' | ')).join('\n')).join('\n').slice(0, 12000);
    const r = await ask(`Aşağıdaki "${cur.sab.t}" belgesi ${YIL} eğitim-öğretim yılı için doldurulacak. Öğretmenin branşı: ${s.brans || 'belirtilmedi'}; sınıfları: ${[...new Set((s.program || []).map(p => p.sinif))].join(', ') || 'belirtilmedi'}.
Dönemler: 1. dönem ${DONEM1[0]}–${DONEM1[1]}, 2. dönem ${DONEM2[0]}–${DONEM2[1]}.
Yalnızca şu alanlar için kısa, resmî ve mevzuata uygun öneri yaz: ${bos.map(f => '[' + f + ']').join(', ')}.
Kişi adı, öğrenci bilgisi, tarih uydurma; tarih bilmiyorsan alanı boş bırak. Kararlar için önceki yılın kararlarını bu yıla uyarlayarak yaz.
Belge metni:
${metin}
Yalnızca JSON döndür: {"alanlar":{"ALAN ADI":"öneri"}}`, { json: true });
    let n = 0;
    for (const [k, x] of Object.entries(r?.alanlar || {})) if (bos.includes(k) && String(x || '').trim()) { cur.v[k] = String(x).trim(); n++; }
    cur.dirty = true; drawFields(); drawPrev();
    toast(n ? `${n} yere öneri yazıldı. Okuyup düzeltin, sonra kaydedin.` : 'Öneri gelmedi');
  } catch (e) { toast(aiError(e), 'err'); }
  finally { btn.disabled = false; btn.textContent = lbl; }
}

// BEP: yıllık plandan her ay için bir amaç satırı
function bepDoldur() {
  const sinif = cur.v['SINIF'] || '', ders = cur.v['DERS ADI'] || '';
  const y = yillikFor(sinif, ders);
  if (!y) return toast('Önce SINIF ve DERS ADI alanlarını yazın; o derse ait yıllık plan bulunmalı.', 'err');
  const bi = cur.b.findIndex(b => b.bep);
  if (bi < 0) return;
  const ayl = {};
  for (const w of y.weeks || []) {
    if (!w.bas || !w.cikti) continue;
    const ay = AY[+w.bas.slice(5, 7) - 1];
    if (!ayl[ay]) ayl[ay] = w;
  }
  const head = cur.b[bi].t[0], tmpl = cur.sab.b.find(b => b.bep).t[1];
  const rows = Object.entries(ayl).map(([ay, w]) => [w.unite || '[UZUN DÖNEMLİ AMAÇ]', String(w.cikti).split(/\n/)[0], tmpl[2], tmpl[3], tmpl[4], ay, '']);
  if (!rows.length) return toast('Yıllık planda öğrenme çıktısı bulunamadı', 'err');
  cur.b[bi] = { ...cur.b[bi], t: [head, ...rows] }; cur.dirty = true;
  drawFields(); drawPrev();
  toast(`${rows.length} ay için amaçlar ${y.sinif}. sınıf ${y.ders} yıllık planından yazıldı. Öğrenciye göre sadeleştirin.`);
}

export function leave() { cur = null; }

// ---------- Şablon ekle ----------
const temizBloklar = b => (Array.isArray(b) ? b : []).map(x => {
  if (x && typeof x.p === 'string') return { p: x.p, ...(x.c ? { c: 1 } : {}), ...(x.r ? { r: 1 } : {}) };
  if (x && Array.isArray(x.t)) { const t = x.t.filter(Array.isArray).map(r => r.map(c => String(c ?? ''))); return t.length ? { t } : null; }
  return null;
}).filter(Boolean);
const ALAN_KURAL = `Doldurulacak yerleri köşeli parantez içinde BÜYÜK HARFLE alan adı yap: [OKUL ADI], [TOPLANTI TARİHİ], [ÖĞRETMEN AD SOYAD], [SINIF/ŞUBE], [ÖĞRENCİ BAŞ HARFLERİ] gibi. Kişi adları, imzalar, tarihler, okul/il/ilçe adları, sınıf-şube ve sayılar ile noktalı/çizgili boşluklar alan olsun. Gerçek kişi adlarını ve öğrenci bilgilerini metinde BIRAKMA. Belgenin geri kalan metnini, maddelerini ve sırasını AYNEN koru.
Yalnızca JSON: {"b":[ {"p":"paragraf","c":1 (ortalı başlıksa)}, {"t":[["hücre","hücre"]]} ]}`;

function sablonEkle() {
  const ai = aiReady();
  const m = modal('Şablon ekle', `<label class="f full">Şablonun adı<input id="oAd" placeholder="Ör. Veli toplantısı tutanağı"></label>
    <div class="tabs" style="margin:12px 0"><button type="button" data-ok="word" class="on">Word dosyası</button><button type="button" data-ok="foto">Fotoğraf</button><button type="button" data-ok="metin">Metin</button></div>
    <div data-oy="word"><label class="btn ghost">📄 Word (.docx) seç<input type="file" id="oWord" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden></label> <span class="muted" id="oWordAd"></span>
      <p class="muted" style="font-size:14px">Dosya telefonunuzda okunur, hiçbir yere gönderilmez. Noktalı boşluklar kendiliğinden doldurulacak alan olur.</p></div>
    <div data-oy="foto" hidden><label class="btn ghost">📷 Fotoğraf çek ya da seç<input type="file" id="oFoto" accept="image/*" capture="environment" multiple hidden></label> <span class="muted" id="oFotoAd"></span>
      <p class="muted" style="font-size:14px">${ai ? 'Belgenin fotoğrafı yapay zekâyla okunur; biçimi ve maddeleri korunur.' : 'Fotoğraftan okumak için yapay zekâ gerekir.'}</p></div>
    <div data-oy="metin" hidden><label class="f full">Belgenin metni<textarea id="oMetin" rows="8" placeholder="Belgeyi buraya yapıştırın"></textarea></label></div>
    ${ai ? '<label class="row" style="gap:8px;margin-top:8px"><input type="checkbox" class="check" id="oAI" checked> Kişisel bilgileri ve boşlukları yapay zekâ doldurulacak alan yapsın</label>' : ''}
    <div class="row end" style="margin-top:12px"><button class="btn red" id="oGo" type="button">Şablonu oluştur</button></div><div id="oOut"></div>`);
  let yol = 'word';
  m.el.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => {
    yol = b.dataset.ok;
    m.el.querySelectorAll('[data-ok]').forEach(x => x.classList.toggle('on', x === b));
    m.el.querySelectorAll('[data-oy]').forEach(x => { x.hidden = x.dataset.oy !== yol; });
  });
  m.el.querySelector('#oWord').onchange = e => { const f = e.target.files[0]; m.el.querySelector('#oWordAd').textContent = f?.name || ''; if (f && !m.el.querySelector('#oAd').value) m.el.querySelector('#oAd').value = f.name.replace(/\.docx$/i, ''); };
  m.el.querySelector('#oFoto').onchange = e => { m.el.querySelector('#oFotoAd').textContent = [...e.target.files].map(f => f.name).join(', '); };
  m.el.querySelector('#oGo').onclick = async ev => {
    const ad = m.el.querySelector('#oAd').value.trim();
    if (!ad) return toast('Şablona bir ad verin', 'err');
    const btn = ev.target, out = m.el.querySelector('#oOut'), aiIle = ai && m.el.querySelector('#oAI')?.checked;
    btn.disabled = true; btn.textContent = 'Hazırlanıyor…'; out.innerHTML = '';
    try {
      let b = [];
      if (yol === 'word') {
        const f = m.el.querySelector('#oWord').files[0]; if (!f) throw { message: 'Word dosyası seçin' };
        b = bosluklariAlanYap(await docxOku(f));
      } else if (yol === 'metin') {
        const t = m.el.querySelector('#oMetin').value.trim(); if (!t) throw { message: 'Metni yapıştırın' };
        b = bosluklariAlanYap(t.split(/\n\s*\n|\n/).map(x => x.trim()).filter(Boolean).map(p => ({ p })));
      } else {
        if (!ai) throw { message: 'Fotoğraftan okumak için yapay zekâ gerekir' };
        const fs = [...m.el.querySelector('#oFoto').files]; if (!fs.length) throw { message: 'Fotoğraf seçin' };
        const imgs = await Promise.all(fs.map(f => shrink(f, 2000)));
        const r = await ask(`Fotoğraftaki resmî belgeyi (${ad}) satır satır, biçimiyle (başlıklar, paragraflar, tablolar) aktar.\n${ALAN_KURAL}`, { json: true, images: imgs, tier: 'complex' });
        b = temizBloklar(r?.b);
      }
      if (!b.length) throw { message: 'Belgede metin bulunamadı' };
      if (aiIle && yol !== 'foto') {
        out.innerHTML = '<p class="muted">Doldurulacak yerler işaretleniyor…</p>';
        const r = await ask(`Aşağıdaki "${ad}" belgesini şablona çevir.\n${ALAN_KURAL}\nBelge (JSON blokları):\n${JSON.stringify(b).slice(0, 30000)}`, { json: true, tier: 'complex' });
        const yeni = temizBloklar(r?.b); if (yeni.length) b = yeni;
      }
      const id = uid();
      await store.save('sablon', id, { t: ad.slice(0, 120), b, kaynak: 'Sizin eklediğiniz şablon', created: new Date().toISOString() });
      m.close(); toast('Şablon eklendi. Doldurulacak yerleri kontrol edin.');
      location.hash = 'sablonlar-o-' + id;
    } catch (e) { out.innerHTML = `<p class="err">${esc(e.code ? aiError(e) : e.message || String(e))}</p>`; }
    finally { btn.disabled = false; btn.textContent = 'Şablonu oluştur'; }
  };
}
