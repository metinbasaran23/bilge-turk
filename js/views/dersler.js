// Dersler: günlük planlar (yapay zekâ ile), materyal, yıllık planlar
import { $, esc, ymd, parseYmd, addDays, monday, GUN, fmtDate, store, modal, toast, confirmBox, uid, S, md,
  ask, aiError, aiReady, runAI, download, docHTML, copyText, cap, mediaButtons, bindMedia, shrink, micButton, slug } from '../core.js';
import { gununDersleri, tatilMi, haftaSatiri, haftaNo, yillikFor, programSatiri } from '../okul.js';
import { DONEM1, DONEM2, TAKVIM } from '../data.js';
import { icerikOner } from '../icerik.js';

let el, day = ymd(), tab = 'gunluk';
export const prefill = { oyun: null };

export function render(root, hash) {
  el = root;
  tab = hash === 'dersler-yillik' ? 'yillik' : 'gunluk';
  root.innerHTML = `<h2>Dersler</h2>
  <div class="tabs"><button data-tab="gunluk">Günlük planlar</button><button data-tab="yillik">Yıllık planlar</button></div>
  <div id="dBody"></div>`;
  root.addEventListener('click', onClick);
  draw();
}
function draw() {
  el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const b = $('#dBody');
  if (tab === 'gunluk') {
    b.innerHTML = `<div class="row" style="margin-bottom:12px">
      <button class="btn ghost sm" data-day="-1" aria-label="Önceki gün">←</button>
      <input type="date" id="dDay" value="${day}" style="max-width:200px">
      <button class="btn ghost sm" data-day="1" aria-label="Sonraki gün">→</button>
      <b id="dDayName" class="grow"></b>
      <button class="btn red" id="dAll">Bu günün planlarını hazırla</button>
      <button class="btn ghost" id="dWeek">Haftanın tümünü hazırla</button>
      <button class="btn ghost" id="dExtra">＋ Ders ekle</button></div>
      <div id="dInfo"></div><div class="grid2" id="dList"></div>`;
    $('#dDay').onchange = e => { day = e.target.value || ymd(); refresh(); };
    $('#dAll').onclick = e => prepareDay(parseYmd(day), e.target);
    $('#dWeek').onclick = e => prepareWeek(e.target);
    $('#dExtra').onclick = extraLesson;
  } else {
    b.innerHTML = `<p class="muted">Yıllık planlar ana sayfada "bu haftanın öğrenme çıktısı" olarak görünür ve günlük planlar bunlara göre hazırlanır.</p>
      <div class="row" style="margin:10px 0"><button class="btn red" id="yNew">Yıllık plan oluştur</button><button class="btn ghost" id="yImp">Fotoğraf ya da dosyadan yükle</button></div>
      <div id="yList"></div>`;
    $('#yNew').onclick = newYillik;
    $('#yImp').onclick = importYillik;
  }
  refresh();
}

export function refresh() {
  if (tab === 'gunluk' && $('#dList')) {
    const d = parseYmd(day);
    $('#dDayName').textContent = `${fmtDate(d, true)}${haftaNo(d) ? ' · ' + haftaNo(d) + '. hafta' : ''}`;
    const tt = tatilMi(d);
    const extras = store.list('plans').filter(p => p.date === day && p.ekstra).map(p => ({ sinif: p.sinif, ders: p.ders, bas: p.bas || '', ekstra: true }));
    const lessons = [...(tt ? [] : gununDersleri(d)), ...extras];
    $('#dInfo').innerHTML = tt ? `<div class="note">${esc(tt.t)}: ders yok.</div>` : (!S().program?.length ? '<div class="note">Ders programınızı <a href="#ayarlar">Ayarlar</a>\'dan girin; günün dersleri burada otomatik listelenir. Şimdilik "＋ Ders ekle" ile ekleyebilirsiniz.</div>' : '');
    $('#dList').innerHTML = lessons.map(card).join('') || (tt ? '' : '<p class="muted">Bu gün için ders yok.</p>');
  }
  if (tab === 'yillik' && $('#yList')) {
    const ys = store.list('yillik');
    $('#yList').innerHTML = ys.length ? ys.map(y => {
      const r = haftaSatiri(y);
      return `<div class="card" style="margin-bottom:12px"><h3 class="row"><span class="grow">${esc(y.sinif)}. sınıf · ${esc(y.ders)}</span>
        <button class="btn ghost sm" data-yview="${esc(y.id)}">Tabloyu aç</button><button class="btn ghost sm" data-ydl="${esc(y.id)}">İndir</button><button class="icon" data-ydel="${esc(y.id)}" aria-label="Sil">🗑</button></h3>
        <p class="muted">${(y.weeks || []).length} hafta · haftalık ${esc(y.saat || '?')} saat${y.kaynak ? ' · ' + esc(y.kaynak) : ''}</p>
        ${r ? `<div class="kaz"><b>Bu hafta: ${esc(r.cikti || '')}</b><small>${esc(r.unite || '')} · ${esc(r.konu || '')}</small></div>` : ''}</div>`;
    }).join('') : '<p class="muted">Henüz yıllık plan yok.</p>';
  }
}

