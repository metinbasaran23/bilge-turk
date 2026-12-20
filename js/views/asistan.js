// Yapay zekâ: öğretmen istediği belgeyi yazarak ya da konuşarak ister.
// Önce uygulamanın kendi belgelerinde aranır; yoksa istenen belge hazırlanır (Word) ya da soru yanıtlanır.
import { $, esc, store, toast, md, slug, uid, fmtDate, runAI, aiReady, aiError, micButton, S } from '../core.js';
import { SABLONLAR } from '../sablonlar.js';
import { EVRAK, KULUP_BELGELERI, DERS_CIZELGESI } from '../data.js';
import { dersGruplari, ZUMRE_TOPLANTI, siradakiZumre } from '../okul.js';
import { belgeUret, yeniK, docId } from '../uret.js';
import { wordIndir } from '../belge.js';

let el, son = null;
const DUR_KELIME = new Set(['bana', 'icin', 'bir', 'olan', 'ile', 'hazirla', 'hazirlar', 'misin', 'mısın', 'olustur', 'yap', 'yaz', 'lutfen', 'istiyorum', 'gerek', 'gerekli', 'ornegi', 'ornek', 'belge', 'belgesi', 'nasil', 'nedir', 'sinif', 'sinifi', 'ders', 'dersi']);
const toks = s => slug(s).split('-').filter(w => w.length > 2 && !DUR_KELIME.has(w));
// Derse bağlı belgeler ders seçilmeden hazırlanmaz
const DERSE_BAGLI = /z[üu]mre|ş[öo]k\b|şube öğretmen|plan|performans|proje ödev|\bbep\b|dyk|iyep|yazılı|sınav|kazanım|ölçme|ders/i;
const DERSSIZ = /rehberlik|nöbet|kulüp|veli toplant|dilekçe|izin|mesleki çalışma/i;
const dersGerekir = q => DERSE_BAGLI.test(q) && !DERSSIZ.test(q);
const kucuk = x => String(x).toLocaleLowerCase('tr');
function zumreSirasi(q) {
  if (!/z[üu]mre/i.test(q)) return '';
  const t = kucuk(q);
  const k = /sene başı|yıl başı|yılbaşı|\b1\.|birinci/.test(t) ? 'zumre_basi' : /dönem ortası|ikinci dönem|2\. dönem|dönem başı|ara zümre|\b2\.|ikinci/.test(t) ? 'zumre_ara' : /sonu|\b3\.|üçüncü/.test(t) ? 'zumre_sonu' : siradakiZumre();
  return ZUMRE_TOPLANTI[k].ad;
}
const BELGE_RE = /hazırla|oluştur|yaz\b|yazar mısın|dilekçe|tutanak|plan|rapor|form|belge|liste|çizelge|yazı|şablon|tablo|program/i;

function dizin() {
  const out = [];
  for (const d of store.list('belgeler')) out.push({ t: d.t || 'Belge', s: 'Hazırladığınız belge', h: '#sablonlar-' + d.sab, w: d });
  for (const s of SABLONLAR) if (!store.get('belgeler', docId(s.k))) out.push({ t: s.t, s: 'Şablon', h: '#sablonlar-' + s.k });
  for (const e of EVRAK) out.push({ t: e.t, s: 'Öğretmen dosyası', h: '#evrak-' + e.k.replace(/_/g, '-') });
  for (const [, t] of KULUP_BELGELERI) out.push({ t: 'Kulüp ' + t, s: 'Öğretmen dosyası > Kulüp', h: '#evrak-kulup' });
  for (const y of store.list('yillik')) out.push({ t: `${y.sinif}. sınıf ${y.ders} yıllık plan`, s: 'Yıllık plan', h: '#dersler-yillik' });
  for (const p of store.list('plans')) out.push({ t: `${p.sinif} ${p.ders || ''} günlük plan: ${p.konu || ''}`, s: fmtDate(p.date), h: '#arsiv-plan' });
  for (const x of store.list('exams')) out.push({ t: (x.title || 'Yazılı') + ' yazılı sınav', s: 'Yazılı', h: '#arsiv-yazili' });
  for (const g of store.list('games')) out.push({ t: (g.title || 'Oyun') + ' oyun', s: 'Tahta oyunu', h: '#arsiv-oyun' });
  return out;
}
export function ara(q) {
  const qt = toks(q); if (!qt.length) return [];
  const need = Math.max(1, Math.ceil(qt.length / 2));
  return dizin().map(x => {
    const xt = toks(x.t);
    const sc = qt.filter(w => xt.some(v => v.startsWith(w.slice(0, 5)) || w.startsWith(v.slice(0, 5)))).length;
    return { ...x, sc };
  }).filter(x => x.sc >= need).sort((a, b) => b.sc - a.sc).slice(0, 8);
}

