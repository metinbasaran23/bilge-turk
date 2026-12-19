// BİLGE TÜRK — çekirdek: yetenekler, veri, yardımcılar, arayüz parçaları
export const cap = { db: null, sample: null, assets: null, dl: null, dict: null, mcp: null, limits: null };
const use = n => (window.claude?.use ? window.claude.use(n).catch(() => null) : window.__btYerel ? window.__btYerel.use(n) : Promise.resolve(null));
// claude.ai dışında mı (telefon uygulaması / tarayıcı)?
export const yerel = () => !window.claude?.use && !!window.__btYerel;

export async function initCaps(onChange) {
  const names = { db: 'db', sample: 'sample', assets: 'assets', dl: 'downloads', dict: 'dictation', mcp: 'mcp' };
  await Promise.all(Object.entries(names).map(async ([k, n]) => {
    cap[k] = await use(n);
    if (k === 'sample' && cap.sample) { try { cap.limits = await cap.sample.limits(); } catch { cap.limits = {}; } }
    onChange?.(k);
  }));
}

// ---------- yardımcılar ----------
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = n => String(n).padStart(2, '0');
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const monday = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const w = (x.getDay() + 6) % 7; return addDays(x, -w); };
export const GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const fmtDate = (s, long) => { const d = typeof s === 'string' ? parseYmd(s) : s; return `${d.getDate()} ${AY[d.getMonth()]}${long ? ' ' + d.getFullYear() + ', ' + GUN[(d.getDay() + 6) % 7] : ''}`; };
export const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const safeUrl = u => (/^https:\/\//i.test(u || '') || /^\/_blob\//.test(u || '') || /^blob:/.test(u || '')) ? u : '';
export const slug = s => String(s).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x';

// Basit ve güvenli Markdown -> HTML (önce kaçış, sonra biçim)
export function md(text) {
  const lines = esc(text || '').split('\n');
  let out = '', list = null;
  const inline = s => s
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|\s)_(.+?)_(?=\s|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|[\s(])(https:\/\/[^\s)<]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  const close = () => { if (list) { out += `</${list}>`; list = null; } };
  for (const l of lines) {
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { close(); const h = Math.min(m[1].length + 2, 5); out += `<h${h}>${inline(m[2])}</h${h}>`; }
    else if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (list !== 'ul') { close(); out += '<ul>'; list = 'ul'; } out += `<li>${inline(m[1])}</li>`; }
    else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); out += '<ol>'; list = 'ol'; } out += `<li>${inline(m[1])}</li>`; }
    else if (/^\s*\|.*\|\s*$/.test(l)) { close(); if (!/^\s*\|[\s:|-]+\|\s*$/.test(l)) out += '<div class="trow">' + l.trim().slice(1, -1).split('|').map(c => `<span>${inline(c.trim())}</span>`).join('') + '</div>'; }
    else if (!l.trim()) { close(); }
    else { close(); out += `<p>${inline(l)}</p>`; }
  }
  close();
  return out;
}

// ---------- bildirim / modal ----------
export function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind; t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.classList.add('on'), 10);
  setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 300); }, 3800);
}