function planFor(l) { return store.list('plans').find(p => p.date === day && p.sinif === l.sinif && (p.ders || '') === (l.ders || '')); }

function card(l) {
  const p = planFor(l);
  const y = yillikFor(l.sinif, l.ders), r = y && haftaSatiri(y, parseYmd(day));
  return `<div class="card">
    <h3 class="row"><span class="grow">${esc(l.bas || '')} ${esc(l.sinif)} · ${esc(l.ders || '')}</span>${p ? '<span class="tag green">Plan hazır</span>' : '<span class="tag amber">Plan yok</span>'}</h3>
    ${r ? `<div class="kaz"><b>${esc(r.cikti || '')}</b><small>${esc(r.unite || '')} · ${esc(r.konu || '')}</small></div>` : '<p class="muted">Yıllık plan satırı yok: konu yapay zekâ tarafından programdan önerilir.</p>'}
    ${p?.uyari ? `<div class="note" style="margin-top:8px">Okul bilgisi: ${esc(p.uyari)}</div>` : ''}
    ${p ? `<details style="margin-top:10px"><summary><b>${esc(p.konu || 'Günlük plan')}</b></summary><div class="out">${md(p.body)}</div></details>
      ${p.materyal ? `<details><summary>Materyal ve etkinlikler</summary><div class="out">${md(p.materyal)}</div></details>` : ''}
      ${p.icerik ? `<details><summary>Önerilen videolar ve içerikler</summary><div class="out">${md(p.icerik)}</div></details>` : ''}
      ${p.sorular ? `<details><summary>Ders sonu soruları</summary><div class="out">${md(p.sorular)}</div></details>` : ''}
      <div class="row" style="margin-top:10px">
        <button class="btn ghost sm" data-mat="${esc(p.id)}">Materyal hazırla</button>
        <button class="btn ghost sm" data-vid="${esc(p.id)}">Video ve içerik öner</button>
        <button class="btn ghost sm" data-soru="${esc(p.id)}">Ders sonu soruları</button>
        <button class="btn ghost sm" data-oyun="${esc(p.id)}">Tahta oyunu</button>
        <button class="btn ghost sm" data-pedit="${esc(p.id)}">Düzenle</button>
        <button class="btn ghost sm" data-pdl="${esc(p.id)}">İndir</button>
        <button class="btn ghost sm" data-pmail="${esc(p.id)}">Gmail taslağı</button>
        <button class="btn ghost sm" data-pcopy="${esc(p.id)}">Kopyala</button>
        <button class="btn ghost sm" data-pre="${esc(l.sinif)}|${esc(l.ders || '')}|${esc(l.bas || '')}">Yeniden hazırla</button>
        <button class="icon" data-pdel="${esc(p.id)}" aria-label="Planı sil">🗑</button></div>`
      : `<div class="row" style="margin-top:10px"><button class="btn red sm" data-gen="${esc(l.sinif)}|${esc(l.ders || '')}|${esc(l.bas || '')}">Planı hazırla</button></div>`}
    <div class="out" id="o-${slug(l.sinif + l.ders)}"></div></div>`;
}

