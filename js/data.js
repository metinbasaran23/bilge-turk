// BİLGE TÜRK — sabit veriler (takvim, mevzuat, bağlantılar, evrak kataloğu)
// Kaynaklar: MEB 2026-2027 çalışma takvimi (öğretmenin yüklediği PDF ve 13.06.2026 duyurusu), meb.gov.tr/mevzuat listesi.

export const YIL = '2026-2027';

// Eğitim-öğretim yılı takvimi (MEB duyurusu)
export const TAKVIM = [
  { d: '2026-09-01', e: '2026-09-11', t: 'Eylül mesleki çalışma dönemi', k: 'mesleki' },
  { d: '2026-09-07', e: '2026-09-11', t: 'Okul öncesi ve 1. sınıf uyum eğitimi', k: 'bilgi' },
  { d: '2026-09-14', t: '1. dönem başlıyor', k: 'baslangic' },
  { d: '2026-10-28', t: 'Cumhuriyet Bayramı arifesi (öğleden sonra tatil)', k: 'bilgi' },
  { d: '2026-10-29', t: 'Cumhuriyet Bayramı (resmî tatil)', k: 'tatil' },
  { d: '2026-11-16', e: '2026-11-20', t: '1. dönem ara tatili', k: 'tatil', hafta: '1. Ara Tatil (16-20 Kasım)' },
  { d: '2026-11-24', t: 'Öğretmenler Günü', k: 'bilgi' },
  { d: '2027-01-01', t: 'Yılbaşı (resmî tatil)', k: 'tatil' },
  { d: '2027-01-22', t: '1. dönem sona eriyor (karne)', k: 'bitis' },
  { d: '2027-01-25', e: '2027-02-05', t: 'Yarıyıl tatili', k: 'tatil', hafta: 'Yarıyıl (Şubat) Tatili (25 Ocak - 5 Şubat)' },
  { d: '2027-02-01', e: '2027-02-05', t: 'Şubat mesleki çalışma (yarıyıl 2. hafta)', k: 'mesleki' },
  { d: '2027-02-08', t: '2. dönem başlıyor', k: 'baslangic' },
  { d: '2027-03-08', e: '2027-03-12', t: '2. dönem ara tatili', k: 'tatil', hafta: '2. Ara Tatil (8-12 Mart)' },
  { d: '2027-03-08', e: '2027-03-11', t: 'Ramazan Bayramı (8 Mart arife, yarım gün)', k: 'tatil' },
  { d: '2027-04-23', t: 'Ulusal Egemenlik ve Çocuk Bayramı', k: 'tatil' },
  { d: '2027-05-01', t: 'Emek ve Dayanışma Günü', k: 'tatil' },
  { d: '2027-05-15', e: '2027-05-19', t: 'Kurban Bayramı (15 Mayıs arife)', k: 'tatil' },
  { d: '2027-05-19', t: 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı', k: 'tatil' },
  { d: '2027-06-25', t: 'Ders yılı sona eriyor (karne)', k: 'bitis' },
  { d: '2027-06-28', e: '2027-07-09', t: 'Haziran mesleki çalışma dönemi', k: 'mesleki' },
];
// İlköğretim kurumları haftalık ders çizelgesi (TTK 09/05/2025-04): ders adı ve okutulduğu sınıflar.
// z: zorunlu ders. Seçmeli dersler 5-8. sınıflarda modülerdir (çizelgedeki sınıflar esas alındı).
export const DERS_CIZELGESI = [
  { d: 'Türkçe', z: 1, s: [1, 2, 3, 4, 5, 6, 7, 8] }, { d: 'Matematik', z: 1, s: [1, 2, 3, 4, 5, 6, 7, 8] },
  { d: 'Hayat Bilgisi', z: 1, s: [1, 2, 3] }, { d: 'Fen Bilimleri', z: 1, s: [3, 4, 5, 6, 7, 8] },
  { d: 'Sosyal Bilgiler', z: 1, s: [4, 5, 6, 7] }, { d: 'T.C. İnkılap Tarihi ve Atatürkçülük', z: 1, s: [8] },
  { d: 'Yabancı Dil', z: 1, s: [2, 3, 4, 5, 6, 7, 8] }, { d: 'Din Kültürü ve Ahlak Bilgisi', z: 1, s: [4, 5, 6, 7, 8] },
  { d: 'Görsel Sanatlar', z: 1, s: [1, 2, 3, 4, 5, 6, 7, 8] }, { d: 'Müzik', z: 1, s: [1, 2, 3, 4, 5, 6, 7, 8] },
  { d: 'Beden Eğitimi ve Oyun', z: 1, s: [1, 2, 3, 4] }, { d: 'Beden Eğitimi ve Spor', z: 1, s: [5, 6, 7, 8] },
  { d: 'Teknoloji ve Tasarım', z: 1, s: [7, 8] }, { d: 'Trafik Güvenliği', z: 1, s: [4] },
  { d: 'Bilişim Teknolojileri ve Yazılım', z: 1, s: [5, 6] }, { d: 'Rehberlik ve Yönlendirme', z: 1, s: [5, 6, 7, 8] },
  { d: 'İnsan Hakları, Vatandaşlık ve Demokrasi', z: 1, s: [4] },
  { d: 'Matematik ve Bilim Uygulamaları', s: [6, 7] }, { d: 'Okuma Becerileri', s: [5, 6] },
  { d: 'Yazarlık ve Yazma Becerileri', s: [5, 6, 7, 8] }, { d: 'Yaşayan Diller ve Lehçeler', s: [5, 6, 7, 8] },
  { d: 'Yabancı Dil (seçmeli)', s: [5, 6, 7, 8] }, { d: 'Çevre Eğitimi ve İklim Değişikliği', s: [6, 7, 8] },
  { d: 'Şehrimiz', s: [5, 6, 7, 8] }, { d: 'Hukuk ve Adalet', s: [6, 7, 8] }, { d: 'Düşünme Eğitimi', s: [7, 8] },
  { d: 'Robotik Kodlama', s: [5, 6] }, { d: 'Yapay Zekâ Uygulamaları', s: [7, 8] },
  { d: 'Proje Tasarımı ve Uygulamaları', s: [5, 6, 7] }, { d: 'Okul Temelli Sosyal Sorumluluk Çalışmaları', s: [6, 7, 8] },
  { d: 'Medya Okuryazarlığı', s: [7, 8] }, { d: 'Afet Bilinci', s: [5, 6, 7] }, { d: 'Temel Yaşam Becerileri', s: [5, 6, 7, 8] },
  { d: 'Türk Sosyal Hayatında Aile', s: [5, 6, 7, 8] }, { d: 'Kur\'an-ı Kerim', s: [5, 6, 7, 8] },
  { d: 'Peygamberimizin Hayatı', s: [5, 6, 7, 8] }, { d: 'Temel Dinî Bilgiler', s: [5, 6, 7, 8] },
  { d: 'Kültür ve Medeniyetimize Yön Verenler', s: [5, 6, 7, 8] }, { d: 'Ahlak ve Vatandaşlık Eğitimi', s: [5, 6, 7, 8] },
  { d: 'Görgü Kuralları ve Nezaket', s: [5, 6, 7, 8] }, { d: 'Müzik (seçmeli)', s: [5, 6, 7, 8] },
  { d: 'Spor ve Fizikî Etkinlikler', s: [5, 6, 7, 8] }, { d: 'Oyun ve Oyun Etkinlikleri', s: [5, 6, 7] },
  { d: 'Dijital Sanatlar', s: [6, 7] }, { d: 'Masal ve Destanlarımız', s: [5, 6, 7, 8] },
  { d: 'Geleneksel Sanatlar', s: [6, 7] }, { d: 'Halk Oyunları', s: [5, 6, 7, 8] },
];
// Belirli gün ve haftalar (2026-2027, haftanın Pazartesi tarihine göre)
export const BELIRLI_GUNLER = {"2026-09-14": "Gaziler Günü", "2026-09-28": "Hayvanları Koruma Günü", "2026-10-05": "Ahilik Kültürü Haftası", "2026-10-26": "Cumhuriyet Bayramı", "2026-11-02": "Kızılay Haftası\nOrgan Bağışı Haftası\nLösemili Çocuklar Haftası", "2026-11-09": "Atatürk Haftası\nAfet Eğitimi Hazırlık Günü (12 Kasım)", "2026-11-23": "Öğretmenler Günü", "2026-11-30": "Dünya Engelliler Günü", "2026-12-07": "İnsan Hakları ve Demokrasi Haftası", "2026-12-14": "Tutum, Yatırım ve Türk Malları Haftası", "2027-01-11": "Enerji Tasarrufu Haftası", "2027-02-22": "Vergi Haftası", "2027-03-01": "Yeşilay Haftası\nGirişimcilik Haftası", "2027-03-15": "Türk Dünyası ve Toplulukları Haftası\nŞehitler Günü", "2027-03-29": "Dünya Otizm Farkındalık Günü\nKütüphaneler Haftası", "2027-04-05": "Kişisel Verileri Koruma Günü", "2027-04-19": "23 Nisan Ulusal Egemenlik ve Çocuk Bayramı", "2027-04-26": "Kût´ül Amâre Zaferi", "2027-05-03": "Trafik ve İlkyardım Haftası\nAnneler Günü", "2027-05-10": "Engelliler Haftası", "2027-05-17": "Atatürk'ü Anma ve Gençlik ve Spor Bayramı", "2027-05-24": "Etik Günü\nİstanbul´un Fethi", "2027-06-07": "Çevre ve İklim Değişikliği Haftası"};
export const DONEM1 = ['2026-09-14', '2027-01-22'];
export const DONEM2 = ['2027-02-08', '2027-06-25'];

const mv = (no, tur = 1, tertip = 5) => `https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=${no}&MevzuatTur=${tur}&MevzuatTertip=${tertip}`;

// Mevzuat — her öğretmenin bilmesi gerekenler
export const MEVZUAT = [
  { g: 'Kanunlar', items: [
    { t: '1739 sayılı Millî Eğitim Temel Kanunu', u: mv(1739), n: 'Türk millî eğitiminin amaçları, temel ilkeleri, öğretmenlik mesleği.' },
    { t: '222 sayılı İlköğretim ve Eğitim Kanunu', u: mv(222, 1, 4), n: 'Zorunlu ilköğretim, okul ve veli yükümlülükleri.' },
    { t: '7528 sayılı Öğretmenlik Meslek Kanunu', u: mv(7528), n: 'Öğretmenlik mesleği, kariyer basamakları, Millî Eğitim Akademisi (2024).' },
    { t: '657 sayılı Devlet Memurları Kanunu', u: mv(657), n: 'Memur hak ve ödevleri, izinler, disiplin (md. 125), yasaklar.' },
    { t: '4483 sayılı Memurlar ve Diğer Kamu Görevlilerinin Yargılanması Hk. Kanun', u: mv(4483), n: 'Görev suçlarında soruşturma izni.' },
    { t: '6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK)', u: mv(6698), n: 'Öğrenci/veli verisi, fotoğraf ve paylaşım kuralları.' },
    { t: '5395 sayılı Çocuk Koruma Kanunu', u: mv(5395), n: 'Korunma ihtiyacı olan çocuk, bildirim yükümlülüğü.' },
    { t: '4688 sayılı Kamu Görevlileri Sendikaları ve Toplu Sözleşme Kanunu', u: mv(4688), n: 'Sendikal haklar, işyeri temsilcisi.' },
  ]},
  { g: 'Yönetmelikler', items: [
    { t: 'Okul Öncesi Eğitim ve İlköğretim Kurumları Yönetmeliği', u: 'https://www.mevzuat.gov.tr/Metin.Aspx?MevzuatKod=7.5.19942&MevzuatIliski=0', n: 'Ortaokul işleyişi, zümre ve şube öğretmenler kurulu, nöbet, ödül-disiplin.' },
    { t: 'Ortaöğretim Kurumları Yönetmeliği', u: mv(18812, 7), n: 'Lise işleyişi, sınavlar, devam-devamsızlık.' },
    { t: 'Ölçme ve Değerlendirme Yönetmeliği', u: mv(40317, 7), n: 'Yazılı, performans, proje, ortak sınav kuralları.' },
    { t: 'Özel Eğitim Hizmetleri Yönetmeliği', u: mv(24736, 7), n: 'BEP, BEP geliştirme birimi, kaynaştırma/bütünleştirme.' },
    { t: 'Rehberlik ve Psikolojik Danışma Hizmetleri Yönetmeliği', u: mv(34760, 7), n: 'Sınıf rehber öğretmeninin görevleri.' },
    { t: 'Eğitim Kurumları Sosyal Etkinlikler Yönetmeliği', u: 'https://www.mevzuat.gov.tr/Metin.Aspx?MevzuatKod=7.5.23639&MevzuatIliski=0', n: 'Kulüpler, toplum hizmeti, geziler, veli izinleri.' },
    { t: 'Aday Öğretmenlik ve Öğretmenlik Mesleği Kariyer Basamakları Yönetmeliği', u: mv(41110, 7), n: 'Uzman/başöğretmen, aday öğretmen süreci.' },
    { t: 'Öğretmenlerin Atama ve Yer Değiştirme Yönetmeliği', u: mv(43919, 7), n: 'Tayin, norm fazlası, il içi/iller arası.' },
    { t: 'Personeli Hizmet İçi Eğitim Yönetmeliği', u: mv(39417, 7), n: 'ÖBA, mesleki gelişim, seminerler.' },
    { t: 'Disiplin Amirleri Yönetmeliği', u: mv(39223, 7), n: 'Disiplin amirleri ve kurulları.' },
    { t: 'Teftiş Kurulu Yönetmeliği', u: mv(40142, 7), n: 'Denetim, rehberlik, soruşturma süreçleri.' },
    { t: 'Ders Kitapları ve Eğitim Araçları Yönetmeliği', u: mv(39000, 7), n: 'Ders kitabı, yardımcı kaynak kullanımı.' },
    { t: 'Yönetici ve Öğretmenlerin Norm Kadrolarına İlişkin Yönetmelik', u: 'https://www.mevzuat.gov.tr/Metin.Aspx?MevzuatKod=21.5.20146459&MevzuatIliski=0', n: 'Norm kadro, ders yükü.' },
  ]},
  { g: 'Resmî kaynaklar', items: [
    { t: 'MEB Mevzuat — tüm yönetmelikler listesi', u: 'https://www.meb.gov.tr/mevzuat/liste.php?ara=6', n: 'Güncel liste; yeni yönetmelikler önce burada görünür.' },
    { t: 'Resmî Gazete', u: 'https://www.resmigazete.gov.tr', n: 'Günlük yayımlanan değişiklikler.' },
    { t: 'MEB Teftiş Kurulu Başkanlığı', u: 'https://tkb.meb.gov.tr', n: 'Müfettiş rehberlik ve denetim kılavuzları, öğretmen izleme formları.' },
    { t: 'Türkiye Yüzyılı Maarif Modeli — öğretim programları', u: 'https://tymm.meb.gov.tr', n: 'Güncel öğretim programları ve öğretmen kılavuz kitapları.' },
  ]},
];

// Uygulama bağlantıları (kullanıcı Ayarlar'dan kendi bağlantılarını ekleyebilir)
export const BAGLANTILAR = [
  { g: 'MEB sistemleri', items: [
    { t: 'MEBBİS', u: 'https://mebbis.meb.gov.tr' },
    { t: 'e-Okul', u: 'https://e-okul.meb.gov.tr' },
    { t: 'EBA', u: 'https://www.eba.gov.tr' },
    { t: 'MEBİ', u: 'https://mebi.eba.gov.tr/' },
    { t: 'ÖBA', u: 'https://www.oba.gov.tr' },
    { t: 'Teftiş Kurulu', u: 'https://tkb.meb.gov.tr' },
    { t: 'TYMM programlar', u: 'https://tymm.meb.gov.tr' },
    { t: 'Ölçme materyalleri (ODSGM)', u: 'https://odsgm.meb.gov.tr' },
    { t: 'Yenilikçi Sınıf (MEB)', u: 'https://www.meb.gov.tr/egitimde-yenilikci-sinif-donemi/haber/31609/tr' },
  ]},
  { g: 'Üretim araçları', items: [
    { t: 'Canva Eğitim', u: 'https://www.canva.com/education/' },
    { t: 'Padlet', u: 'https://padlet.com' },
    { t: 'Gmail', u: 'https://mail.google.com' },
    { t: 'Google Takvim', u: 'https://calendar.google.com' },
    { t: 'Google Drive', u: 'https://drive.google.com' },
    { t: 'Wordwall', u: 'https://wordwall.net/tr' },
    { t: 'LearningApps', u: 'https://learningapps.org' },
    { t: 'Kahoot', u: 'https://kahoot.com' },
    { t: 'Quizizz (Wayground)', u: 'https://wayground.com' },
    { t: 'Mentimeter', u: 'https://www.mentimeter.com' },
  ]},
  { g: 'Pardus ve ücretsiz uygulamalar', items: [
    { t: 'Pardus ETAP', u: 'https://www.pardus.org.tr/etap/' },
    { t: 'Scratch', u: 'https://scratch.mit.edu' },
    { t: 'Code.org', u: 'https://code.org' },
    { t: 'Tinkercad', u: 'https://www.tinkercad.com' },
    { t: 'Inkscape', u: 'https://inkscape.org' },
    { t: 'GIMP', u: 'https://www.gimp.org' },
    { t: 'Krita', u: 'https://krita.org' },
    { t: 'GeoGebra', u: 'https://www.geogebra.org' },
    { t: 'PhET simülasyonları', u: 'https://phet.colorado.edu/tr/' },
  ]},
];

// Öğretmen dosyası evrak kataloğu. zaman: eylul | ekim | subat | haziran | surekli
export const EVRAK = [
  { k: 'yillik', t: 'Yıllık planlar (her sınıf/ders)', z: ['eylul'], s: '2026-09-18', d: 'TYMM öğretim programına göre haftalık ünite, konu, öğrenme çıktısı ve süre.', ai: true },
  { k: 'takvim', t: 'Eğitim-öğretim yılı çalışma takvimi', z: ['eylul'], s: '2026-09-14', d: 'Uygulamada hazır. Okulun kendi etkinlikleri eklenebilir.' },
  { k: 'program', ist: true, t: 'Haftalık ders programı', z: ['eylul', 'subat'], s: '2026-09-18', d: 'Okul idaresinin verdiği program. Ayarlar > Ders programı.' },
  { k: 'zumre_basi', ders: 1, sab: 'zumre-okul-basi', t: 'Sene başı (1.) zümre öğretmenler kurulu tutanağı', z: ['eylul'], s: '2026-09-11', d: 'Gündem maddeleri, alınan kararlar, imzalar. Kutudaki maddelerin fotoğrafını yükleyin.', ai: true },
  { k: 'okul_zumre', ders: 1, sab: 'zumre-il-basi', t: 'Okul zümre başkanlar kurulu kararları', z: ['eylul'], s: '2026-09-25', d: 'Zümre başkanıysanız.', ai: true },
  { k: 'sok1', ders: 1, sube: 1, sab: 'sok-1', t: '1. dönem şube öğretmenler kurulu (ŞÖK) tutanağı', z: ['ekim'], s: '2026-10-30', d: 'Şube bazında başarı, devam, rehberlik, BEP durumları.', ai: true },
  { k: 'bep', ders: 1, sab: 'bep-plan', t: 'BEP planları (kaynaştırma/bütünleştirme)', z: ['ekim', 'subat'], s: '2026-10-16', d: 'Özel Eğitim Hizmetleri Yön. Öğrenci adı yerine baş harf kullanın.', ai: true },
  { k: 'rehberlik', t: 'Sınıf rehberlik planı ve faaliyet raporu', z: ['eylul', 'haziran'], s: '2026-09-25', d: 'Sınıf rehber öğretmeniyseniz.', ai: true, g: 'Sınıf rehberlik yıllık çalışma planı (aylık etkinlik tablosu: ay, kazanım/etkinlik, süre) ve yıl sonu faaliyet raporu taslağı. Rehberlik ve Psikolojik Danışma Hizmetleri Yönetmeliği ve okul rehberlik programına uygun.' },
  { k: 'kulup', t: 'Sosyal etkinlik / kulüp yıllık çalışma planı', z: ['eylul'], s: '2026-10-02', d: 'Kulüp seçin; yıllık plan, tutanak, formlar ve rapor hazırlanır.', ai: true, kulup: true },
  { k: 'veli', t: 'Veli toplantısı tutanakları', z: ['ekim', 'subat'], s: '2026-10-23', d: 'Gündem, katılım, kararlar.', ai: true, g: 'Sınıf veli toplantısı tutanağı: gündem maddeleri, görüşmeler, kararlar, katılım tablosu (veli adı yerine sıra no ve alan).' },
  { k: 'dyk', ders: 1, t: 'DYK / İYEP planları', z: ['ekim'], s: '2026-10-30', d: 'Görevliyseniz.', ai: true, g: 'Destekleme ve yetiştirme kursu (DYK) ders planı / yıllık kurs planı tablosu ve kurs devam çizelgesi şablonu.' },
  { k: 'olcme', t: 'Yazılı soruları, cevap anahtarı ve madde analizi', z: ['surekli'], d: 'Sorular bölümünden hazırlanır, burada arşivlenir.' },
  { k: 'performans', ders: 1, t: 'Performans görevi / proje yönergeleri ve dereceli puanlama anahtarı', z: ['ekim', 'subat'], s: '2026-10-30', d: 'Ölçme ve Değerlendirme Yönetmeliği.', ai: true, g: 'Öğretmenin girdiği dersler için performans görevi yönergesi ve dereceli puanlama anahtarı (ölçüt, puan aralıkları tablosu).' },
  { k: 'gunluk', t: 'Günlük ders planları', z: ['surekli'], d: 'Dersler bölümünde her gün otomatik.' },
  { k: 'nobet', ist: true, t: 'Nöbet çizelgesi ve nöbet defteri notları', z: ['eylul', 'subat'], s: '2026-09-18', d: 'İdarenin çizelgesi.' },
  { k: 'zumre_ara', ders: 1, sab: 'zumre-il-orta', t: '2. dönem başı (2.) zümre toplantı tutanağı', z: ['subat'], s: '2027-02-12', d: '1. dönem değerlendirmesi, 2. dönem kararları.', ai: true },
  { k: 'sok2', ders: 1, sube: 1, sab: 'sok-1', t: '2. dönem şube öğretmenler kurulu tutanağı', z: ['subat'], s: '2027-03-26', d: '', ai: true },
  { k: 'zumre_sonu', ders: 1, sab: 'zumre-ilce-sonu', t: 'Ders yılı sonu (3.) zümre toplantı tutanağı', z: ['haziran'], s: '2027-06-30', d: 'Yıl sonu değerlendirmesi, gelecek yıl önerileri.', ai: true },
  { k: 'mesleki', t: 'Mesleki çalışma programı ve raporu', z: ['eylul', 'haziran'], s: '2026-09-11', d: 'Eylül ve Haziran mesleki çalışma dönemleri.', ai: true, g: 'Mesleki çalışma programı (gün gün tarih, saat, konu, yer tablosu) ve mesleki çalışma raporu. Eylül dönemi ve Haziran dönemi için ayrı bölümler; MEB mesleki çalışma programı yazısına uygun.' },
  { k: 'kisisel', ist: true, t: 'Öğretmen kişisel gelişim / ÖBA sertifikaları', z: ['surekli'], d: 'Aldığınız eğitimlerin belgeleri.' },
];

// Öğrenci kulüpleri: TYMM Sosyal Etkinlikler Politika Belgesi (Ekim 2026) 48 kulüp, 8'i zorunlu
export const KULUPLER_ZORUNLU = ['Kızılay Kulübü', 'Yeşilay Kulübü', 'Beyazay Kulübü', 'Siberay Kulübü', 'Tarih ve Kültürel Miras Kulübü', 'Tabiat ve Yaşanabilir Çevre Kulübü', 'Sağlıklı Yaşam ve Fiziksel Aktivite Kulübü', 'Yaşam Becerileri Kulübü'];
// TYMM Sosyal Etkinlikler Politika Belgesi (2026) ile belirlenen diğer kulüpler
export const KULUPLER_DIGER = ['Afet Farkındalığı Kulübü', 'Ahilik ve Fütüvvet Kulübü', 'Akıl ve Zekâ Oyunları Kulübü', 'Analoji ve Tasarım Kulübü', 'Ata Sporları Kulübü', 'Bilim ve Teknoloji Kulübü', 'ÇEDES Kulübü', 'Çocuk Oyunları Kulübü', 'Demokrasi ve İnsan Hakları Kulübü', 'Dijital Beceriler Kulübü', 'Dijital Sanatlar Kulübü', 'Dijital Vatandaşlık Kulübü', 'Dil, Hitabet ve İletişim Kulübü', 'Diplomasi ve Müzakere Kulübü', 'Edebiyat ve Yazarlık Kulübü', 'Felsefe ve Münazara Kulübü', 'Fotoğrafçılık ve Film Kulübü', 'Geleneksel Sanatlar Kulübü', 'Gezi ve Turizm Kulübü', 'Girişimcilik ve Üretkenlik Kulübü', 'Görsel Sanatlar Kulübü', 'Halk Oyunları Kulübü', 'Havacılık ve Uzay Kulübü', 'İyilik Hareketi Kulübü', 'İzcilik ve Doğa Sporları Kulübü', 'Kapsayıcı Yaşam Kulübü', 'Kültür ve Yayıncılık Kulübü', 'Matematik Kulübü', 'Medeniyet ve Düşünce Kulübü', 'Medya ve Bilgi Okuryazarlığı Kulübü', 'Mesleki Tanıtım ve Mesleki Gelişim Kulübü', 'Müzik Kulübü', 'Nezaket Hareketi Kulübü', 'Proje ve Araştırma Kulübü', 'Sahne Sanatları Kulübü', 'Sıfır Atık Kulübü', 'Sosyal Bilimler Kulübü', 'Spor Kulübü', 'Tasarım ve Mühendislik Kulübü', 'Trafik ve İlkyardım Kulübü', 'Yapay Zekâ Kulübü'];
export const KULUP_BELGELERI = [
  ['yillik', 'Kulüp yıllık çalışma planı', 'Ay ay tarih, amaç ve yapılacak etkinlikler tablosu; danışman öğretmen imzası ve okul müdürü onayı (Sosyal Etkinlikler uygulama kılavuzu EK-2 biçimi).'],
  ['ilk', 'İlk toplantı ve görev dağılımı tutanağı', 'Kulübün ilk toplantısı: gündem, başkan ve yönetim seçimi, görev dağılımı tablosu (öğrenci adı yerine okul no ve sınıf alanı), kararlar.'],
  ['faaliyet', 'Faaliyet bilgi formu', 'Kulüp adı, danışman, ekip, etkinlik türü, içerik özeti, planlanan tarihler (EK-8 biçimi). Dönem içinde yapılacak 3 örnek etkinlik.'],
  ['degerlendirme', 'Öğrenci değerlendirme formu', 'Planlamaya katkı, sorumluluk, araç-gereç kullanımı, görevi tamamlama, iletişim, yeni fikir önerme gibi ölçütlerle değerlendirme tablosu (EK-7 biçimi).'],
  ['veli', 'Veli izin belgesi', 'Etkinlik adı, tarihleri, öğrenci bilgileri ve sağlık durumu için boş alanlar, veli onayı ve KVKK aydınlatma (EK-9 ve EK-10 biçimi).'],
  ['rapor', 'Dönem sonu kulüp faaliyet raporu', 'Dönemde yapılan etkinlikler tablosu, katılım, kazanımlar, sorunlar ve öneriler; e-Okul Sosyal Etkinlik Modülüne girilecek bilgilerin özeti.'],
];

export const DONEM_ADI = { eylul: 'Sene başı (Eylül)', ekim: 'Ekim', subat: 'Dönem başı (Şubat)', haziran: 'Yıl sonu (Haziran)', surekli: 'Sürekli' };

export const KATEGORI = [
  ['ders', 'Ders'], ['evrak', 'Evrak'], ['toplanti', 'Toplantı'], ['nobet', 'Nöbet'], ['veli', 'Veli'], ['yegitek', 'YEĞİTEK'], ['diger', 'Diğer'],
];

export const OYUN_TURLERI = [
  { k: 'quiz', t: 'Bilgi yarışması', d: 'İki takım, çoktan seçmeli, puan tablosu.' },
  { k: 'dy', t: 'Doğru mu, yanlış mı?', d: 'Hızlı tur, büyük butonlar.' },
  { k: 'eslestir', t: 'Eşleştirme', d: 'Kavram ve anlamını eşleştir.' },
  { k: 'kelime', t: 'Gizli kelime', d: 'İpucundan kelimeyi harf harf aç.' },
];

// TYMM öğretim programları (tymm.meb.gov.tr). Plan üretirken ilgili program esas alınır.
export const TYMM_ANA = 'https://tymm.meb.gov.tr/ogretim-programlari/temel-egitim';
export const PROGRAMLAR = [
  { d: 'Bilişim Teknolojileri ve Yazılım', u: 'https://tymm.meb.gov.tr/ogretim-programlari/ders/bilisim-teknolojileri-ve-yazilim-dersi' },
  { d: 'Dijital Sanatlar', u: 'https://tymm.meb.gov.tr/ogretim-programlari/ders/ortaokul-dijital-sanatlar-dersi', pdf: 'https://tymm.meb.gov.tr/assets/pdf/dijital-sanatlar-dersi_20260819_070938_522.pdf' },
  { d: 'Robotik Kodlama', u: 'https://tymm.meb.gov.tr/ortaokul-robotik-kodlama-dersi/unite/1576' },
  { d: 'Yapay Zekâ Uygulamaları', u: 'https://tymm.meb.gov.tr/ortaokul-yapay-zeka-uygulamalari-dersi/unite/1521' },
  { d: 'Fen Bilimleri', u: 'https://tymm.meb.gov.tr/ogretim-programlari/ders/fen-bilimleri-dersi' },
  { d: 'Görsel Sanatlar', u: 'https://tymm.meb.gov.tr/ogretim-programlari/ders/gorsel-sanatlar-dersi-temel-egitim' },
  { d: 'Beden Eğitimi ve Spor', u: 'https://tymm.meb.gov.tr/ogretim-programlari/ders/beden-egitimi-ve-spor-temel-egitim' },
  { d: 'Düşünme Eğitimi', u: 'https://tymm.meb.gov.tr/ogretim-programlari/ders/ortaokul-dusunme-egitimi-dersi' },
  { d: 'Çevre Eğitimi ve İklim Değişikliği', u: 'https://tymm.meb.gov.tr/ogretim-programlari/ders/ortaokul-cevre-egitimi-ve-iklim-degisikligi-dersi' },
  { d: 'Afet Bilinci', u: 'https://tymm.meb.gov.tr/ogretim-programlari/ders/ortaokul-afet-bilinci-dersi' },
  { d: 'Ortaokul Türkçe (program PDF)', u: 'https://tymm.meb.gov.tr/upload/program/2024programtur5678Onayli.pdf' },
];
export function programFor(ders = '') {
  const n = String(ders).toLocaleLowerCase('tr');
  return PROGRAMLAR.find(p => n && (n.includes(p.d.toLocaleLowerCase('tr').split(' (')[0]) || p.d.toLocaleLowerCase('tr').includes(n.replace(/ i+$/, ''))));
}

// MEB Öğretmen İzleme ve Değerlendirme Kılavuzu (Teftiş Kurulu, 2025): 8 izleme alanı
export const IZLEME_KILAVUZU = 'https://tkb.meb.gov.tr/meb_iys_dosyalar/2025_07/22110939_ogretmenizlemevedegerlendirmekilavuzu.pdf';
export const IZLEME_ALANLARI = [
  ['Planlama', 'Öğretim programına uygun yıllık ve günlük planlama; planlar zümreyle uyumlu.', ['yillik', 'gunluk', 'zumre_basi']],
  ['Konu alan ve alan eğitimi bilgisi', 'Konu bilgisi, alan becerisi ve öğretim bilgisi.', []],
  ['Öğrenciyi tanıma', 'Gelişim özellikleri ve bireysel farklılıklar; BEP, ŞÖK kararları.', ['bep', 'sok1']],
  ['Öğrenme ortamları ve materyal', 'Güvenli, etkileşimli ortam; materyal ve teknoloji kullanımı.', []],
  ['Öğrenme ve öğretme süreci', 'Aktif öğrenme stratejileri, farklılaştırma.', ['gunluk']],
  ['Ölçme ve değerlendirme', 'Çeşitli, adil ölçme araçları; geri bildirim; yazılı ve performans kanıtları.', ['olcme', 'performans']],
  ['İletişim ve işbirliği', 'Yönetim, meslektaş, öğrenci ve velilerle iletişim.', ['veli']],
  ['Mesleki gelişim', 'Gelişim ihtiyacını belirleme, eğitimlere katılım.', ['kisisel', 'mesleki']],
];