export function modal(title, html, { wide, onClose } = {}) {
  const w = document.createElement('div');
  w.className = 'modal-wrap';
  w.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header><h3>${esc(title)}</h3><button class="icon x" aria-label="Kapat">✕</button></header>
    <div class="mbody">${html}</div></div>`;
  const close = () => { w.remove(); onClose?.(); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('.x') || e.target.closest('a[href^="#"]')) close(); });
  document.body.append(w);
  w.querySelector('input,textarea,select,button:not(.x)')?.focus();
  return { el: w.querySelector('.mbody'), close };
}

export function confirmBox(text) {
  return new Promise(res => {
    const m = modal('Onay', `<p>${esc(text)}</p><div class="row end"><button class="btn ghost" data-a="0">Vazgeç</button><button class="btn red" data-a="1">Evet</button></div>`, { onClose: () => res(false) });
    m.el.addEventListener('click', e => { const a = e.target.dataset.a; if (a != null) { res(a === '1'); m.close(); } });
  });
}

// ---------- veri katmanı ----------
// Her koleksiyon bir kez dinlenir; görünümler store.on ile haberdar olur.
const cache = {}, subs = {}, listeners = new Set();
export const store = {
  ready: {},
  list(col) { return cache[col] || []; },
  get(col, id) { return (cache[col] || []).find(x => x.id === id); },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  watch(col) {
    if (subs[col] || !cap.db) return;
    const timer = setTimeout(() => { if (!store.ready[col]) { store.ready[col] = 'slow'; emit(col); } }, 10000);
    subs[col] = cap.db.collection(col).onSnapshot(snap => {
      cache[col] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (!snap.metadata.fromCache) { clearTimeout(timer); store.ready[col] = true; }
      emit(col);
    }, err => { clearTimeout(timer); store.ready[col] = 'err'; console.warn(col, err); emit(col); });
  },
  async save(col, id, data) {
    if (!cap.db) { toast('Kayıt şu an kullanılamıyor (oturum açık mı?)', 'err'); throw new Error('no db'); }
    id = id || uid();
    try { await cap.db.doc(`${col}/${id}`).set({ ...data, updated: new Date().toISOString() }); }
    catch (e) { toast(e.code === 'quota_exceeded' ? 'Depolama dolu: eski kayıtları silin.' : 'Kaydedilemedi: ' + (e.message || e.code), 'err'); throw e; }
    return id;
  },
  async patch(col, id, data) { const cur = store.get(col, id) || {}; const { id: _, ...rest } = cur; return store.save(col, id, { ...rest, ...data }); },
  async del(col, id) { await cap.db.doc(`${col}/${id}`).delete(); },
  async doc(path) { if (!cap.db) return null; const s = await cap.db.doc(path).get(); return s.exists ? s.data() : null; },
  async setDoc(path, data) { await cap.db.doc(path).set({ ...data, updated: new Date().toISOString() }); },
};
function emit(col) { listeners.forEach(fn => { try { fn(col); } catch (e) { console.error(e); } }); }

// ---------- ayarlar ----------
export const settings = { v: null };
export const S = () => settings.v || {};

// ---------- yapay zekâ ----------
export function aiReady() { return !!cap.sample; }
export function canSearch() { return !!cap.limits?.webSearch; }

function context() {
  const s = S();
  return `Sen BİLGE TÜRK adlı öğretmen asistanısın. Türkiye'de Millî Eğitim Bakanlığına bağlı bir okulda çalışan bir öğretmene yardım ediyorsun.
Öğretmenin branşı: ${s.brans || 'belirtilmedi'}. Okul türü: ${s.kademe || 'ortaokul'}. Eğitim-öğretim yılı: 2026-2027.
Kurallar: Türkiye Yüzyılı Maarif Modeli (TYMM) öğretim programlarına, MEB mevzuatına ve 2026-2027 çalışma takvimine uy. Okuldaki etkileşimli tahtalar Pardus ETAP işletim sistemi kullanır; önerdiğin uygulamalar ücretsiz olsun, tarayıcıda veya Pardus'ta çalışsın. Öğrenci adı, T.C. kimlik no gibi kişisel veri isteme ve üretme. Bağlantı verirken yalnızca var olduğundan emin olduğun https adreslerini ver; emin değilsen sitenin ana sayfasını ver. Yanıtı Türkçe ver.`;
}

export async function ask(prompt, { search, images, json, onText, tier, signal } = {}) {
  if (!cap.sample) throw { code: 'not_granted', message: 'Yapay zekâ bu görünümde kullanılamıyor.' };
  const opts = { modelTier: tier || 'default', signal };
  if (images?.length) opts.images = images;
  if (search && canSearch() && !images?.length) opts.webSearch = true;
  if (onText) opts.onText = onText;
  const input = context() + '\n\n' + prompt;
  if (json) return cap.sample.json(input, opts);
  return cap.sample(input, opts);
}

export function aiError(e) {
  const c = e?.code;
  if (c === 'rate_limited') return 'Yapay zekâ sınırına ulaşıldı. Birkaç dakika sonra tekrar deneyin.';
  if (c === 'not_granted') return 'Yapay zekâ izni verilmedi. İzinler sayfasından bilgi alabilirsiniz.';
  if (c === 'cancelled') return 'İptal edildi.';
  return 'Yapay zekâ yanıt veremedi: ' + (e?.message || c || e);
}

