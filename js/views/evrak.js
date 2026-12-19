// Öğretmen dosyası: BİLGE TÜRK her evrakı yıl/dönem başı ve sonunda Word belgesi olarak kendisi hazırlar.
// Öğretmen isterse kendi gündem maddelerini ya da şablonunu (fotoğraf/belge) yükler; belge onlara göre dolar.
// Öğretmenden yalnızca okul/ilçeye özel, internette bulunmayan belgeler istenir.
import { $, esc, fmtDate, store, modal, toast, S, ask, aiError, aiReady, mediaButtons, bindMedia, mediaHTML, micButton, shrink, blobOf } from '../core.js';
import { EVRAK, DONEM_ADI, YIL, IZLEME_ALANLARI, IZLEME_KILAVUZU, KULUPLER_ZORUNLU, KULUPLER_DIGER, KULUP_BELGELERI } from '../data.js';
import { SABLONLAR } from '../sablonlar.js';
import { bekleyenEvrak } from '../okul.js';
import { belgeUret, docId } from '../uret.js';
import { wordIndir, htmlBelge } from '../belge.js';

let el, calisiyor = false;
const DUR = { eksik: ['Hazırlanmadı', 'amber'], hazir: ['Hazırlandı, alanları doldurun', 'blue'], yuklendi: ['Yüklendi', 'blue'], tamam: ['Tamam', 'green'], yok: ['Gerekmiyor', ''] };
const bk = ev => 'e-' + ev.k.replace(/_/g, '-');
const belgeOf = k => store.get('belgeler', docId(k));
const uretilir = ev => ev.ai && !ev.kulup && ev.k !== 'yillik';
const word = d => wordIndir(d.t, d.b || [], { ...(S().alanlar || {}), ...(d.v || {}) });

export function render(root, hash) {
  el = root;
  root.innerHTML = `<h2>Öğretmen dosyası</h2>
  <p class="muted">${YIL} yılında dosyanızda bulunması gereken evraklar. BİLGE TÜRK bunları güncel mevzuata ve sizin örneklerinize göre <b>Word belgesi olarak kendisi hazırlar</b>; siz indirip yalnızca sarı işaretli alanları (okul adı, imza, tarih gibi) doldurursunuz. Sizden yalnızca okula ya da ilçeye özel belgeler istenir.</p>
  <div id="eWant"></div>
  <div id="eRun"></div>
  <div class="row" style="margin:12px 0"><button class="btn ghost" id="eMuf">Müfettiş geliyor: kontrol listesi</button><a class="btn ghost" href="#sablonlar">Şablonlar ve hazır belgeler</a><a class="btn ghost" href="https://tkb.meb.gov.tr" target="_blank" rel="noopener">Teftiş Kurulu ↗</a></div>
  <div id="eList"></div>`;
  root.addEventListener('click', onClick);
  $('#eMuf').onclick = mufettis;
  refresh();
  const k = (hash || '').slice(6).replace(/-/g, '_');
  const it = EVRAK.find(e => e.k === k);
  if (it) open(it);
}

function hazirlanacaklar() {
  const lim = new Date(); lim.setDate(lim.getDate() + 21);
  const L = lim.toISOString().slice(0, 10);
  const st = Object.fromEntries(store.list('evrak').map(e => [e.id, e]));
  return EVRAK.filter(e => uretilir(e) && e.s && e.s <= L && !belgeOf(bk(e)) && !['tamam', 'yok'].includes(st[e.k]?.durum));
}

