// Video ve ders içeriği önerisi: YouTube, EBA, MEBİ ve diğer ücretsiz platformlar.
// EBA ve MEBİ için uygulamanın bağlantı yetkisi yoktur ve şifre istemez: bu içerikler,
// öğretmen izin verirse "kendi hesabınızla açın" notuyla önerilir.
import { store, S, modal, runAI, toast, aiReady } from './core.js';
import { programSatiri } from './okul.js';

function izinSor() {
  return new Promise(res => {
    const m = modal('EBA ve MEBİ içerikleri', `
      <p>EBA ve MEBİ'deki videolar ve etkinlikler giriş gerektirir. BİLGE TÜRK'ün bu sitelere bağlanma yetkisi yoktur ve <b>şifrenizi asla istemez</b>.</p>
      <p>İzin verirseniz bu sitelerdeki uygun içerikler de önerilir; bağlantıyı tarayıcınızda kendi EBA ya da MEBİ hesabınızla açarsınız. İzin vermezseniz yalnızca giriş istemeyen platformlar (YouTube, TRT EBA TV yayınları, PhET, Khan Academy, Wordwall'un açık etkinlikleri vb.) önerilir.</p>
      <p class="muted">Bu tercihi Ayarlar ve izinler sayfasından sonra değiştirebilirsiniz.</p>
      <div class="row end"><button class="btn ghost" id="izH">Yalnızca girişsiz platformlar</button><button class="btn red" id="izE">EBA ve MEBİ'yi de öner</button></div>`, { onClose: () => res(null) });
    const set = async v => { res(v); m.close(); try { await store.patch('settings', 'main', { girisliIcerik: v }); } catch {} };
    m.el.querySelector('#izE').onclick = () => set(true);
    m.el.querySelector('#izH').onclick = () => set(false);
  });
}

// ctx: {sinif, ders, konu, cikti}
export async function icerikOner(ctx, btn, out) {
  if (!aiReady()) { toast('Yapay zekâ bu görünümde kapalı.', 'err'); return null; }
  let giris = S().girisliIcerik;
  if (giris === undefined) { giris = await izinSor(); if (giris === null) return null; }
  const platform = giris
    ? 'YouTube, TRT EBA TV, EBA (eba.gov.tr), MEBİ (mebi.eba.gov.tr), ÖBA (öğretmen için), Khan Academy Türkçe, PhET, Wordwall, LearningApps, GeoGebra, Code.org, Scratch ve benzeri ücretsiz platformlar. EBA, MEBİ ve ÖBA bağlantılarının yanına "(giriş gerekir: kendi hesabınızla açın)" yaz.'
    : 'YALNIZCA giriş istemeyen ücretsiz platformlar: YouTube (TRT EBA TV ve MEB resmî kanalları öncelikli), PhET, Khan Academy Türkçe, Wordwall ve LearningApps açık etkinlikleri, GeoGebra, Code.org, Scratch örnek projeleri. EBA, MEBİ ve ÖBA önerme.';
  const prompt = `${ctx.sinif} sınıfı ${ctx.ders} dersi. Konu: ${ctx.konu || 'bu haftanın konusu'}. Öğrenme çıktısı: ${ctx.cikti || 'programa göre'}.
${programSatiri(ctx.ders)}
İnternette ara ve bu konu için gerçekten var olan, Türkçe (yoksa açıkça belirtilmiş İngilizce) ve ücretsiz içerikleri öner. Platformlar: ${platform}
Bağlantı kuralları: Yalnızca aramada bulduğun ve açıldığından emin olduğun tam https adreslerini ver. Video adresi bulamadıysan YouTube arama bağlantısı ver (https://www.youtube.com/results?search_query=...). Uydurma video adı ya da adres yazma.
Bölümler (Markdown başlıklarıyla):
## Öğretmenin izlemesi önerilenler
(konuya hazırlık, alan bilgisi, öğretim yöntemi; 2-4 içerik)
## Derste öğrencilere izletilecekler
(her biri için süre, hangi ders anında izletileceği ve izlerken sorulacak 1 soru; 3-5 içerik; 10 dakikadan kısa olanlar öncelikli)
## Etkileşimli uygulamalar ve örnek çalışmalar
(öğrencinin tahtada ya da bilgisayarda yapabileceği; 2-4 içerik)
## Erişim kısıtı olursa
(YouTube ya da site okulda kapalıysa: indirilebilir ya da Pardus'ta çevrimdışı çalışan alternatif)
Her içerik için: başlık, bağlantı, platform, neden uygun olduğu (1 cümle). Pardus ETAP tahtada tarayıcıda açılabilir olmasına dikkat et.`;
  return runAI(btn, out, prompt, { search: true });
}