// Bir düğmeye bağlı, akışlı yapay zekâ çağrısı
export async function runAI(btn, outEl, prompt, opts = {}) {
  const label = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = 'Hazırlanıyor…'; }
  outEl.innerHTML = '<p class="muted">Düşünüyor…</p>';
  try {
    const r = await ask(prompt, { ...opts, onText: ({ text }) => { outEl.innerHTML = md(text); } });
    outEl.innerHTML = md(r.text);
    if (r.sources?.length) {
      outEl.insertAdjacentHTML('beforeend', '<div class="sources"><b>Kaynaklar</b>' + r.sources.filter(s => safeUrl(s.url)).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>`).join('') + '</div>');
    }
    return r;
  } catch (e) { outEl.innerHTML = `<p class="err">${esc(aiError(e))}</p>`; return null; }
  finally { if (btn) { btn.disabled = false; btn.textContent = label; } }
}

// ---------- dosya / medya ----------
export async function upload(file) {
  if (!cap.assets) { toast('Dosya yükleme bu görünümde kapalı.', 'err'); return null; }
  try {
    const r = await cap.assets.upload(file);
    return { id: r.id, url: r.url, type: (file.type || '').split('/')[0] || 'file', name: file.name || 'kayit', size: r.sizeBytes };
  } catch (e) { toast(e.code === 'unsupported_type' ? e.message : 'Yüklenemedi: ' + (e.message || e.code), 'err'); return null; }
}
export const blobUrl = m => m?.id ? (yerel() ? window.__btYerel.url(m.id) : '/_blob/' + encodeURIComponent(m.id)) : '';
export async function blobOf(m) { const r = await fetch(blobUrl(m)); return r.blob(); }

// Küçültülmüş görsel (yapay zekâya göndermek için)
export async function shrink(file, max = 1600) {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
  } catch { return file; }
}

export function mediaHTML(list = []) {
  return list.map(m => {
    const u = blobUrl(m);
    if (m.type === 'image') return `<a class="thumb" href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${esc(m.name)}" loading="lazy"></a>`;
    if (m.type === 'audio') return `<audio controls preload="none" src="${u}"></audio>`;
    if (m.type === 'video') return `<video controls preload="metadata" src="${u}"></video>`;
    return `<a class="chip" href="${u}" target="_blank" rel="noopener">📎 ${esc(m.name)}</a>`;
  }).join('');
}

// Foto / ses / video / dosya ekleme düğmeleri. Mikrofon ve kamera için cihazın kendi kaydedicisi açılır.
export function mediaButtons(prefix) {
  return `<div class="media-btns">
    <label class="btn ghost sm">📷 Fotoğraf<input type="file" accept="image/*" capture="environment" hidden data-m="${prefix}"></label>
    <label class="btn ghost sm">🎙 Ses kaydı<input type="file" accept="audio/*" capture hidden data-m="${prefix}"></label>
    <label class="btn ghost sm">🎬 Video<input type="file" accept="video/*" capture="environment" hidden data-m="${prefix}"></label>
    <label class="btn ghost sm">📎 Dosya<input type="file" accept="image/*,application/pdf,text/*,.md,.csv" hidden data-m="${prefix}"></label>
  </div><div class="media-list" id="${prefix}-list"></div>`;
}
export function bindMedia(root, prefix, arr, onAdd) {
  const listEl = root.querySelector(`#${prefix}-list`);
  const draw = () => { listEl.innerHTML = arr.map((m, i) => `<span class="chip">${m.type === 'image' ? '🖼' : m.type === 'audio' ? '🎙' : m.type === 'video' ? '🎬' : '📎'} ${esc(m.name)} <button class="icon" data-rm="${i}" aria-label="Kaldır">✕</button></span>`).join(''); };
  root.addEventListener('change', async e => {
    const inp = e.target; if (inp.dataset.m !== prefix || !inp.files?.length) return;
    for (const f of inp.files) {
      listEl.insertAdjacentHTML('beforeend', `<span class="chip muted" data-up>Yükleniyor: ${esc(f.name)}</span>`);
      const m = await upload(f);
      listEl.querySelector('[data-up]')?.remove();
      if (m) { m.file = f; arr.push(m); onAdd?.(m); }
    }
    inp.value = ''; draw();
  });
  listEl.addEventListener('click', e => { const i = e.target.dataset.rm; if (i != null) { arr.splice(+i, 1); draw(); } });
  draw();
}