export function refresh() {
  if (!$('#eList')) return;
  const st = Object.fromEntries(store.list('evrak').map(e => [e.id, e]));
  const ist = bekleyenEvrak().filter(e => e.ist);
  const haz = hazirlanacaklar();
  $('#eWant').innerHTML = (ist.length ? `<div class="note"><b>Sizden istenenler (${ist.length})</b>: ${ist.map(e => `<a href="#evrak-${e.k.replace(/_/g, '-')}" data-open="${e.k}">${esc(e.t)}</a>${e.gecti ? ' (süresi geçti)' : ''}`).join(', ')}. Bunlar okulunuza özel olduğu için internette bulunamaz; fotoğrafını ya da dosyasını yükleyin.</div>` : '')
    + (haz.length && !calisiyor ? `<div class="card" style="margin-top:10px"><h3>Hazırlanacak ${haz.length} belge</h3><p class="muted">${haz.map(e => esc(e.t)).join(', ')}</p><button class="btn red" id="eAll">Hepsini şimdi hazırla</button> <span class="muted">Her belge yaklaşık bir dakika sürer; sayfayı açık tutun.</span></div>` : '')
    || '<div class="ok-note">Bekleyen evrak yok.</div>';
  $('#eAll')?.addEventListener('click', () => hepsi(haz));
  const groups = ['eylul', 'ekim', 'subat', 'haziran', 'surekli'];
  $('#eList').innerHTML = groups.map(g => {
    const items = EVRAK.filter(e => e.z[0] === g);
    return `<div class="sec"><h3>${DONEM_ADI[g]}</h3></div><ul class="list">${items.map(e => {
      const s = st[e.k] || {}, d = belgeOf(bk(e));
      const durum = s.durum || (d ? 'hazir' : 'eksik'), tag = DUR[durum] || DUR.eksik;
      const kul = e.kulup ? store.list('belgeler').filter(x => x.sab?.startsWith('e-kulup-')).length : 0;
      const act = uretilir(e)
        ? (d ? `<button class="btn ghost sm" data-word="${bk(e)}">Word indir</button><a class="btn ghost sm" href="#sablonlar-${bk(e)}">Doldur</a>` : `<button class="btn red sm" data-gen="${e.k}">Hazırla</button>`)
        : e.k === 'yillik' ? '<a class="btn ghost sm" href="#dersler-yillik">Yıllık planlar</a>' : '';
      return `<li class="item"><span class="t"><b>${esc(e.t)}</b><small>${e.s ? 'Son tarih ' + fmtDate(e.s) + ' · ' : ''}${e.ist ? 'Sizden istenir · ' : uretilir(e) || e.kulup ? 'Uygulama hazırlar · ' : ''}${esc(e.d)}</small>
        ${s.media?.length ? `<small>${s.media.length} dosya yüklü</small>` : ''}${kul ? `<small>${kul} kulüp belgesi hazır</small>` : ''}</span>
        <span class="tag ${tag[1]}">${tag[0]}</span>${act}<button class="btn ghost sm" data-open="${e.k}">Aç</button></li>`;
    }).join('')}</ul>`;
  }).join('');
}

async function onClick(e) {
  const b = e.target.closest('[data-open],[data-gen],[data-word]'); if (!b) return;
  e.preventDefault();
  if (b.dataset.word) { const d = belgeOf(b.dataset.word); if (d) { b.disabled = true; try { await word(d); } finally { b.disabled = false; } } return; }
  if (b.dataset.gen) { const ev = EVRAK.find(x => x.k === b.dataset.gen); if (await hazirla(ev, b)) sonuc(ev); return; }
  open(EVRAK.find(x => x.k === b.dataset.open));
}

// Hazırlanan belge: önizleme, tek dokunuşla Word
function sonuc(ev) {
  const d = belgeOf(bk(ev)); if (!d) return;
  const v = { ...(S().alanlar || {}), ...(d.v || {}) };
  const m = modal(d.t, `<div class="row"><button class="btn red" id="sW">Word olarak indir</button><a class="btn ghost" href="#sablonlar-${bk(ev)}">Sarı alanları burada doldur</a></div>
    <div class="belge" style="margin-top:10px">${htmlBelge(d.b || [], v)}</div>`, { wide: true });
  m.el.querySelector('#sW').onclick = async e => { e.target.disabled = true; try { await word(d); } finally { e.target.disabled = false; } };
  m.el.querySelector('a')?.addEventListener('click', () => m.close());
}

// Bir evrakı hazırla: örnek şablon + (varsa) öğretmenin maddeleri ve fotoğrafları
async function hazirla(ev, btn, ek = {}) {
  if (!aiReady()) { toast('Yapay zekâ bu görünümde kapalı.', 'err'); return null; }
  const cur = store.get('evrak', ev.k) || {};
  const maddeler = ek.maddeler ?? cur.maddeler ?? '';
  const imgs = [];
  for (const x of (ek.kaynak ?? cur.kaynak ?? []).filter(x => x.type === 'image')) { try { imgs.push(await shrink(x.file || await blobOf(x), 2000)); } catch {} }
  const lbl = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = 'Hazırlanıyor…'; }
  try {
    const r = await belgeUret({ k: bk(ev), baslik: ev.t, istek: ev.g || ev.d, taban: SABLONLAR.find(s => s.k === ev.sab)?.b, maddeler, images: imgs, evrak: ev.k });
    await store.patch('evrak', ev.k, { durum: 'hazir', yil: YIL });
    toast(`${ev.t} hazır. Word olarak indirip sarı alanları doldurun.`);
    return r;
  } catch (err) { toast(aiError(err), 'err'); return null; }
  finally { if (btn) { btn.disabled = false; btn.textContent = lbl; } }
}