async function onClick(e) {
  const t = e.target.closest('button'); if (!t) return;
  const ds = t.dataset;
  if (ds.tab) { tab = ds.tab; history.replaceState(null, '', tab === 'yillik' ? '#dersler-yillik' : '#dersler'); return draw(); }
  if (ds.day) { const d = addDays(parseYmd(day), +ds.day); day = ymd(d); $('#dDay').value = day; return refresh(); }
  if (ds.gen || ds.pre) { const [sinif, ders, bas] = (ds.gen || ds.pre).split('|'); return genPlan(parseYmd(day), { sinif, ders, bas }, t, !!ds.pre); }
  const p = store.get('plans', ds.mat || ds.vid || ds.soru || ds.oyun || ds.pedit || ds.pdl || ds.pmail || ds.pcopy || ds.pdel);
  if (p) {
    if (ds.mat) return materyal(p, t);
    if (ds.vid) return videoOner(p, t);
    if (ds.soru) return dersSonu(p, t);
    if (ds.oyun) { prefill.oyun = { sinif: p.sinif, ders: p.ders, konu: p.konu }; location.hash = '#sorular-oyun'; return; }
    if (ds.pedit) return editPlan(p);
    if (ds.pdl) return download(`gunluk-plan-${p.date}-${slug(p.sinif)}.html`, docHTML(`Günlük Ders Planı — ${p.sinif} ${p.ders} — ${fmtDate(p.date, true)}`, md(p.body) + (p.materyal ? '<h2>Materyal</h2>' + md(p.materyal) : '') + (p.icerik ? '<h2>Önerilen videolar ve içerikler</h2>' + md(p.icerik) : '') + (p.sorular ? '<h2>Sorular</h2>' + md(p.sorular) : '')));
    if (ds.pmail) return mailDraft(p, t);
    if (ds.pcopy) return copyText(p.body + (p.materyal ? '\n\n' + p.materyal : ''));
    if (ds.pdel) { if (await confirmBox('Plan silinsin mi?')) await store.del('plans', p.id); return; }
  }
  if (ds.yview) return viewYillik(store.get('yillik', ds.yview));
  if (ds.ydl) { const y = store.get('yillik', ds.ydl); return download(`yillik-plan-${y.sinif}-${slug(y.ders)}.html`, docHTML(`${y.sinif}. Sınıf ${y.ders} Yıllık Planı (2026-2027)`, yTable(y))); }
  if (ds.ydel) { if (await confirmBox('Yıllık plan silinsin mi?')) await store.del('yillik', ds.ydel); }
}

// ---------- günlük plan üretimi ----------
const sure = () => +(S().dersSuresi || 40);