// Dikte (konuşarak yazma)
export function micButton(targetId) { return cap.dict ? `<button type="button" class="btn ghost sm mic" data-mic="${targetId}" aria-label="Konuşarak yaz">🎤 Konuş</button>` : ''; }
// Dikte olayları bir kez bağlanır; o anki hedef alana yazılır.
const D = { btn: null, ta: null, acc: '', bound: false };
function dictReset() { if (D.btn) { D.btn.classList.remove('on'); D.btn.textContent = '🎤 Konuş'; } D.btn = D.ta = null; }
function dictBind() {
  if (D.bound) return; D.bound = true;
  cap.dict.onFinal(({ text }) => { if (!D.ta) return; D.acc += text + ' '; D.ta.value = D.acc; D.ta.dispatchEvent(new Event('input', { bubbles: true })); });
  cap.dict.onPartial(({ text }) => { if (D.ta) D.ta.value = D.acc + text; });
  cap.dict.onState(({ state }) => { if (state === 'idle') dictReset(); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mic]'); if (!b || !cap.dict) return;
  if (D.btn) { cap.dict.stop().catch(() => {}); return; }
  const ta = document.getElementById(b.dataset.mic); if (!ta) return;
  D.btn = b; D.ta = ta; D.acc = ta.value ? ta.value.trimEnd() + ' ' : '';
  b.classList.add('on'); b.textContent = '⏹ Dur';
  cap.dict.start().catch(err => { dictReset(); if (err?.code === 'not_granted') toast('Mikrofon izni verilmedi; yazarak devam edebilirsiniz.'); });
  dictBind();
});

// ---------- indirme ----------
export async function download(filename, data) {
  if (!cap.dl) { toast('İndirme bu görünümde kullanılamıyor. Metni kopyalayabilirsiniz.', 'err'); return false; }
  try { await cap.dl.save({ filename, data }); return true; }
  catch (e) { if (e.code !== 'declined') toast('İndirilemedi: ' + (e.message || e.code), 'err'); return false; }
}
// Word'ün açabildiği HTML belge (.doc yerine .html; Word ve LibreOffice açar)
export function docHTML(title, bodyHtml) {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font:12pt/1.5 "Times New Roman",serif;max-width:800px;margin:24px auto;padding:0 16px;color:#000}h1,h2,h3,h4,h5{font-family:Arial,sans-serif}h1{font-size:16pt;text-align:center}.trow{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border-bottom:1px solid #999}.trow span{padding:4px;border-right:1px solid #ccc}table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:4px}@media print{a{color:#000}}</style></head>
<body><h1>${esc(title)}</h1>${bodyHtml}</body></html>`;
}
export async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Kopyalandı'); } catch { toast('Kopyalanamadı', 'err'); } }

// ---------- takvim bağlayıcısı ----------
export async function addToGoogleCalendar(item) {
  if (!cap.mcp) { toast('Google Takvim bağlantısı bu görünümde yok.', 'err'); return; }
  const start = `${item.date}T${item.time || '09:00'}:00`;
  const [h, m] = (item.time || '09:00').split(':').map(Number);
  const endD = new Date(2000, 0, 1, h, m + (item.dur || 40));
  const end = `${item.date}T${pad(endD.getHours())}:${pad(endD.getMinutes())}:00`;
  try {
    await cap.mcp.callTool('Google Calendar', 'create_event', { summary: item.title, startTime: start, endTime: end, description: (item.note || '') + '\n— BİLGE TÜRK' });
    toast('Google Takvim\'e eklendi');
    return true;
  } catch (e) { toast('Takvime eklenemedi: ' + (e.message || e.code), 'err'); }
}
