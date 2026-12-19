// Ünitelendirilmiş yıllık plan: okul haftaları, tatil satırları, belirli gün ve haftalar,
// MEB'de yaygın kullanılan sütunlarla tablo (ekranda ve Word'de aynı).
import { ymd, parseYmd, addDays, S } from './core.js';
import { TAKVIM, DONEM1, DONEM2, YIL, BELIRLI_GUNLER } from './data.js';

const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const TATIL = TAKVIM.filter(t => t.hafta);
const tatilOf = s => TATIL.find(t => s >= t.d && s <= (t.e || t.d));

// Pazartesi tarihleri: dönem başından ders yılı sonuna; tatil haftaları {tatil} olarak
function pazartesiler() {
  const out = [];
  for (let w = parseYmd(DONEM1[0]); ymd(w) <= DONEM2[1]; w = addDays(w, 7)) out.push(ymd(w));
  return out;
}
export function okulHaftalari() {
  let n = 0;
  return pazartesiler().filter(s => !tatilOf(s) && !(s > DONEM1[1] && s < DONEM2[0])).map(s => ({ hafta: ++n, bas: s, bit: ymd(addDays(parseYmd(s), 4)) }));
}
export function tarihEtiketi(bas, bit) {
  const a = parseYmd(bas), b = parseYmd(bit || ymd(addDays(a, 4)));
  const g = d => String(d.getDate()).padStart(2, '0');
  return a.getMonth() === b.getMonth() ? `${g(a)}-${g(b)} ${AY[a.getMonth()]}` : `${g(a)} ${AY[a.getMonth()]}-${g(b)} ${AY[b.getMonth()]}`;
}
export const belirliGun = bas => BELIRLI_GUNLER[bas] || '';

export const SUTUNLAR = ['TARİH', 'HAFTA', 'SAAT', 'TEMA / ÜNİTE', 'İÇERİK ÇERÇEVESİ (KONU)', 'ÖĞRENME ÇIKTILARI VE SÜREÇ BİLEŞENLERİ', 'YÖNTEM VE TEKNİKLER', 'ARAÇ-GEREÇ', 'BECERİLER VE DEĞERLER', 'ÖLÇME VE DEĞERLENDİRME', 'AÇIKLAMA (BELİRLİ GÜN VE HAFTALAR)'];
const birles = (...a) => a.map(x => String(x || '').trim()).filter(Boolean).join('\n');
const buyuk = s => String(s || '').toLocaleUpperCase('tr');

// Yıllık planın belge blokları (belge.js biçimi: {p} paragraf, {t} tablo)
export function yillikBloklar(y) {
  const ws = y.weeks || [], kul = new Set();
  const bul = (s, n) => ws.find(w => w.bas === s) || ws.find(w => +w.hafta === n);
  const rows = [SUTUNLAR];
  let n = 0;
  for (const s of pazartesiler()) {
    const t = tatilOf(s);
    if (t) { if (!kul.has(t.d)) { kul.add(t.d); rows.push([t.hafta]); } continue; }
    if (s > DONEM1[1] && s < DONEM2[0]) continue;
    const w = bul(s, ++n) || {};
    rows.push([
      tarihEtiketi(s), `${n}. Hafta`, `${w.saat || y.saat || 2} Saat`, w.unite || '', w.konu || '',
      birles(w.cikti, w.surec), w.yontem || '', w.arac || '', birles(w.beceri, w.deger, w.okur), w.olcme || '',
      birles(w.aciklama, w.gun || belirliGun(s), w.not && w.not !== w.gun ? w.not : ''),
    ]);
  }
  rows.push([`${YIL} Eğitim-Öğretim Yılı Sonu`]);
  const ders = buyuk(y.ders);
  return [
    { p: `${YIL} EĞİTİM-ÖĞRETİM YILI`, c: 1 },
    { p: '[OKUL ADI]', c: 1 },
    { p: `${y.sinif}. SINIF ${ders} DERSİ ÜNİTELENDİRİLMİŞ YILLIK PLANI`, c: 1 },
    { t: rows, yillik: 1 },
    { p: `NOT: Bu ünitelendirilmiş yıllık plan; Talim ve Terbiye Kurulu Başkanlığının yayımladığı Türkiye Yüzyılı Maarif Modeli ${y.ders} dersi öğretim programı, ${YIL} Eğitim-Öğretim Yılı Çalışma Takvimi ve Atatürkçülük konularının öğretim esasları dikkate alınarak hazırlanmıştır. Okul temelli planlama süresi zümre öğretmenler kurulu kararına göre kullanılır.` },
    { t: [['Zümre Öğretmenleri', 'UYGUNDUR'], ['[ZÜMRE ÖĞRETMENİ AD SOYAD]\n[DERS ÖĞRETMENİ AD SOYAD]', '[ONAY TARİHİ]\n[OKUL MÜDÜRÜ AD SOYAD]\nOkul Müdürü']] },
  ];
}
export const yillikBaslik = y => `${y.sinif}. Sınıf ${y.ders} Yıllık Planı ${YIL}`;
export const yillikAlanlar = () => ({ ...(S().alanlar || {}) });

// Yapay zekâya istenen satır biçimi (oluşturma ve yükleme için ortak)
export const SATIR_JSON = `{"hafta":1,"unite":"tema/ünite adı","konu":"içerik çerçevesi","cikti":"öğrenme çıktısı kodu ve metni","surec":"süreç bileşenleri a) b) ...","yontem":"yöntem ve teknikler","arac":"araç-gereç","beceri":"öğrenme becerileri kodlarıyla","deger":"değerler kodlarıyla","okur":"okuryazarlık becerileri","olcme":"ölçme ve değerlendirme","aciklama":"varsa açıklama"}`;
export function satirOku(x, weeks) {
  const w = weeks.find(k => k.hafta === +x.hafta) || {};
  const r = { hafta: +x.hafta, bas: w.bas || '', bit: w.bit || '' };
  for (const k of ['unite', 'konu', 'cikti', 'surec', 'yontem', 'arac', 'beceri', 'deger', 'okur', 'olcme', 'aciklama', 'not']) if (x[k]) r[k] = String(x[k]).slice(0, 2000);
  if (+x.saat) r.saat = +x.saat;
  return r;
}
