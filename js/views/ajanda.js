// Ajanda: haftalık görünüm; yazı, fotoğraf, ses ve video ile not; okul duyurusundan haftayı güncelleme
import { $, esc, ymd, parseYmd, addDays, monday, GUN, fmtDate, store, modal, toast, confirmBox, uid, cap,
  mediaButtons, bindMedia, mediaHTML, micButton, ask, aiError, aiReady, shrink, addToGoogleCalendar, S } from '../core.js';
import { KATEGORI, TAKVIM } from '../data.js';
import { gununDersleri, tatilMi } from '../okul.js';
import { ALARM_SECENEK, alarmAdi, alarmKaydedildi, takvimeEkle, izinDurumu, izinIste, ortam } from '../alarm.js';

let wk = monday(), el;
const KAT = Object.fromEntries(KATEGORI);

export function render(root, hash) {
  el = root;
  root.innerHTML = `
  <h2>Ajanda</h2>
  <p class="muted">Günlük ve haftalık işler. Yazarak, konuşarak, fotoğraf, ses ya da video ile ekleyin.</p>
  <div class="row" style="margin:12px 0">
    <button class="btn ghost sm" id="aPrev" aria-label="Önceki hafta">←</button>
    <b id="aTitle" class="grow" style="text-align:center"></b>
    <button class="btn ghost sm" id="aNext" aria-label="Sonraki hafta">→</button>
  </div>
  <div class="row" style="margin-bottom:12px">
    <button class="btn red" id="aAdd">＋ Yeni kayıt</button>
    <button class="btn ghost" id="aNews">Okuldan yeni bilgi gir</button>
    <button class="btn ghost" id="aPhoto">Defter sayfasından işle</button>
    <button class="btn ghost sm" id="aToday">Bu hafta</button>
  </div>
  <div id="aIzin"></div>
  <div class="week" id="aWeek"></div>
  <div class="sec"><h3>Bu haftanın açık işleri</h3></div>
  <ul class="list" id="aOpen"></ul>`;
  $('#aPrev').onclick = () => { wk = addDays(wk, -7); refresh(); };
  $('#aNext').onclick = () => { wk = addDays(wk, 7); refresh(); };
  $('#aToday').onclick = () => { wk = monday(); refresh(); };
  $('#aAdd').onclick = () => edit({ date: ymd() });
  $('#aNews').onclick = newsModal;
  $('#aPhoto').onclick = photoModal;
  root.addEventListener('click', onClick);
  refresh();
  izinSatiri();
  if (hash === 'ajanda-yeni') edit({ date: ymd() });
}

export function refresh() {
  if (!$('#aWeek')) return;
  const end = addDays(wk, 6), s = ymd(wk), e = ymd(end), today = ymd();
  $('#aTitle').textContent = `${fmtDate(wk)} – ${fmtDate(end)} ${end.getFullYear()}`;
  const items = store.list('agenda').filter(a => a.date >= s && a.date <= e);
  $('#aWeek').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = addDays(wk, i), ds = ymd(d);
    const evs = TAKVIM.filter(t => ds >= t.d && ds <= (t.e || t.d));
    const lessons = tatilMi(d) ? [] : gununDersleri(d);
    const list = items.filter(a => a.date === ds).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    return `<div class="day ${ds === today ? 'today' : ''}">
      <h4>${GUN[i]} <small class="muted">${fmtDate(d)}</small><button class="icon" data-add="${ds}" aria-label="${GUN[i]} için ekle">＋</button></h4>
      ${evs.map(t => `<div class="ev ${t.k === 'tatil' ? 'tatil' : ''}">${esc(t.t)}</div>`).join('')}
      ${lessons.length ? `<div class="muted" style="font-size:13px">${lessons.map(p => esc(p.bas + ' ' + p.sinif)).join(' · ')}</div>` : ''}
      ${list.map(row).join('') || '<span class="muted" style="font-size:14px">—</span>'}
    </div>`;
  }).join('');
  const open = items.filter(a => !a.done);
  $('#aOpen').innerHTML = open.length ? open.map(row).join('') : '<li class="muted">Açık iş yok.</li>';
}

