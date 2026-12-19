// Ayarlar: profil, ders programı, kişisel bağlantılar; izinler ve gizlilik bilgisi
import { $, esc, store, toast, S, cap, GUN, safeUrl, ask, aiError, aiReady, shrink, yerel, download } from '../core.js';
import { dersListem } from '../okul.js';
import { duzeySelect, subeSelect, dersSelect, duzeyOf, bransSelect } from '../secim.js';

let prog = [], links = [];

export function render(root) {
  const s = S();
  prog = (s.program || []).map(p => ({ ...p }));
  links = (s.links || []).map(l => ({ ...l }));
  root.innerHTML = `<h2>Ayarlar ve izinler</h2>
  <div class="card"><h3>Profil</h3><div class="form">
    <label class="f">Adınız (isteğe bağlı)<input id="sA" value="${esc(s.ad || '')}"></label>
    <label class="f">Branş${bransSelect('sB', s.brans || '')}</label>
    <label class="f">Kademe<select id="sK">${['İlkokul', 'Ortaokul', 'Lise', 'İmam Hatip Ortaokulu', 'Mesleki ve Teknik Anadolu Lisesi'].map(k => `<option ${s.kademe === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label class="f">Ders süresi (dk)<input id="sD" type="number" value="${esc(s.dersSuresi || 40)}"></label>
    <label class="f full">Görevler (isteğe bağlı)<input id="sG" value="${esc(s.gorevler || '')}" placeholder="Zümre başkanı, sınıf rehber öğretmeni, kulüp danışmanı…"></label></div></div>

  <div class="card" style="margin-top:14px"><h3>Haftalık ders programı</h3>
    <p class="muted">Ana sayfadaki "sıradaki ders" ve günlük planlar bu tablodan gelir.</p>
    <div class="scroll"><table class="stack"><thead><tr><th>Gün</th><th>Başlangıç</th><th>Bitiş</th><th>Sınıf</th><th>Şube</th><th>Ders</th><th>Başka okulsa</th><th></th></tr></thead><tbody id="sP"></tbody></table></div>
    <div class="row" style="margin-top:8px"><button class="btn ghost sm" id="sPAdd">＋ Ders ekle</button><label class="btn ghost sm">📷 Programı fotoğraftan oku<input type="file" accept="image/*" hidden id="sPImg"></label><span class="muted" id="sPSt"></span></div>
    <p class="muted" style="font-size:14px">Okulun verdiği ders programının (e-Okul, aSc vb.) ekran görüntüsünü ya da fotoğrafını seçin; satırlar tabloya yazılır, kontrol edip "Ayarları kaydet"e basın. Farklı okullardaki dersler için sınıf kutusuna okul adını da yazabilirsiniz.</p></div>

  <div class="card" style="margin-top:14px"><h3>Benim bağlantılarım</h3>
    <p class="muted">Yenilikçi Sınıf günlük planları, okulun Drive klasörü, Padlet ve Canva sayfalarınız…</p>
    <div id="sL"></div><div class="row" style="margin-top:8px"><button class="btn ghost sm" id="sLAdd">＋ Bağlantı ekle</button></div></div>

  <div class="row end" style="margin:14px 0"><button class="btn red" id="sSave">Ayarları kaydet</button></div>
  ${yerel() ? `<div class="card" style="margin-bottom:14px" id="telefon"><h3>Telefon uygulaması</h3>
    <p>Bu cihazda çalışıyorsunuz. Verileriniz <b>yalnızca bu telefonda</b> saklanır; kimseyle paylaşılmaz. Telefon değiştirmeden ya da uygulamayı silmeden önce yedek alın.</p>
    <div class="row"><button class="btn ghost" id="sYed">Yedeği indir</button><label class="btn ghost">Yedekten geri yükle<input type="file" accept="application/json,.json" hidden id="sGeri"></label></div>
    <h4>Yapay zekâ: belgeleri doğrudan hazırlama</h4>
    <p>${window.__btYerel.apiKey() ? '<span class="ok-note">Anahtar kayıtlı. Belgeler, planlar ve sorular kopyala-yapıştır olmadan doğrudan hazırlanır.</span>' : 'Kendi Claude API anahtarınızı bir kez girerseniz her belge tek dokunuşla hazırlanır ve Word olarak açılır.'}</p>
    <ol class="steps muted" style="font-size:14px"><li><a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a> adresinde hesap açın (Claude hesabınızdan ayrıdır).</li><li><b>Billing</b> bölümünden az bir kredi yükleyin (kullandıkça düşer).</li><li><b>API Keys > Create Key</b> ile anahtar oluşturun, kopyalayıp aşağıya yapıştırın.</li></ol>
    <label class="f full">Claude API anahtarı<input type="password" id="sKey" autocomplete="off" placeholder="sk-ant-…" value="${esc(window.__btYerel.apiKey())}"></label>
    <p class="muted" style="font-size:14px">Anahtar yalnızca bu cihazda saklanır, kimseyle paylaşılmaz. Anahtar girmezseniz ücretsiz Claude hesabınızla kopyala-yapıştır yoluyla da çalışır.</p>
    <div class="row"><button class="btn red sm" id="sKeyS">Anahtarı kaydet</button><button class="btn ghost sm" id="sKeyD">Anahtarı sil</button></div></div>` : ''}

  <div class="card" id="izinler"><h3>İzinler ve gizlilik</h3>
    <p>${yerel() ? 'BİLGE TÜRK bu telefonda çalışır; verileriniz yalnızca bu cihazda tutulur.' : 'BİLGE TÜRK, claude.ai üzerinde çalışan ve <b>yalnızca sizin görebildiğiniz</b> bir uygulamadır. Paylaşmadığınız sürece kimse verilerinizi göremez.'}</p>
    <table><thead><tr><th>İzin</th><th>Ne için</th><th>Durum</th></tr></thead><tbody>
      <tr><td>Kayıt (veritabanı)</td><td>Ajanda, planlar, evrak durumu, sorular. Yalnızca sahibin okuyup yazabileceği kurallarla saklanır.</td><td>${st(cap.db)}</td></tr>
      <tr><td>Dosya yükleme</td><td>Fotoğraf, ses, video, PDF. Bu uygulamanın kendi deposunda tutulur.</td><td>${st(cap.assets)}</td></tr>
      <tr><td>Yapay zekâ (Claude)</td><td>Plan, soru, oyun üretmek; fotoğraftaki yazıyı okumak; internette MEB kaynaklarını aramak. İlk kullanımda izin sorulur.</td><td>${st(cap.sample)}</td></tr>
      <tr><td>Konuşarak yazma</td><td>Mikrofonla not alma. Her seferinde düğmeye basınca başlar.</td><td>${st(cap.dict)}</td></tr>
      <tr><td>Google Takvim, Gmail</td><td>Takvime etkinlik eklemek, plan taslağını Gmail'e koymak. Hiçbir e-posta kendiliğinden gönderilmez.</td><td>${st(cap.mcp)}</td></tr>
      <tr><td>EBA, MEBİ, ÖBA</td><td>Bu sitelere bağlanma yetkisi yoktur; uygulama şifre istemez. İzin verirseniz video ve içerik önerilerinde bu sitelerin bağlantıları da çıkar, siz kendi hesabınızla açarsınız.</td><td><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="sGir" ${s.girisliIcerik ? 'checked' : ''}> Öner</label></td></tr>
      <tr><td>İndirme</td><td>Plan, yazılı, tutanak ve tahta oyunlarını dosya olarak kaydetmek.</td><td>${st(cap.dl)}</td></tr>
    </tbody></table>
    <h4>Kurallar (KVKK ve MEB)</h4>
    <ul>
      <li><b>Öğrenci adı, T.C. kimlik no, sağlık bilgisi yazmayın.</b> BEP ve ŞÖK taslaklarında baş harf ya da numara kullanın. 6698 sayılı KVKK'ya göre özel nitelikli veriler (sağlık, engel durumu) açık rıza ve özel önlem gerektirir.</li>
      <li>Öğrenci yüzü görünen fotoğraf ve video yüklemeyin; tahta ve defter fotoğraflarında isimleri kapatın.</li>
      <li>Okulun resmî yazışmaları ve gizli evrakı (disiplin, soruşturma) bu uygulamaya yüklenmemelidir.</li>
      <li>Yapay zekânın hazırladığı plan, soru ve tutanaklar taslaktır: resmî evrak olarak imzalamadan önce kontrol edin.</li>
      <li>İnternet araması yalnızca sınıf düzeyi ve konu ile yapılır; kişisel bilgileriniz aramaya gönderilmez.</li>
      <li>Kamera ve mikrofon doğrudan açılmaz; telefonunuzun kendi kayıt uygulaması kullanılır ve kaydı siz seçersiniz.</li>
    </ul>
    <p class="muted">İzinleri claude.ai'de bu sayfanın menüsünden ya da Ayarlar > Bağlayıcılar bölümünden geri alabilirsiniz.</p>
  </div>`;
  drawProg(); drawLinks();
  $('#sPAdd').onclick = () => { prog.push({ g: 0, bas: '08:40', bit: '09:20', sinif: '', ders: '' }); drawProg(); };
  $('#sLAdd').onclick = () => { links.push({ t: '', u: 'https://', n: '' }); drawLinks(); };
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  root.addEventListener('click', e => {
    if (e.target.dataset.px != null) { prog.splice(+e.target.dataset.px, 1); drawProg(); }
    if (e.target.dataset.lx != null) { links.splice(+e.target.dataset.lx, 1); drawLinks(); }
  });
  $('#sSave').onclick = save;
  $('#sPImg').onchange = programOku;
  if (yerel()) {
    $('#sYed').onclick = () => download(`bilge-turk-yedek-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(window.__btYerel.yedek()));
    $('#sGeri').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { window.__btYerel.geriYukle(JSON.parse(await f.text())); toast('Yedek geri yüklendi'); } catch (err) { toast('Yedek okunamadı: ' + err.message, 'err'); } e.target.value = ''; };
    $('#sKeyS').onclick = () => { window.__btYerel.apiKey($('#sKey').value); toast($('#sKey').value.trim() ? 'Anahtar kaydedildi' : 'Anahtar boş'); };
    $('#sKeyD').onclick = () => { window.__btYerel.apiKey(''); $('#sKey').value = ''; toast('Anahtar silindi'); };
  }
  $('#sGir').onchange = async e => { await store.patch('settings', 'main', { girisliIcerik: e.target.checked }); toast(e.target.checked ? 'EBA ve MEBİ içerikleri de önerilecek' : 'Yalnızca girişsiz platformlar önerilecek'); };
}
// Ders programı fotoğrafından satırlar
async function programOku(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!aiReady()) return toast('Yapay zekâ bu görünümde kapalı.', 'err');
  $('#sPSt').textContent = 'Program okunuyor…';
  try {
    const img = await shrink(f, 2200);
    const r = await ask(`Fotoğraftaki haftalık ders programını oku. Öğretmenin girdiği her dersi yaz. Aynı sınıfın art arda gelen ders saatlerini tek satırda birleştir (başlangıç ilk dersin başı, bitiş son dersin sonu). Gün numarası: Pazartesi 0, Salı 1, Çarşamba 2, Perşembe 3, Cuma 4. Ders adını kısaltma açık yaz (S.DİJSANAT = Dijital Sanatlar, BİL.TEK = Bilişim Teknolojileri ve Yazılım gibi). Öğretmen adını aktarma.
Yalnızca JSON: {"program":[{"g":0,"bas":"HH:MM","bit":"HH:MM","sinif":"7/A","ders":"Dijital Sanatlar"}]}`, { json: true, images: [img] });
    const rows = (r?.program || []).filter(x => /^\d\d:\d\d$/.test(x.bas || '') && x.g >= 0 && x.g <= 6).map(x => ({ g: +x.g, bas: x.bas, bit: /^\d\d:\d\d$/.test(x.bit || '') ? x.bit : '', sinif: String(x.sinif || '').slice(0, 60), ders: String(x.ders || '').slice(0, 80) }));
    if (!rows.length) throw { message: 'Programda ders bulunamadı' };
    prog = rows; drawProg();
    $('#sPSt').textContent = `${rows.length} ders okundu. Kontrol edip "Ayarları kaydet"e basın.`;
  } catch (err) { $('#sPSt').textContent = ''; toast(aiError(err), 'err'); }
}
const st = c => c ? '<span class="tag green">Açık</span>' : '<span class="tag">Kapalı</span>';

