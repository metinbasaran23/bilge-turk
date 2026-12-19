// Mevzuat: kanun ve yönetmelikler, haftalık güncelleme kontrolü, mevzuata soru
import { $, esc, fmtDate, store, toast, ask, aiError, aiReady, runAI, canSearch, safeUrl } from '../core.js';
import { MEVZUAT } from '../data.js';

export function render(root) {
  root.innerHTML = `<h2>Mevzuat</h2>
  <p class="muted">Bir öğretmenin bilmesi gereken kanun ve yönetmelikler. Metinler resmî kaynakta (mevzuat.gov.tr) açılır, böylece her zaman en güncel hâli görünür. Değişiklikler her hafta kontrol edilir.</p>
  <div class="card" style="margin:12px 0"><h3>Haftalık güncelleme</h3><div id="mNews"></div>
    <div class="row" style="margin-top:8px"><button class="btn red" id="mChk">Şimdi kontrol et</button></div></div>
  <div class="card" style="margin-bottom:12px"><h3>Mevzuata sor</h3>
    <div class="row"><input id="mQ" class="grow" placeholder="Ör. Mazeret izni kaç gün? Nöbet görevi kimlere verilmez?"><button class="btn red" id="mAsk">Sor</button></div>
    <div class="out" id="mOut"></div>
    <p class="muted" style="font-size:14px">Yanıtlar bilgilendirme amaçlıdır; resmî işlemde ilgili madde metnine bakın.</p></div>
  <div class="row" style="margin-bottom:8px"><input id="mF" placeholder="Listede ara" style="max-width:320px"></div>
  <div id="mList"></div>`;
  $('#mChk').onclick = check;
  $('#mAsk').onclick = e => { const q = $('#mQ').value.trim(); if (q) runAI(e.target, $('#mOut'), `Mevzuat sorusu: "${q}". Güncel Türk mevzuatına (657 sayılı DMK, 7528 sayılı Öğretmenlik Meslek Kanunu, MEB yönetmelikleri) göre kısa ve net yanıtla, ilgili kanun/yönetmelik ve madde numarasını yaz. Son değişiklikleri kontrol et.`, { search: true }); };
  $('#mQ').onkeydown = e => { if (e.key === 'Enter') $('#mAsk').click(); };
  $('#mF').oninput = list;
  list(); refresh();
}

function list() {
  const f = ($('#mF')?.value || '').toLocaleLowerCase('tr');
  $('#mList').innerHTML = MEVZUAT.map(g => {
    const items = g.items.filter(i => !f || (i.t + ' ' + i.n).toLocaleLowerCase('tr').includes(f));
    return items.length ? `<div class="sec"><h3>${esc(g.g)}</h3></div><div class="links">${items.map(i => `<a href="${esc(i.u)}" target="_blank" rel="noopener">${esc(i.t)}<small>${esc(i.n)}</small></a>`).join('')}</div>` : '';
  }).join('');
}

export function refresh() {
  if (!$('#mNews')) return;
  const n = store.get('mevzuat', 'news');
  $('#mNews').innerHTML = n?.checked
    ? `<p class="muted">Son kontrol: ${fmtDate(n.checked.slice(0, 10), true)}. ${esc(n.ozet || '')}</p>
       <ul class="list">${(n.items || []).map(i => `<li class="item"><span class="t"><b>${safeUrl(i.url) ? `<a href="${esc(i.url)}" target="_blank" rel="noopener">${esc(i.title)}</a>` : esc(i.title)}</b><small>${esc(i.date || '')} · ${esc(i.summary || '')}</small></span></li>`).join('') || '<li class="muted">Öğretmenleri ilgilendiren yeni değişiklik bulunamadı.</li>'}</ul>`
    : '<p class="muted">Henüz kontrol edilmedi.</p>';
}

async function check(e) {
  if (!aiReady()) return toast('Yapay zekâ bu görünümde kapalı.', 'err');
  if (!canSearch()) toast('İnternet araması kapalı; sonuçlar güncel olmayabilir.');
  const btn = e.target; btn.disabled = true; btn.textContent = 'Resmî Gazete ve MEB taranıyor…';
  try {
    const prev = store.get('mevzuat', 'news');
    const since = prev?.checked?.slice(0, 10) || 'son 30 gün';
    const r = await ask(`Bugün ${new Date().toLocaleDateString('tr-TR')}. ${since} tarihinden bu yana Resmî Gazete'de ve meb.gov.tr'de yayımlanan, ortaokul/lise öğretmenlerini ilgilendiren kanun, yönetmelik, yönerge ve genelge değişikliklerini ara (657 DMK, 7528 Öğretmenlik Meslek Kanunu, ek ders, izin, atama, ölçme-değerlendirme, ortaöğretim ve ilköğretim kurumları yönetmelikleri, ders kitabı, takvim değişiklikleri).
Yalnızca gerçekten bulduklarını yaz. Yalnızca JSON: {"ozet":"tek cümle","items":[{"title":"","date":"GG.AA.YYYY","summary":"öğretmene etkisi, 1-2 cümle","url":"https://..."}]}`, { json: true, search: true });
    await store.setDoc('mevzuat/news', { checked: new Date().toISOString(), ozet: r?.ozet || '', items: (r?.items || []).slice(0, 12) });
    toast('Mevzuat kontrol edildi');
  } catch (err) { toast(aiError(err), 'err'); }
  finally { btn.disabled = false; btn.textContent = 'Şimdi kontrol et'; }
}
