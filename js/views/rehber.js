// Nasıl kullanılır: adım adım rehber
import { $, yerel } from '../core.js';
// Telefon/herkese açık sürümde kişiye özel cümleler genel hâliyle gösterilir
const Y = (kisisel, genel) => (yerel() ? genel : kisisel);

const ADIMLAR = [
  ['Telefon uygulaması ve diğer öğretmenler', [
    ['Kurulum', '#ayarlar', 'Android telefonda BİLGE TÜRK kurulum dosyasını (APK) açın; telefon izin isterse "Bu kaynaktan yüklemeye izin ver"i seçin. Uygulama Claude hesabı olmadan da açılır.'],
    ['Kendi programınız', '#ayarlar', 'Ayarlar sayfasında "Programı fotoğraftan oku" ile okulunuzun verdiği ders programının ekran görüntüsünü seçin ya da dersleri elle girin. Her öğretmen kendi programını, yıllık planını ve evrakını kendi telefonunda tutar.'],
    ['Yapay zekâ', '#ayarlar', 'Ayarlar\'a kendi Claude API anahtarınızı bir kez girin (console.anthropic.com > API Keys). Bundan sonra plan, soru ve belgeler tek dokunuşla hazırlanır ve Word olarak açılır. Anahtarınız yoksa ücretsiz Claude hesabınızla kopyala-yapıştır yoluyla da çalışır.'],
    ['Yedek', '#ayarlar', 'Veriler telefonda saklanır. Ayarlar > Telefon uygulaması > "Yedeği indir" ile ara ara yedek alın; yeni telefonda "Yedekten geri yükle" ile geri getirin.'],
  ]],
  ['İlk kurulum (bir kez, 5 dakika)', [
    ['Ayarlar ve izinler', '#ayarlar', 'Adınızı, branşınızı ve ders programınızı girin (programın fotoğrafını okutabilirsiniz). Girdiğiniz dersler ve sınıflar programdan kendiliğinden tanınır; programda olmayan bir ders için ana sayfadaki "+ Ders ekle"yi kullanın.'],
    ['İzinleri okuyun', '#ayarlar', 'Ayarlar sayfasının altında hangi iznin ne için istendiği ve KVKK açısından nelere dikkat edildiği yazar. Öğrenci adı, T.C. kimlik no gibi kişisel bilgiler yapay zekâya gönderilmez.'],
    ['Yıllık planları kontrol edin', '#dersler-yillik', Y('Yüklediğiniz 7 yıllık plan tüm sütunlarıyla (tarih, yöntem-teknik, araç-gereç, beceriler, ölçme, belirli gün ve haftalar, ara tatiller) uygulamaya işlendi; "Word indir" ile MEB biçiminde yatay Word dosyası alırsınız. Her hafta ana ekranda o haftanın öğrenme çıktısı çıkar. Yeni bir ders için planı fotoğraftan okutabilir ya da TYMM programından oluşturtabilirsiniz.', 'Dersler > Yıllık planlar bölümünde okulunuzun yıllık planının fotoğrafını okutun ya da TYMM programından oluşturtun. Planlar tarih, yöntem-teknik, araç-gereç, beceriler, ölçme, belirli gün ve haftalar ve ara tatillerle MEB biçiminde hazırlanır; "Word indir" ile yatay Word dosyası alırsınız.')],
  ]],
  ['Her gün', [
    ['Ana sayfaya bakın', '#ana', 'En üstte kırmızı "ACİL" işaretli işler ve yapılmayanlar durur: süresi geçen evrak, tarihi geçmiş ajanda işleri, planı hazırlanmamış dersler. Altında saat, şu anki ya da sıradaki dersiniz ve o dersin bu haftaki öğrenme çıktısı görünür.'],
    ['Günlük planı hazırlayın', '#dersler', 'Dersler bölümünde "Bu günün planlarını hazırla"ya basın (ya da "Haftanın tümünü hazırla"). Plan, yıllık plandaki haftanın konusuna ve TYMM öğretim programına göre yazılır. Aynı seviyedeki ikinci şube için plan yeniden yazılmaz, kopyalanır.'],
    ['Materyal, soru ve oyun', '#dersler', 'Her planın altında "Materyal hazırla", "Ders sonu soruları" ve "Tahta oyunu" düğmeleri var. Materyal bağlantıları plana eklenir; oyunlar Pardus tahtada tam ekran açılır, dosya olarak da indirilebilir.'],
    ['Video ve içerik önerisi', '#dersler', 'Planın altındaki "Video ve içerik öner" ya da ana sayfadaki ders kartında "▶ Video ve içerik öner": YouTube, TRT EBA TV, PhET, Wordwall gibi ücretsiz platformlardan öğretmenin izleyeceği ve öğrenciye izletilecek içerikler gelir. EBA ve MEBİ için uygulama şifre istemez; izin verirseniz bağlantıları önerilir, siz kendi hesabınızla açarsınız.'],
    ['Sorulamayan soruyu kaydedin', '#sorular-tekrar', 'Derste yanıtlayamadığınız bir soruyu fotoğraf, ses ya da video ile kaydedin ve hangi gün tekrar sorulacağını seçin. O gün ana ekranda hatırlatılır.'],
  ]],
  ['Her hafta', [
    ['Ajandayı doldurun', '#ajanda', 'Yazarak, konuşarak (🎤) ya da fotoğrafla iş ekleyin. "Acil" kutusunu işaretlediğiniz iş ana ekranın en üstüne kırmızı ACİL etiketiyle çıkar. Defter sayfanızın fotoğrafını "Defter sayfasından işle" ile okutabilirsiniz.'],
    ['Alarm kurun', '#ajanda', 'Kayıtta "Alarm" listesinden zamanını seçin (zamanında, 10 dakika, 1 saat, 1 gün önce…). Acil işaretlenen işe kendiliğinden 1 gün önce alarm kurulur. Android uygulamasında telefon uygulama kapalıyken de uyarır. iPhone\'da uygulama açıkken bildirim gelir; kapalıyken de çalması için "Telefon takvimine ekle"ye dokunun, alarm iPhone takviminize eklenir.'],
    ['Okuldan yeni bilgi gelince', '#ajanda', '"Okuldan yeni bilgi gir" kutusuna duyuruyu yazın ya da fotoğrafını ekleyin. Uygulama işleri ajandaya çıkarır, etkilenen derslerin planına uyarı koyar.'],
    ['Mevzuat kontrolü', '#mevzuat', 'Haftada bir "Şimdi kontrol et"e basın. 657, 1739, 222 sayılı kanunlar ve öğretmeni ilgilendiren yönetmelikler resmî sitelerinden taranır.'],
  ]],
  ['Dönem başı ve sonu (evrak)', [
    ['Öğretmen dosyası', '#evrak', 'Yıl ve dönem başında ve sonunda gereken her evrakı BİLGE TÜRK kendisi Word belgesi olarak hazırlar: "Hazırla" ya da "Hepsini şimdi hazırla"ya basın. Siz yalnızca indirip sarı alanları (okul adı, imza, tarih) doldurursunuz. Sizden yalnızca okulunuza özel belgeler (ders programı, nöbet çizelgesi, sertifikalar) istenir.'],
    ['Kendi gündem maddeleriniz', '#evrak', 'Hazırlanan belgeyi beğenmezseniz evrakı açın, "Kendi gündem maddelerimi ya da şablonumu kullanmak istiyorum" bölümüne fotoğraf ya da dosya yükleyin, "Yeniden hazırla"ya basın. Belge sizin maddelerinize ve biçiminize göre doldurulur.'],
    ['Kulüp dosyası', '#evrak-kulup', 'Kulübünüzü seçin; yıllık çalışma planı, ilk toplantı tutanağı, faaliyet bilgi formu, öğrenci değerlendirme formu, veli izin belgesi ve dönem sonu raporu güncel resmî düzenlemeye göre hazırlanır.'],
    ['Şablonu doldurun', '#sablonlar', 'Zümre, ŞÖK, BEP planı, BEP raporu, dilekçe ve tutanak şablonları sizin örneklerinizden hazırlandı. Sarı [KÖŞELİ PARANTEZ] yerleri doldurun; dolanlar yeşile döner. Okul adı, müdür adı gibi ortak bilgiler bir kez yazılır, diğer şablonlara kendiliğinden gelir. Kendi şablonunuzu "+ Şablon ekle" ile Word dosyasından, fotoğraftan ya da yapıştırdığınız yazıdan ekleyebilirsiniz; boşluklar doldurulacak yere dönüşür.'],
    ['Word olarak indirin', '#sablonlar', '"Word (.docx) indir" ile belgeyi indirip yazdırın ya da e-postayla gönderin. Doldurulmamış yerler Word\'de de sarı işaretli kalır.'],
    ['Tutanak fotoğrafından okutun', '#evrak', 'Zümre ya da ŞÖK kararlarının fotoğrafını evrakın içine yükleyip "Fotoğraftan oku"ya basın. Maddeler kişi adları çıkarılarak yazıya dökülür.'],
    ['Müfettiş gelmeden', '#evrak', '"Müfettiş geliyor: kontrol listesi", Öğretmen İzleme ve Değerlendirme Kılavuzu\'ndaki 8 alana göre hangi kanıtın hazır olduğunu gösterir.'],
  ]],
  ['Başka bir belge gerekirse', [
    ['Yapay zekâ', '#asistan', 'Dilekçe, tutanak, rapor gibi uygulamada olmayan bir belge istendiğinde "Yapay zekâ" bölümüne yazın ya da 🎤 ile söyleyin. Önce uygulamadaki belgeler aranır; yoksa yeni belge Word olarak hazırlanır.'],
  ]],
  ['Hazırlanan çalışmalar nerede?', [
    ['Hazırladıklarım', '#arsiv', 'Uygulamanın ürettiği her şey burada: günlük ve yıllık planlar, yazılılar, soru bankası, tahta oyunları, doldurduğunuz belgeler ve tutanak taslakları. Arayabilir, açabilir, indirebilirsiniz.'],
    ['Ayrıca kendi bölümlerinde', '#dersler', 'Günlük planlar Dersler\'de gün gün, yazılılar ve oyunlar Sorular ve oyunlar\'da, belgeler Şablonlar\'da da durur.'],
  ]],
  ['Uygulamayı geliştirmek', [
    ['Soru ve öneriler', '#oneriler', 'Bir şey işinize yaramadığında ya da bir konu bittiğinde buraya yazın. Bu kayıtlar okunur ve sonraki sürümler bunlara göre geliştirilir.'],
  ]],
];

export function render(root) {
  root.innerHTML = `<h2>Nasıl kullanılır</h2>
  <p class="muted">BİLGE TÜRK'ü adım adım kullanmak için bu sırayı izleyin. Başlıklara dokunarak ilgili bölüme gidebilirsiniz.</p>
  ${ADIMLAR.map(([h, list], i) => `<details class="card" ${i < 2 ? 'open' : ''} style="margin:10px 0"><summary><h3 style="display:inline">${h}</h3></summary>
    <ol class="steps">${list.map(([t, href, d]) => `<li><b><a href="${href}">${t}</a></b><br><span>${d}</span></li>`).join('')}</ol></details>`).join('')}
  <div class="note">Renkler: <span class="tag acil">ACİL</span> hemen yapılması gereken · <span class="tag amber">Eksik</span> henüz yüklenmedi · <span class="tag blue">Yüklendi</span> kontrol bekliyor · <span class="tag green">Tamam</span> hazır.</div>`;
  $('#view').focus?.();
}