async function hepsi(list) {
  if (calisiyor) return;
  calisiyor = true; refresh();
  const box = $('#eRun');
  let ok = 0;
  for (const [i, ev] of list.entries()) {
    if (box) box.innerHTML = `<div class="note">Hazırlanıyor ${i + 1} / ${list.length}: <b>${esc(ev.t)}</b>…</div>`;
    if (await hazirla(ev, null)) ok++;
  }
  calisiyor = false;
  if ($('#eRun')) $('#eRun').innerHTML = `<div class="ok-note">${ok} / ${list.length} belge hazırlandı. Şablonlar sayfasında ya da listede "Word indir" ile alabilirsiniz.</div>`;
  refresh();
}

function open(ev) {
  if (!ev) return;
  const cur = store.get('evrak', ev.k) || {};
  const media = [...(cur.media || [])], kaynak = [...(cur.kaynak || [])];
  const d = belgeOf(bk(ev));
  const link = ev.k === 'yillik' ? '<a class="btn ghost sm" href="#dersler-yillik">Yıllık planlara git</a>' : ev.k === 'program' ? '<a class="btn ghost sm" href="#ayarlar">Ders programı</a>' : ev.k === 'olcme' ? '<a class="btn ghost sm" href="#sorular-yazili">Yazılılar</a>' : ev.k === 'gunluk' ? '<a class="btn ghost sm" href="#dersler">Günlük planlar</a>' : '';
  const belgeHTML = uretilir(ev) ? `
    <h4>Belge</h4>
    ${d ? `<div class="ok-note">Hazır: <b>${esc(d.t)}</b><br><small class="muted">${esc(d.kaynak || '')}</small></div>
      <div class="row"><button class="btn red" id="vWord">Word indir</button><a class="btn ghost" href="#sablonlar-${bk(ev)}">Önizle ve alanları doldur</a><button class="btn ghost" id="vGen">Yeniden hazırla</button></div>`
      : `<p>BİLGE TÜRK bu belgeyi ${ev.sab ? 'sizin yüklediğiniz örneği temel alarak, ' : ''}güncel mevzuata göre hazırlar.</p><div class="row"><button class="btn red" id="vGen">Belgeyi hazırla</button></div>`}
    <details ${cur.maddeler || kaynak.length ? 'open' : ''} style="margin-top:12px"><summary><b>Kendi gündem maddelerimi ya da şablonumu kullanmak istiyorum</b></summary>
      <p class="muted">Hazırlanan belgeyi beğenmezseniz kendi gündem maddelerinizin ya da okulunuzun formunun fotoğrafını çekin veya dosyasını yükleyin, isterseniz maddeleri yazın. Sonra "${d ? 'Yeniden hazırla' : 'Belgeyi hazırla'}"ya basın: belge bu maddelere ve biçime göre doldurulur. Siz yine yalnızca kendi alanlarınızı doldurursunuz.</p>
      ${kaynak.length ? `<div class="medias">${mediaHTML(kaynak)}</div>` : ''}
      ${mediaButtons('vk')}
      <textarea id="vI" placeholder="1. Açılış ve yoklama&#10;2. …">${esc(cur.maddeler || '')}</textarea>
      <div class="row">${micButton('vI')}<button class="btn ghost sm" id="vRead">Fotoğraftaki maddeleri yazıya dök</button></div>
    </details>` : '';
  const kulupHTML = ev.kulup ? kulupBolum(cur) : '';
  const m = modal(ev.t, `
    <p class="muted">${esc(ev.d)}${ev.s ? ' Son tarih: ' + fmtDate(ev.s, true) + '.' : ''}</p>
    <div class="row"><label class="f" style="flex-direction:row;align-items:center;gap:8px">Durum <select id="vD">${Object.entries(DUR).map(([k, v]) => `<option value="${k}" ${(cur.durum || (d ? 'hazir' : 'eksik')) === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>${link}</div>
    ${belgeHTML}${kulupHTML}
    <h4>${ev.ist ? 'Belgeyi yükleyin' : 'İmzalı ya da son hâlini saklamak için yükleyin (isteğe bağlı)'}</h4>
    ${cur.media?.length ? `<div class="medias">${mediaHTML(cur.media)}</div>` : ''}
    ${mediaButtons('vm')}
    <div class="row end"><button class="btn red" id="vSave">Kaydet</button></div>`, { wide: true });
  bindMedia(m.el, 'vm', media, () => { const s = m.el.querySelector('#vD'); if (s.value === 'eksik') s.value = 'yuklendi'; });
  if (uretilir(ev)) bindMedia(m.el, 'vk', kaynak);
  const vals = () => ({ durum: m.el.querySelector('#vD').value, media: media.map(({ file, ...x }) => x), kaynak: kaynak.map(({ file, ...x }) => x), maddeler: m.el.querySelector('#vI')?.value ?? cur.maddeler ?? '', yil: YIL, ...(ev.kulup ? { kulupAdi: m.el.querySelector('#vK')?.value.trim() || cur.kulupAdi || '' } : {}) });
  const save = () => store.patch('evrak', ev.k, vals());
  m.el.querySelector('#vSave').onclick = async () => { await save(); m.close(); toast('Kaydedildi'); };
  m.el.querySelector('#vWord')?.addEventListener('click', async e => { e.target.disabled = true; try { await word(belgeOf(bk(ev))); } finally { e.target.disabled = false; } });
  m.el.querySelector('#vGen')?.addEventListener('click', async e => {
    await save();
    const r = await hazirla(ev, e.target, { maddeler: m.el.querySelector('#vI')?.value || '', kaynak });
    if (r) { m.close(); open(ev); }
  });
  m.el.querySelector('#vRead')?.addEventListener('click', async e => {
    if (!aiReady()) return toast('Yapay zekâ bu görünümde kapalı.', 'err');
    const imgs = [];
    for (const x of kaynak.filter(x => x.type === 'image')) { try { imgs.push(await shrink(x.file || await blobOf(x), 2000)); } catch {} }
    if (!imgs.length) return toast('Önce fotoğraf yükleyin', 'err');
    const b = e.target; b.disabled = true; b.textContent = 'Okunuyor…';
    try {
      const r = await ask(`Fotoğraf(lar)daki "${ev.t}" ile ilgili gündem maddelerini ve notları oku. Numaralı liste olarak, hiçbir şey uydurmadan aktar. Okunamayan yere (?) koy. Kişi adlarını ve imzaları aktarma. Yalnızca listeyi döndür.`, { images: imgs });
      const ta = m.el.querySelector('#vI'); ta.value = (ta.value ? ta.value + '\n' : '') + r.text.trim();
      toast('Maddeler okundu; kontrol edip "Belgeyi hazırla"ya basın');
    } catch (err) { toast(aiError(err), 'err'); }
    finally { b.disabled = false; b.textContent = 'Fotoğraftaki maddeleri yazıya dök'; }
  });
  if (ev.kulup) bindKulup(m, ev, save);
}

// ---------- kulüp dosyası ----------
function kulupBolum(cur) {
  const hazir = KULUP_BELGELERI.map(([k, t]) => [k, t, belgeOf('e-kulup-' + k)]);
  return `<h4>Kulüp dosyası</h4>
    <p class="muted">Ekim 2026'da yayımlanan TYMM Sosyal Etkinlikler Politika Belgesi'yle 48 kulüp belirlendi; ${KULUPLER_ZORUNLU.length} tanesi her okulda zorunlu. Belgeler güncel yönetmelik ve resmî yazılara göre, internette aranarak hazırlanır.</p>
    <label class="f">Danışmanı olduğunuz kulüp<input id="vK" list="kulupList" value="${esc(cur.kulupAdi || '')}" placeholder="Ör. Siberay Kulübü"></label>
    <datalist id="kulupList">${[...KULUPLER_ZORUNLU.map(k => k + ' (zorunlu)'), ...KULUPLER_DIGER].map(k => `<option value="${esc(k.replace(' (zorunlu)', ''))}">${esc(k)}</option>`).join('')}</datalist>
    <ul class="list" style="margin-top:8px">${hazir.map(([k, t, d]) => `<li class="item"><input type="checkbox" class="check" data-kb="${k}" ${d ? '' : 'checked'} aria-label="${esc(t)}"><span class="t"><b>${esc(t)}</b><small>${d ? 'Hazır' : 'Hazırlanmadı'}</small></span>${d ? `<button class="btn ghost sm" data-kw="${k}">Word indir</button><a class="btn ghost sm" href="#sablonlar-e-kulup-${k}">Doldur</a>` : ''}</li>`).join('')}</ul>
    <div class="row"><button class="btn red" id="vKGen">Seçilenleri hazırla</button><span class="muted" id="vKSt"></span></div>`;
}
function bindKulup(m, ev, save) {
  m.el.addEventListener('click', async e => {
    const w = e.target.closest('[data-kw]'); if (!w) return;
    w.disabled = true; try { await word(belgeOf('e-kulup-' + w.dataset.kw)); } finally { w.disabled = false; }
  });
  m.el.querySelector('#vKGen').onclick = async e => {
    const ad = m.el.querySelector('#vK').value.trim();
    if (!ad) return toast('Önce kulübün adını yazın', 'err');
    if (!aiReady()) return toast('Yapay zekâ bu görünümde kapalı.', 'err');
    const sec = [...m.el.querySelectorAll('[data-kb]')].filter(c => c.checked).map(c => KULUP_BELGELERI.find(x => x[0] === c.dataset.kb));
    if (!sec.length) return toast('Hazırlanacak belgeyi işaretleyin', 'err');
    await save();
    const b = e.target; b.disabled = true;
    let ok = 0;
    for (const [i, [k, t, g]] of sec.entries()) {
      m.el.querySelector('#vKSt').textContent = `${i + 1} / ${sec.length}: ${t}…`;
      try { await belgeUret({ k: 'e-kulup-' + k, baslik: `${ad} — ${t}`, istek: `${g} Kulüp: ${ad}. Kulübün güncel amaçlarını ve etkinlik örneklerini MEB TYMM Sosyal Etkinlikler Politika Belgesi (2026) ve Eğitim Kurumları Sosyal Etkinlikler Yönetmeliği ile uygulama kılavuzundan ara.`, evrak: 'kulup' }); ok++; }
      catch (err) { toast(t + ': ' + aiError(err), 'err'); }
    }
    b.disabled = false;
    if (ok) await store.patch('evrak', 'kulup', { durum: 'hazir', kulupAdi: ad, yil: YIL });
    toast(`${ok} kulüp belgesi hazır`);
    m.close(); open(ev);
  };
}

function mufettis() {
  const st = Object.fromEntries(store.list('evrak').map(e => [e.id, e]));
  const rows = EVRAK.map(e => ({ e, d: st[e.k]?.durum || (belgeOf(bk(e)) ? 'hazir' : 'eksik') })).filter(x => x.d !== 'yok');
  const ok = rows.filter(x => x.d === 'tamam').length;
  const plans = store.list('plans').length, exams = store.list('exams').length, ys = store.list('yillik').length;
  const durum = k => st[k]?.durum || (belgeOf('e-' + k.replace(/_/g, '-')) ? 'hazir' : 'eksik');
  modal('Müfettiş geliyor', `<p><b>${ok} / ${rows.length}</b> evrak tamam · ${ys} yıllık plan · ${plans} günlük plan · ${exams} yazılı arşivde.</p>
    <p class="muted">MEB Teftiş Kurulu'nun <a href="${IZLEME_KILAVUZU}" target="_blank" rel="noopener">Öğretmen İzleme ve Değerlendirme Kılavuzu (2025)</a> öğretmeni 8 alanda izler. Müfettiş ders gözlemi yapar, EK-1 formunu doldurur, son görüşmede güçlü yönleri ve gelişim alanlarını konuşur; gerekirse mesleki gelişim planı hazırlanır. Kanıt olarak en çok yıllık plan, ona uygun ders planları, ölçme araçları ve öğrenme kanıtları istenir. Tematik denetimde yalnızca konuyla ilgili belgeler incelenir.</p>
    <ul class="list">${IZLEME_ALANLARI.map(([a, d, ks]) => {
      const hazir = ks.filter(k => ['tamam', 'yuklendi', 'hazir', 'yok'].includes(durum(k))).length;
      const tag = !ks.length ? '<span class="tag">Gözlemle</span>' : hazir === ks.length ? '<span class="tag green">Hazır</span>' : `<span class="tag amber">${hazir}/${ks.length}</span>`;
      return `<li class="item"><span class="t"><b>${esc(a)}</b><small>${esc(d)}</small>${ks.length ? `<small>${ks.map(k => { const e = EVRAK.find(x => x.k === k); return e ? `<a href="#evrak-${k.replace(/_/g, '-')}">${esc(e.t)}</a> (${(DUR[durum(k)] || DUR.eksik)[0].toLocaleLowerCase('tr')})` : ''; }).join(', ')}</small>` : ''}</span>${tag}</li>`;
    }).join('')}</ul>
    <h4>Tüm evrak</h4>
    <ul class="list">${rows.map(x => `<li class="item"><span class="t"><b>${esc(x.e.t)}</b></span><span class="tag ${DUR[x.d][1]}">${DUR[x.d][0]}</span></li>`).join('')}</ul>`, { wide: true });
}