export function render(root) {
  el = root;
  root.innerHTML = `<h2>Yapay zekâ</h2>
  <p class="muted">Uygulamanın dışında hazırlamanız istenen her belgeyi buradan isteyin: dilekçe, tutanak, rapor, plan, form, resmî yazı… Yazabilir ya da 🎤 ile söyleyebilirsiniz. BİLGE TÜRK önce kendi içindeki belgelere bakar; yoksa sizin için hazırlar. Öğrenci adı ve kişisel bilgi yazmayın.</p>
  <div class="card"><label class="f full">Ne hazırlayalım?<textarea id="aQ" rows="3" placeholder="Ör. Bilişim teknolojileri sınıfı için kullanım kuralları tutanağı hazırla"></textarea></label>
    <label class="f full">Ders <small class="muted">(zümre, ŞÖK, plan, sınav gibi derse bağlı belgelerde zorunlu)</small><select id="aDers"><option value="">Derse bağlı değil</option>${dersGruplari().map(g => `<option value="${esc(g.ders)}">${esc(g.ders)} (${g.duzeyler.join(', ')}. sınıf)</option>`).join('')}</select></label>
    <div class="row">${micButton('aQ')}<span class="grow"></span><button class="btn ghost" id="aAsk">Yalnızca soru sor</button><button class="btn red" id="aGo">Bul ya da hazırla</button></div></div>
  <div id="aOut" style="margin-top:14px"></div>
  <div class="sec"><h3>Önceki istekler</h3></div><ul class="list" id="aHist"></ul>`;
  $('#aGo').onclick = () => go(false);
  $('#aAsk').onclick = () => go('yanit');
  $('#aOut').addEventListener('click', onOut);
  $('#aHist').addEventListener('click', onOut);
  refresh();
}

export function refresh() {
  if (!$('#aHist')) return;
  const h = store.list('sohbet').sort((a, b) => (b.created || '').localeCompare(a.created || '')).slice(0, 20);
  $('#aHist').innerHTML = h.map(x => `<li class="item"><span class="t"><b>${esc(x.soru)}</b><small>${fmtDate((x.created || '').slice(0, 10) || new Date())} · ${x.belge ? 'Belge hazırlandı' : 'Yanıt'}</small></span>
    ${x.belge ? `<button class="btn ghost sm" data-w="${esc(x.belge)}">Word indir</button><a class="btn ghost sm" href="#sablonlar-${esc(x.belge)}">Aç</a>` : `<button class="btn ghost sm" data-y="${esc(x.id)}">Göster</button>`}</li>`).join('') || '<li class="muted">Henüz istek yok.</li>';
}