async function genPlan(d, l, btn, force) {
  if (!aiReady()) return toast('Yapay zekâ bu görünümde kapalı.', 'err');
  const date = ymd(d);
  const y = yillikFor(l.sinif, l.ders), r = y && haftaSatiri(y, d);
  const lvl = String(l.sinif).match(/\d+/)?.[0] || l.sinif;
  // aynı hafta aynı düzeydeki başka şubenin planı varsa onu uyarlayarak kullan
  const wkS = ymd(monday(d)), wkE = ymd(addDays(monday(d), 6));
  const twin = !force && store.list('plans').find(p => p.date >= wkS && p.date <= wkE && p.sinif !== l.sinif && String(p.sinif).match(/\d+/)?.[0] === lvl && (p.ders || '') === (l.ders || '') && p.body);
  if (twin) {
    await store.save('plans', uid('p'), { date, sinif: l.sinif, ders: l.ders, bas: l.bas || '', konu: twin.konu, body: twin.body.replaceAll(twin.sinif, l.sinif), materyal: twin.materyal || '', sorular: twin.sorular || '', ekstra: !!l.ekstra, kaynak: twin.sinif + ' planından', created: new Date().toISOString() });
    toast(`${twin.sinif} planı ${l.sinif} için uyarlandı`); return;
  }
  const out = el.querySelector(`#o-${slug(l.sinif + l.ders)}`) || document.createElement('div');
  const prev = store.list('plans').filter(p => p.sinif === l.sinif && p.date < date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const res = await runAI(btn, out, `${l.sinif} sınıfı ${l.ders || S().brans} dersi için ${fmtDate(d, true)} günü (${haftaNo(d)}. hafta) ${sure()} dakikalık günlük ders planı hazırla.
${programSatiri(l.ders || S().brans)}
${r ? `Yıllık plandaki bu haftanın satırı: Ünite/tema: ${r.unite}; Konu: ${r.konu}; Öğrenme çıktısı: ${r.cikti}.` : 'Yıllık plan satırı yok: Türkiye Yüzyılı Maarif Modeli öğretim programındaki bu haftaya uygun konuyu sen belirle ve belirttiğini yaz.'}
${prev ? `Bir önceki dersin konusu: ${prev.konu}.` : ''}
Bölümler (Markdown başlıklarıyla):
# Ders bilgileri (ders, sınıf, süre, ünite/tema, konu, öğrenme çıktıları ve süreç bileşenleri, beceriler, değerler)
# Hazırlık (dikkat çekme, ön bilgi yoklama) — dakika ver
# Etkinlikler — her biri dakikalı; Pardus ETAP tahtada nasıl yapılacağını yaz
# Materyaller ve bağlantılar — EBA, MEBİ (https://mebi.eba.gov.tr/), TYMM (https://tymm.meb.gov.tr), Canva, Padlet, Wordwall, LearningApps, PhET, Scratch gibi ÜCRETSİZ araçlardan konuya uygun olanlar; internet ya da hesap kısıtı olursa çevrimdışı alternatif
# Farklılaştırma (destek gereken ve ileri düzey öğrenciler, özel gereksinimli öğrenci uyarlaması)
# Ölçme ve değerlendirme (çıkış kartı, gözlem, kısa soru)
# Ödev / sonraki derse hazırlık
İlk satıra yalnızca konuyu yaz: "KONU: ..."`, { search: true });
  if (!res?.text) return;
  const konu = (res.text.match(/KONU:\s*(.+)/) || [])[1]?.trim() || r?.konu || 'Günlük plan';
  const body = res.text.replace(/^.*KONU:.*\n?/m, '').trim();
  const old = store.list('plans').find(p => p.date === date && p.sinif === l.sinif && (p.ders || '') === (l.ders || ''));
  await store.save('plans', old?.id || uid('p'), { date, sinif: l.sinif, ders: l.ders || '', bas: l.bas || '', konu, body, materyal: old?.materyal || '', sorular: old?.sorular || '', ekstra: !!l.ekstra, sources: (res.sources || []).slice(0, 8), created: new Date().toISOString() });
  out.innerHTML = '';
}

async function prepareDay(d, btn) {
  const lessons = tatilMi(d) ? [] : gununDersleri(d);
  if (!lessons.length) return toast('Bu gün için programda ders yok', 'err');
  const label = btn.textContent; btn.disabled = true;
  let i = 0;
  for (const l of lessons) {
    i++; btn.textContent = `${i}/${lessons.length} hazırlanıyor…`;
    const has = store.list('plans').find(p => p.date === ymd(d) && p.sinif === l.sinif && (p.ders || '') === (l.ders || ''));
    if (!has) await genPlan(d, l, null);
  }
  btn.disabled = false; btn.textContent = label; toast('Günün planları hazır');
}
async function prepareWeek(btn) {
  const m = monday(parseYmd(day));
  for (let i = 0; i < 5; i++) { const d = addDays(m, i); day = ymd(d); $('#dDay').value = day; refresh(); await prepareDay(d, btn); }
}

function extraLesson() {
  const m = modal('Ders ekle', `<div class="form"><label class="f">Sınıf/şube<input id="xS" placeholder="6/B"></label><label class="f">Ders<input id="xD" value="${esc(S().brans || '')}"></label><label class="f">Saat<input id="xB" type="time"></label></div>
    <div class="row end"><button class="btn red" id="xGo">Ekle ve plan hazırla</button></div>`);
  m.el.querySelector('#xGo').onclick = () => {
    const l = { sinif: m.el.querySelector('#xS').value.trim(), ders: m.el.querySelector('#xD').value.trim(), bas: m.el.querySelector('#xB').value, ekstra: true };
    if (!l.sinif) return toast('Sınıf yazın', 'err');
    m.close(); genPlan(parseYmd(day), l, null);
  };
}

function editPlan(p) {
  const m = modal('Planı düzenle', `<label class="f">Konu<input id="eK" value="${esc(p.konu || '')}"></label>
    <label class="f">Plan<textarea id="eB" style="min-height:340px">${esc(p.body)}</textarea></label><div class="row">${micButton('eB')}</div>
    <div class="row end"><button class="btn red" id="eS">Kaydet</button></div>`, { wide: true });
  m.el.querySelector('#eS').onclick = async () => { await store.patch('plans', p.id, { konu: m.el.querySelector('#eK').value, body: m.el.querySelector('#eB').value }); m.close(); toast('Kaydedildi'); };
}

async function materyal(p, btn) {
  const out = btn.closest('.card').querySelector('.out:last-child');
  const r = await runAI(btn, out, `${p.sinif} ${p.ders} dersi, konu: "${p.konu}". Günlük plan:\n${p.body.slice(0, 3500)}\n
Bu ders için uygulanacak materyalleri hazırla:
1. Öğrenci çalışma kâğıdı (yazdırılabilir, yönergeli, 1 sayfa)
2. Tahtada yapılacak 1 etkileşimli etkinlik (adım adım)
3. Konuya uygun ücretsiz uygulama/site bağlantıları (https, gerçek adres), her biri için ne yapılacağı; Canva şablonu ya da Padlet panosu için önerilen başlık ve yapı
4. İnternet veya hesap kısıtı varsa: çevrimdışı ya da Pardus'ta kurulu uygulamayla (LibreOffice, GIMP, Inkscape, Scratch) yapılabilecek alternatif
5. Öğrencilerin uygulayabileceği 2 örnek çalışma`, { search: true });
  if (r?.text) { await store.patch('plans', p.id, { materyal: r.text }); out.innerHTML = ''; toast('Materyal plana eklendi'); }
}

async function videoOner(p, btn) {
  const out = btn.closest('.card').querySelector('.out:last-child');
  const y = yillikFor(p.sinif, p.ders), r = y && haftaSatiri(y, parseYmd(p.date));
  const res = await icerikOner({ sinif: p.sinif, ders: p.ders, konu: p.konu, cikti: r?.cikti }, btn, out);
  if (res?.text) { await store.patch('plans', p.id, { icerik: res.text }); out.innerHTML = ''; toast('Öneriler plana eklendi'); }
}

async function dersSonu(p, btn) {
  const out = btn.closest('.card').querySelector('.out:last-child');
  const r = await runAI(btn, out, `${p.sinif} ${p.ders}, konu "${p.konu}". Ders sonu için 5 soru hazırla: 3 yeni nesil (bağlam/senaryo, görsel tarif, beceri temelli), 2 kısa cevaplı. MEB ölçme materyalleri ve LGS/yeni nesil soru tarzına uy. Her sorunun sonunda doğru cevap ve kısa açıklama, en sonda öğrenme çıktısıyla ilişkisini ver.`, { search: true });
  if (r?.text) { await store.patch('plans', p.id, { sorular: r.text }); await store.save('questions', uid('q'), { kind: 'bank', sinif: p.sinif, ders: p.ders, konu: p.konu, text: r.text, created: new Date().toISOString() }); out.innerHTML = ''; toast('Sorular plana ve soru bankasına eklendi'); }
}

async function mailDraft(p, btn) {
  if (!cap.mcp) return toast('Gmail bağlantısı bu görünümde yok.', 'err');
  btn.disabled = true;
  try {
    const r = await cap.mcp.callTool('Gmail', 'create_draft', { subject: `Günlük plan: ${p.sinif} ${p.ders} — ${fmtDate(p.date, true)}`, htmlBody: md(p.body) + (p.materyal ? '<h3>Materyal</h3>' + md(p.materyal) : '') });
    const url = r?.payload?.viewUrl;
    toast('Gmail taslağı oluşturuldu');
    if (url && /^https:\/\//.test(url)) btn.insertAdjacentHTML('afterend', ` <a class="btn ghost sm" href="${esc(url)}" target="_blank" rel="noopener">Taslağı aç</a>`);
  } catch (e) { toast('Taslak oluşturulamadı: ' + (e.message || e.code), 'err'); }
  finally { btn.disabled = false; }
}

// ---------- yıllık plan ----------
export function okulHaftalari() {
  const weeks = []; let n = 0;
  const big = TAKVIM.filter(t => t.k === 'tatil' && t.e && (parseYmd(t.e) - parseYmd(t.d)) >= 3 * 864e5);
  for (let w = parseYmd(DONEM1[0]); ymd(w) <= DONEM2[1]; w = addDays(w, 7)) {
    const s = ymd(w);
    if (s > DONEM1[1] && s < DONEM2[0]) continue;
    if (big.some(t => s >= t.d && s <= t.e)) continue;
    weeks.push({ hafta: ++n, bas: s, bit: ymd(addDays(w, 4)) });
  }
  return weeks;
}
function yTable(y) {
  return `<table class="stack"><thead><tr><th>Hafta</th><th>Tarih</th><th>Ünite/Tema</th><th>Konu</th><th>Öğrenme çıktısı</th><th>Saat</th></tr></thead><tbody>${(y.weeks || []).map(w => `<tr><td>${esc(w.hafta)}</td><td>${w.bas ? esc(fmtDate(w.bas)) : ''}</td><td>${esc(w.unite)}</td><td>${esc(w.konu)}</td><td>${esc(w.cikti)}</td><td>${esc(w.saat || y.saat || '')}</td></tr>`).join('')}</tbody></table>`;
}
function viewYillik(y) {
  const m = modal(`${y.sinif}. sınıf ${y.ders} yıllık planı`, `<div class="scroll">${yTable(y)}</div><p class="muted">Bir satırı düzeltmek için JSON düzenleyicisini kullanın ya da planı yeniden yükleyin.</p>
    <details><summary>Gelişmiş: satırları düzenle</summary><textarea id="yJ" style="min-height:300px;font-family:monospace;font-size:13px">${esc(JSON.stringify(y.weeks, null, 1))}</textarea><div class="row end"><button class="btn red" id="yS">Kaydet</button></div></details>`, { wide: true });
  m.el.querySelector('#yS').onclick = async () => { try { const w = JSON.parse(m.el.querySelector('#yJ').value); await store.patch('yillik', y.id, { weeks: w }); m.close(); toast('Kaydedildi'); } catch { toast('JSON hatalı', 'err'); } };
}

function yForm() {
  return `<div class="form"><label class="f">Sınıf düzeyi<select id="ySn">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => `<option ${i === 6 ? 'selected' : ''}>${i}</option>`).join('')}</select></label>
    <label class="f">Ders<input id="yDr" value="${esc(S().brans || '')}"></label><label class="f">Haftalık saat<input id="ySa" type="number" min="1" max="10" value="2"></label></div>`;
}
const yRead = m => ({ sinif: m.el.querySelector('#ySn').value, ders: m.el.querySelector('#yDr').value.trim(), saat: +m.el.querySelector('#ySa').value || 2 });

function newYillik() {
  const m = modal('Yıllık plan oluştur', `${yForm()}<p class="muted">Türkiye Yüzyılı Maarif Modeli öğretim programına ve 2026-2027 takvimine göre (tatil haftaları çıkarılmış ${okulHaftalari().length} hafta) hazırlanır. Kontrol edip düzeltmeniz önerilir.</p>
    <div class="row end"><button class="btn red" id="yGo">Oluştur</button></div><div id="yOut"></div>`, { wide: true });
  m.el.querySelector('#yGo').onclick = async ev => {
    const f = yRead(m); if (!f.ders) return toast('Ders adı yazın', 'err');
    const btn = ev.target; btn.disabled = true; btn.textContent = 'Program inceleniyor…';
    const out = m.el.querySelector('#yOut'); out.innerHTML = '<p class="muted">Bu işlem 1-2 dakika sürebilir.</p>';
    const weeks = okulHaftalari();
    try {
      const r = await ask(`${f.sinif}. sınıf ${f.ders} dersi için 2026-2027 yıllık planı hazırla. Haftalık ${f.saat} ders saati. Türkiye Yüzyılı Maarif Modeli güncel öğretim programını esas al. ${programSatiri(f.ders)} ünite/tema sırası ve öğrenme çıktısı kodlarını programdaki gibi yaz.
Okul haftaları (tatiller çıkarılmış): ${JSON.stringify(weeks.map(w => [w.hafta, w.bas]))}
Önemli günler ve haftalar ile ilgili haftalara kısa not eklenebilir. Dönem sonlarına tekrar/değerlendirme haftası koy.
Yalnızca JSON döndür: {"kaynak":"kullandığın programın adı ve yılı","weeks":[{"hafta":1,"unite":"","konu":"","cikti":"öğrenme çıktısı kodu ve metni","not":""}]} — her okul haftası için bir satır.`, { json: true, search: true, tier: 'complex' });
      const rows = (r?.weeks || []).map(x => { const w = weeks.find(k => k.hafta === +x.hafta) || {}; return { hafta: +x.hafta, bas: w.bas || '', bit: w.bit || '', unite: x.unite || '', konu: x.konu || '', cikti: x.cikti || '', not: x.not || '' }; });
      if (!rows.length) throw { message: 'Boş yanıt' };
      await store.save('yillik', `${f.sinif}-${slug(f.ders)}`, { ...f, weeks: rows, kaynak: r.kaynak || 'Yapay zekâ taslağı', created: new Date().toISOString() });
      m.close(); toast('Yıllık plan oluşturuldu');
    } catch (e) { out.innerHTML = `<p class="err">${esc(aiError(e))}</p>`; }
    finally { btn.disabled = false; btn.textContent = 'Oluştur'; }
  };
}

function importYillik() {
  const media = [];
  const m = modal('Yıllık planı yükle', `${yForm()}<p class="muted">İdarenin ya da zümrenin onayladığı yıllık planın fotoğraflarını (birden çok sayfa olabilir) ya da metin dosyasını ekleyin. Satırlar okunup okul haftalarına yerleştirilir.</p>
    ${mediaButtons('ym')}<label class="f">ya da metni yapıştırın<textarea id="yTx"></textarea></label>
    <div class="row end"><button class="btn red" id="yGo">Oku ve kaydet</button></div><div id="yOut"></div>`, { wide: true });
  bindMedia(m.el, 'ym', media);
  m.el.querySelector('#yGo').onclick = async ev => {
    const f = yRead(m);
    const imgs = await Promise.all(media.filter(x => x.type === 'image' && x.file).map(x => shrink(x.file, 2000)));
    let text = m.el.querySelector('#yTx').value;
    for (const x of media.filter(x => x.file && /text|csv|markdown/.test(x.file.type))) text += '\n' + await x.file.text();
    if (!imgs.length && !text.trim()) return toast('Fotoğraf, dosya ya da metin ekleyin', 'err');
    const btn = ev.target; btn.disabled = true; btn.textContent = 'Okunuyor…';
    const out = m.el.querySelector('#yOut'); out.innerHTML = '<p class="muted">Okunuyor…</p>';
    const weeks = okulHaftalari();
    try {
      const r = await ask(`Ekteki ${f.sinif}. sınıf ${f.ders} yıllık planını satır satır oku${text.trim() ? ' (metin: """' + text.slice(0, 20000) + '""")' : ''}. Hiçbir satırı uydurma, olduğu gibi aktar.
2026-2027 okul haftaları: ${JSON.stringify(weeks.map(w => [w.hafta, w.bas]))}. Planın hafta numaralarını/tarihlerini bu listedeki haftalarla eşleştir.
Yalnızca JSON: {"weeks":[{"hafta":1,"unite":"","konu":"","cikti":"","not":""}]}`, { json: true, images: imgs, tier: 'complex' });
      const rows = (r?.weeks || []).map(x => { const w = weeks.find(k => k.hafta === +x.hafta) || {}; return { hafta: +x.hafta, bas: w.bas || '', bit: w.bit || '', unite: x.unite || '', konu: x.konu || '', cikti: x.cikti || '', not: x.not || '' }; });
      if (!rows.length) throw { message: 'Satır okunamadı' };
      await store.save('yillik', `${f.sinif}-${slug(f.ders)}`, { ...f, weeks: rows, kaynak: 'Yüklenen plandan', media: media.map(({ file, ...x }) => x), created: new Date().toISOString() });
      await store.save('evrak', 'yillik', { durum: 'yuklendi', ...(store.get('evrak', 'yillik') ? { media: [...(store.get('evrak', 'yillik').media || []), ...media.map(({ file, ...x }) => x)] } : { media: media.map(({ file, ...x }) => x) }) });
      m.close(); toast(rows.length + ' hafta okundu ve kaydedildi');
    } catch (e) { out.innerHTML = `<p class="err">${esc(aiError(e))}</p>`; }
    finally { btn.disabled = false; btn.textContent = 'Oku ve kaydet'; }
  };
}