function drawProg() {
  $('#sP').innerHTML = prog.map((p, i) => `<tr>
    <td><select data-p="${i}" data-k="g" aria-label="Gün">${GUN.slice(0, 5).map((g, k) => `<option value="${k}" ${+p.g === k ? 'selected' : ''}>${g}</option>`).join('')}</select></td>
    <td><input type="time" data-p="${i}" data-k="bas" value="${esc(p.bas)}" aria-label="Başlangıç"></td>
    <td><input type="time" data-p="${i}" data-k="bit" value="${esc(p.bit || '')}" aria-label="Bitiş"></td>
    <td>${duzeySelect(`sPs${i}`, p.sinif, `sPd${i}`).replace('<select ', `<select data-p="${i}" data-k="lvl" `)}</td>
    <td>${subeSelect(`sPb${i}`, parca(p.sinif).sube).replace('<select ', `<select data-p="${i}" data-k="sube" `)}</td>
    <td>${dersSelect(`sPd${i}`, p.sinif, p.ders || '').replace('<select ', `<select data-p="${i}" data-k="ders" `)}</td>
    <td><input data-p="${i}" data-k="okul" value="${esc(parca(p.sinif).okul)}" placeholder="Okul adı" aria-label="Başka okul"></td>
    <td><button class="icon" data-px="${i}" aria-label="Sil">✕</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted">Ders yok. "＋ Ders ekle" ile başlayın.</td></tr>';
}
function drawLinks() {
  $('#sL').innerHTML = links.map((l, i) => `<div class="form" style="margin-bottom:6px;grid-template-columns:minmax(0,1fr) minmax(0,2fr) minmax(0,1fr) auto">
    <input data-l="${i}" data-k="t" value="${esc(l.t)}" placeholder="Ad" aria-label="Bağlantı adı"><input data-l="${i}" data-k="u" value="${esc(l.u)}" aria-label="Adres"><input data-l="${i}" data-k="n" value="${esc(l.n || '')}" placeholder="Not" aria-label="Not"><button class="icon" data-lx="${i}" aria-label="Sil">✕</button></div>`).join('');
}
// "7/A", "6. sınıf (Kurtuluş Ortaokulu)" gibi sınıf yazısını parçalar ve geri birleştirir
function parca(s) {
  s = String(s || '');
  return { lvl: duzeyOf(s), sube: s.match(/^\s*\d+\s*[\/\-]\s*([A-ZÇĞİÖŞÜ])/)?.[1] || '', okul: s.match(/\(([^)]+)\)/)?.[1] || '' };
}
const birlestir = ({ lvl, sube, okul }) => (lvl ? (sube ? `${lvl}/${sube}` : `${lvl}. sınıf`) + (okul ? ` (${okul.trim()})` : '') : '');
function onInput(e) {
  const t = e.target, k = t.dataset.k; if (!k) return;
  if (t.dataset.p != null) {
    const p = prog[+t.dataset.p];
    if (['lvl', 'sube', 'okul'].includes(k)) p.sinif = birlestir({ ...parca(p.sinif), [k]: t.value });
    else p[k] = k === 'g' ? +t.value : t.value;
  }
  if (t.dataset.l != null) links[+t.dataset.l][k] = t.value;
}
async function save() {
  const bad = links.find(l => l.u && !safeUrl(l.u));
  if (bad) return toast('Bağlantılar https:// ile başlamalı', 'err');
  const s = S();
  const { id, ...rest } = s;
  await store.save('settings', 'main', { ...rest, ad: $('#sA').value.trim(), brans: $('#sB').value.trim(), kademe: $('#sK').value, dersSuresi: +$('#sD').value || 40, gorevler: $('#sG').value.trim(),
    program: prog.filter(p => p.sinif).sort((a, b) => a.g - b.g || String(a.bas).localeCompare(b.bas)).map(p => ({ g: +p.g, bas: p.bas, bit: p.bit, sinif: p.sinif.trim(), ders: (p.ders || '').trim() })),
    links: links.filter(l => l.t && safeUrl(l.u)) });
  const dl = dersListem(), eksik = dl.filter(x => !x.yillik).length;
  toast(dl.length ? `Kaydedildi. Programınızdan ${dl.length} ders tanındı: ${dl.map(x => x.sinif + '. sınıf ' + x.ders).join(', ')}${eksik ? `. ${eksik} dersin yıllık planını ana sayfadan hazırlatabilirsiniz.` : ''}` : 'Ayarlar kaydedildi');
}

export function refresh(col) {
  // Kaydedilmemiş düzenlemeyi silmemek için yalnızca ilk yüklemede tabloyu doldur
  if (col === 'settings' && !prog.length && !links.length && $('#sP')) {
    const s = S(); prog = (s.program || []).map(p => ({ ...p })); links = (s.links || []).map(l => ({ ...l }));
    if (!$('#sA').value) $('#sA').value = s.ad || '';
    if (!$('#sB').value && s.brans) { const b = $('#sB'); if (![...(b.options || [])].some(o => o.value === s.brans)) b.insertAdjacentHTML?.('afterbegin', `<option>${esc(s.brans)}</option>`); b.value = s.brans; }
    if (s.kademe) $('#sK').value = s.kademe;
    if (s.dersSuresi) $('#sD').value = s.dersSuresi;
    if (!$('#sG').value) $('#sG').value = s.gorevler || '';
    drawProg(); drawLinks();
  }
}