async function go(mod) {
  const q = $('#aQ').value.trim();
  if (!q) return toast('Ne istediğinizi yazın ya da söyleyin', 'err');
  son = q;
  const out = $('#aOut');
  if (mod !== 'yanit' && mod !== 'belge') {
    const bul = ara(q);
    if (bul.length) {
      out.innerHTML = `<div class="card"><h3>Uygulamada bulunanlar</h3><ul class="list">${bul.map(x => `<li class="item"><span class="t"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${x.w ? `<button class="btn ghost sm" data-w="${esc(x.w.sab)}">Word indir</button>` : ''}<a class="btn ghost sm" href="${x.h}">Aç</a></li>`).join('')}</ul>
        <div class="row" style="margin-top:10px"><span class="muted grow">Aradığınız bunlar değilse:</span><button class="btn red" data-yeni="belge">Yeni belge hazırla</button><button class="btn ghost" data-yeni="yanit">Yanıt olarak sor</button></div></div>`;
      return;
    }
  }
  if (!aiReady()) { out.innerHTML = '<p class="err">Yapay zekâ bu görünümde kapalı.</p>'; return; }
  const belge = mod === 'belge' || (mod !== 'yanit' && BELGE_RE.test(q));
  if (belge) {
    const gr = dersGruplari();
    let ders = $('#aDers')?.value || '';
    if (!ders) ders = gr.find(g => kucuk(q).includes(kucuk(g.ders).split(' ')[0]))?.ders || '';
    if (!ders && dersGerekir(q)) {
      const adli = DERS_CIZELGESI.find(d => kucuk(q).includes(kucuk(d.d).split(' ')[0]));
      if (adli) ders = adli.d;
    }
    if (!ders && dersGerekir(q)) {
      out.innerHTML = gr.length ? '<div class="note"><b>Önce dersi seçin.</b> Bu belge derse göre hazırlanır; ders seçilmezse dersinizin okutulmadığı sınıflardan söz eden hatalı bir belge çıkar. Yukarıdaki "Ders" listesinden seçip yeniden basın.</div>'
        : '<div class="note"><b>Önce derslerinizi girin.</b> Bu belge derse göre hazırlanır. <a href="#ayarlar">Ders programınızı girin</a> ya da ana sayfada "+ Ders ekle"yi kullanın.</div>';
      $('#aDers')?.focus();
      return;
    }
    const toplanti = zumreSirasi(q);
    out.innerHTML = `<div class="note">Uygulamada uygun belge bulunamadı. <b>${esc(q)}</b> hazırlanıyor; güncel mevzuat internetten aranıyor…</div>`;
    $('#aGo').disabled = true;
    try {
      const k = yeniK();
      const r = await belgeUret({ k, baslik: q.slice(0, 120), istek: `Öğretmenin isteği: "${q}". Bu isteğe uygun resmî belgeyi hazırla; başlığı kısa ve resmî olsun.`, ders, toplanti });
      await store.save('sohbet', uid('s'), { soru: q, belge: k, created: new Date().toISOString() });
      out.innerHTML = `<div class="ok-note"><b>${esc(r.t)}</b> hazır. Word olarak indirip sarı alanları doldurun.</div>
        <div class="row" style="margin-top:8px"><button class="btn red" data-w="${k}">Word indir</button><a class="btn ghost" href="#sablonlar-${k}">Önizle ve alanları doldur</a></div>`;
    } catch (e) { out.innerHTML = `<p class="err">${esc(aiError(e))}</p>`; }
    finally { $('#aGo') && ($('#aGo').disabled = false); }
    return;
  }
  out.innerHTML = '<div class="card"><div class="out" id="aAns"></div></div>';
  const r = await runAI($('#aAsk'), $('#aAns'), `Öğretmenin sorusu: "${q}". Branşı: ${S().brans || 'belirtilmedi'}. Güncel MEB mevzuatına ve resmî kaynaklara dayanarak kısa ve net yanıt ver; dayandığın mevzuat maddesini belirt. Belge gerekiyorsa sonunda "Bu belgeyi hazırlamamı isterseniz 'Yeni belge hazırla'ya basın" de.`, { search: true });
  if (r?.text) {
    await store.save('sohbet', uid('s'), { soru: q, yanit: r.text.slice(0, 20000), created: new Date().toISOString() });
    $('#aAns').insertAdjacentHTML('afterend', '<div class="row" style="margin-top:8px"><button class="btn ghost sm" data-yeni="belge">Bunu belge olarak hazırla</button></div>');
  }
}

async function onOut(e) {
  const b = e.target.closest('[data-w],[data-yeni],[data-y]'); if (!b) return;
  if (b.dataset.yeni) { if (son) $('#aQ').value = son; return go(b.dataset.yeni); }
  if (b.dataset.y) { const x = store.get('sohbet', b.dataset.y); if (x) { $('#aOut').innerHTML = `<div class="card"><h3>${esc(x.soru)}</h3><div class="out">${md(x.yanit || '')}</div></div>`; scrollTo(0, 0); } return; }
  const d = store.get('belgeler', docId(b.dataset.w));
  if (!d) return toast('Belge henüz yüklenmedi, birkaç saniye sonra deneyin', 'err');
  b.disabled = true;
  try { await wordIndir(d.t, d.b || [], { ...(S().alanlar || {}), ...(d.v || {}) }); } finally { b.disabled = false; }
}