async function izinSatiri() {
  const box = $('#aIzin'); if (!box) return;
  const iz = await izinDurumu();
  if (iz === 'granted' || ortam() === 'yok') { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="note" style="margin-bottom:10px">⏰ Alarm kurduğunuz işlerde telefonunuzun sizi uyarması için bildirim izni verin. <button class="btn ghost sm" id="aIz">Bildirim izni ver</button></div>`;
  $('#aIz').onclick = async () => { const r = await izinIste(); toast(r === 'granted' ? 'Bildirim izni verildi' : 'İzin verilmedi; telefon ayarlarından açabilirsiniz', r === 'granted' ? '' : 'err'); izinSatiri(); };
}

function row(a) {
  return `<div class="item ${a.done ? 'done' : ''}">
    <input type="checkbox" class="check" data-done="${esc(a.id)}" ${a.done ? 'checked' : ''} aria-label="Tamamlandı">
    <span class="t"><b>${a.acil && !a.done ? '<span class="tag acil">ACİL</span> ' : ''}${esc(a.title)}</b><small>${a.time ? esc(a.time) + ' · ' : ''}${a.alarm !== '' && a.alarm != null && !a.done ? '⏰ ' + esc(alarmAdi(a.alarm)) + ' · ' : ''}${esc(KAT[a.cat] || '')}${a.media?.length ? ' · ' + a.media.length + ' ek' : ''}</small>
    ${a.note ? `<small>${esc(a.note).slice(0, 140)}</small>` : ''}</span>
    <button class="icon" data-edit="${esc(a.id)}" aria-label="Düzenle">✎</button></div>`;
}

async function onClick(e) {
  const t = e.target;
  if (t.dataset.add) return edit({ date: t.dataset.add });
  if (t.dataset.edit) return edit(store.get('agenda', t.dataset.edit));
  if (t.dataset.done) { const a = store.get('agenda', t.dataset.done); if (a) await store.patch('agenda', a.id, { done: t.checked, doneAt: t.checked ? new Date().toISOString() : null }); }
}

export function edit(a = {}) {
  const media = [...(a.media || [])];
  const m = modal(a.id ? 'Kaydı düzenle' : 'Yeni ajanda kaydı', `
    <div class="form">
      <label class="f full">Başlık<input id="fT" value="${esc(a.title || '')}" placeholder="Ör. 6/B veli görüşmesi"></label>
      <label class="f">Tarih<input type="date" id="fD" value="${esc(a.date || ymd())}"></label>
      <label class="f">Saat<input type="time" id="fH" value="${esc(a.time || '')}"></label>
      <label class="f">Tür<select id="fC">${KATEGORI.map(([k, v]) => `<option value="${k}" ${a.cat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="f">Alarm<select id="fL">${ALARM_SECENEK.map(([k, v]) => `<option value="${k}" ${String(a.alarm ?? '') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="f full" style="flex-direction:row;align-items:center;gap:10px"><input type="checkbox" class="check" id="fA" ${a.acil ? 'checked' : ''}> <span><b>Acil</b> · ana ekranın en üstünde kırmızı "ACİL" işaretiyle görünür</span></label>
      <label class="f full">Not<textarea id="fN" placeholder="Ayrıntı, yapılacaklar…">${esc(a.note || '')}</textarea></label>
    </div>
    <div class="row">${micButton('fN')}</div>
    ${mediaButtons('am')}
    ${a.media?.length ? `<div class="medias">${mediaHTML(a.media)}</div>` : ''}
    <div class="row end">
      ${a.id ? `<button class="btn ghost" id="fDel">Sil</button>${a.alarm !== '' && a.alarm != null ? '<button class="btn ghost" id="fIcs">Telefon takvimine ekle</button>' : ''}<button class="btn ghost" id="fCal">Google Takvim'e ekle</button>` : ''}
      <button class="btn red" id="fSave">Kaydet</button>
    </div>`);
  bindMedia(m.el, 'am', media);
  // Acil işaretlenince alarm yoksa 1 gün önce kur
  m.el.querySelector('#fA').addEventListener('change', e => { const l = m.el.querySelector('#fL'); if (e.target.checked && !l.value) l.value = '1440'; });
  m.el.querySelector('#fIcs')?.addEventListener('click', () => takvimeEkle(a));
  m.el.querySelector('#fSave').onclick = async () => {
    const title = m.el.querySelector('#fT').value.trim() || (media.length ? 'Ek kayıt' : '');
    if (!title) return toast('Başlık yazın', 'err');
    const data = { title, date: m.el.querySelector('#fD').value, time: m.el.querySelector('#fH').value, cat: m.el.querySelector('#fC').value,
      note: m.el.querySelector('#fN').value, acil: m.el.querySelector('#fA').checked, alarm: m.el.querySelector('#fL').value, done: !!a.done, media: media.map(({ file, ...x }) => x), created: a.created || new Date().toISOString() };
    const id = await store.save('agenda', a.id, data); m.close(); toast('Kaydedildi');
    if (data.alarm !== '' && (data.alarm !== String(a.alarm ?? '') || data.date !== a.date || data.time !== a.time)) alarmKaydedildi({ ...data, id: a.id || id });
  };
  m.el.querySelector('#fDel')?.addEventListener('click', async () => { if (await confirmBox('Bu kayıt silinsin mi?')) { await store.del('agenda', a.id); m.close(); } });
  m.el.querySelector('#fCal')?.addEventListener('click', () => addToGoogleCalendar(a));
}

// Okuldan gelen yeni bilgi (duyuru, değişiklik) -> bu haftanın planını güncelle
function newsModal() {
  const media = [];
  const m = modal('Okuldan yeni bilgi', `
    <p class="muted">Duyuru, nöbet değişikliği, tören, toplantı, sınav tarihi… Yazın, söyleyin ya da fotoğrafını ekleyin. BİLGE TÜRK bu haftanın ajandasına ve ders planlarına etkisini çıkarır.</p>
    <textarea id="nT" placeholder="Ör. Perşembe 3. ders bayrak töreni provası, 6. sınıflar derse girmeyecek. Cuma 15:00 zümre toplantısı."></textarea>
    <div class="row">${micButton('nT')}</div>
    ${mediaButtons('nm')}
    <div class="row end"><button class="btn red" id="nGo">İncele ve öner</button></div>
    <div id="nOut"></div>`, { wide: true });
  bindMedia(m.el, 'nm', media);
  m.el.querySelector('#nGo').onclick = async ev => {
    if (!aiReady()) return toast('Yapay zekâ bu görünümde kapalı.', 'err');
    const text = m.el.querySelector('#nT').value.trim();
    const imgs = await Promise.all(media.filter(x => x.type === 'image' && x.file).map(x => shrink(x.file)));
    if (!text && !imgs.length) return toast('Bilgi yazın ya da fotoğraf ekleyin', 'err');
    const btn = ev.target; btn.disabled = true; btn.textContent = 'İnceleniyor…';
    const out = m.el.querySelector('#nOut'); out.innerHTML = '<p class="muted">Okunuyor…</p>';
    const prog = JSON.stringify(S().program || []);
    try {
      const r = await ask(`Bugün ${ymd()} (${GUN[(new Date().getDay() + 6) % 7]}). Bu haftanın Pazartesi'si ${ymd(monday())}.
Öğretmenin ders programı (g: 0=Pazartesi): ${prog}
Okuldan gelen yeni bilgi: """${text}"""${imgs.length ? ' (ekli fotoğraflardaki yazıları da oku)' : ''}
Görev: Bu bilgiden öğretmenin ajandasına eklenecek işleri ve ders planlarını etkileyen durumları çıkar.
Yalnızca şu JSON'u döndür: {"ozet":"tek cümle","isler":[{"title":"","date":"YYYY-MM-DD","time":"HH:MM veya boş","cat":"ders|evrak|toplanti|nobet|veli|yegitek|diger","note":""}],"dersEtkisi":[{"date":"YYYY-MM-DD","sinif":"","etki":"ör. ders yapılamayacak, plan kaydırılmalı"}]}`, { json: true, images: imgs });
      const isler = r?.isler || [];
      out.innerHTML = `<div class="ok-note">${esc(r?.ozet || '')}</div>
        <h4>Ajandaya eklenecekler</h4>
        <ul class="list">${isler.map((x, i) => `<li class="item"><input type="checkbox" class="check" checked data-i="${i}"><span class="t"><b>${esc(x.title)}</b><small>${esc(x.date)} ${esc(x.time || '')} · ${esc(KAT[x.cat] || '')}</small>${x.note ? `<small>${esc(x.note)}</small>` : ''}</span></li>`).join('') || '<li class="muted">İş bulunamadı.</li>'}</ul>
        ${(r?.dersEtkisi || []).length ? `<h4>Ders planlarına etkisi</h4><ul>${r.dersEtkisi.map(x => `<li>${esc(x.date)} ${esc(x.sinif)}: ${esc(x.etki)}</li>`).join('')}</ul>` : ''}
        <div class="row end"><button class="btn red" id="nAdd">Seçilenleri ekle</button></div>`;
      out.querySelector('#nAdd').onclick = async () => {
        const sel = [...out.querySelectorAll('[data-i]')].filter(c => c.checked).map(c => isler[+c.dataset.i]);
        const note = media.map(({ file, ...x }) => x);
        for (const x of sel) await store.save('agenda', uid('a'), { title: x.title, date: /^\d{4}-\d\d-\d\d$/.test(x.date) ? x.date : ymd(), time: /^\d\d:\d\d$/.test(x.time || '') ? x.time : '', cat: KAT[x.cat] ? x.cat : 'diger', note: x.note || '', done: false, media: note, created: new Date().toISOString(), kaynak: 'okul-bilgisi' });
        for (const x of r.dersEtkisi || []) {
          const p = store.list('plans').find(p => p.date === x.date && p.sinif === x.sinif);
          if (p) await store.patch('plans', p.id, { uyari: x.etki });
        }
        m.close(); toast(sel.length + ' kayıt eklendi');
      };
    } catch (e) { out.innerHTML = `<p class="err">${esc(aiError(e))}</p>`; }
    finally { btn.disabled = false; btn.textContent = 'İncele ve öner'; }
  };
}

// Kâğıt defter sayfası fotoğrafından iş listesi
function photoModal() {
  const media = [];
  const m = modal('Defter sayfasından işle', `
    <p class="muted">Haftalık defter sayfanızın fotoğrafını ekleyin. Üstü çizili maddeler tamamlandı sayılır. Ekleme yapmadan önce listeyi görürsünüz.</p>
    ${mediaButtons('pm')}
    <div class="row end"><button class="btn red" id="pGo">Oku</button></div><div id="pOut"></div>`, { wide: true });
  bindMedia(m.el, 'pm', media);
  m.el.querySelector('#pGo').onclick = async ev => {
    const imgs = await Promise.all(media.filter(x => x.type === 'image' && x.file).map(x => shrink(x.file)));
    if (!imgs.length) return toast('Önce fotoğraf ekleyin', 'err');
    const btn = ev.target; btn.disabled = true; btn.textContent = 'Okunuyor…';
    const out = m.el.querySelector('#pOut');
    try {
      const r = await ask(`Fotoğraftaki el yazısı haftalık iş listesini oku. Bu haftanın Pazartesi'si ${ymd(wk)}. Üstü çizili maddeler done:true. Gün belirtilmişse tarihe çevir, yoksa date boş bırak. Okuyamadığın kelimeye (?) koy.
Yalnızca JSON: {"isler":[{"title":"","date":"YYYY-MM-DD veya boş","time":"","cat":"ders|evrak|toplanti|nobet|veli|yegitek|diger","done":false}]}`, { json: true, images: imgs });
      const isler = r?.isler || [];
      out.innerHTML = `<ul class="list">${isler.map((x, i) => `<li class="item ${x.done ? 'done' : ''}"><input type="checkbox" class="check" checked data-i="${i}"><span class="t"><b>${esc(x.title)}</b><small>${esc(x.date || 'gün yok')} ${x.done ? '· tamamlanmış' : ''}</small></span></li>`).join('')}</ul>
        <div class="row end"><button class="btn red" id="pAdd">Seçilenleri ajandaya ekle</button></div>`;
      out.querySelector('#pAdd').onclick = async () => {
        const sel = [...out.querySelectorAll('[data-i]')].filter(c => c.checked).map(c => isler[+c.dataset.i]);
        for (const x of sel) await store.save('agenda', uid('a'), { title: x.title, date: /^\d{4}-\d\d-\d\d$/.test(x.date || '') ? x.date : ymd(wk), time: x.time || '', cat: KAT[x.cat] ? x.cat : 'diger', note: '', done: !!x.done, media: [], created: new Date().toISOString(), kaynak: 'defter' });
        m.close(); toast(sel.length + ' iş eklendi');
      };
    } catch (e) { out.innerHTML = `<p class="err">${esc(aiError(e))}</p>`; }
    finally { btn.disabled = false; btn.textContent = 'Oku'; }
  };
}
