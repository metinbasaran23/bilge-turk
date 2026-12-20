// BİLGE TÜRK — okul takvimi hesapları
import { TAKVIM, DONEM1, DONEM2, EVRAK, PROGRAMLAR, TYMM_ANA } from './data.js';
import { parseYmd, ymd, monday, addDays, S, store, slug } from './core.js';

const TATIL_HAFTALARI = TAKVIM.filter(t => t.k === 'tatil' && t.e && (parseYmd(t.e) - parseYmd(t.d)) >= 3 * 864e5);

// Gün tatil mi? (resmî tatil, ara tatil, yarıyıl)
export function tatilMi(d) {
  const s = ymd(d);
  return TAKVIM.find(t => t.k === 'tatil' && s >= t.d && s <= (t.e || t.d));
}
export function donem(d = new Date()) {
  const s = ymd(d);
  if (s >= DONEM1[0] && s <= DONEM1[1]) return 1;
  if (s >= DONEM2[0] && s <= DONEM2[1]) return 2;
  return 0;
}
// Ders yılının kaçıncı haftası (tam tatil haftaları sayılmaz)
export function haftaNo(d = new Date()) {
  const start = parseYmd(DONEM1[0]), end = parseYmd(DONEM2[1]);
  const m = monday(d);
  if (m < start || m > end) return 0;
  let n = 0;
  for (let w = new Date(start); w <= m; w = addDays(w, 7)) {
    const s = ymd(w);
    const full = TATIL_HAFTALARI.some(t => s >= t.d && s <= t.e) || (s > DONEM1[1] && s < DONEM2[0]);
    if (!full) n++;
  }
  return n;
}
export function siradakiOlay(d = new Date()) {
  const s = ymd(d);
  return TAKVIM.filter(t => t.d > s && ['tatil', 'bitis', 'baslangic'].includes(t.k))[0];
}
export function gunFarki(a, b) { return Math.round((parseYmd(ymd(b)) - parseYmd(ymd(a))) / 864e5); }
export function donemIlerleme(d = new Date()) {
  const dn = donem(d) || (ymd(d) < DONEM2[0] ? 1 : 2);
  const [a, b] = dn === 1 ? DONEM1 : DONEM2;
  const p = (d - parseYmd(a)) / (parseYmd(b) - parseYmd(a));
  return Math.max(0, Math.min(1, p));
}

// Ders programı: [{g:0-4, bas:"13:10", bit:"13:50", sinif:"7/A", ders:"Dijital Sanatlar", yer:""}]
export function gununDersleri(d = new Date()) {
  const g = (d.getDay() + 6) % 7;
  return (S().program || []).filter(p => +p.g === g).sort((a, b) => a.bas.localeCompare(b.bas));
}
export function simdikiDers(d = new Date()) {
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const list = tatilMi(d) ? [] : gununDersleri(d);
  const now = list.find(p => p.bas <= hm && hm < (p.bit || p.bas));
  const next = list.find(p => p.bas > hm);
  return { now, next, list };
}

// Yıllık plandan bu haftanın satırı
export function haftaSatiri(y, d = new Date()) {
  const s = ymd(d);
  const rows = y.weeks || [];
  let r = rows.find(w => w.bas && s >= w.bas && s <= (w.bit || ymd(addDays(parseYmd(w.bas), 6))));
  if (!r) { const n = haftaNo(d); r = rows.find(w => +w.hafta === n); }
  return r;
}
// Ders adlarını esnek eşleştirir: "DS", "Dijital Sanat", "Dijital Sanatlar I" aynı derse gider.
const tok = s => slug(s || '').split('-').filter(w => w.length > 1 && !/^(i|ii|iii|iv|dersi|ders)$/.test(w));
export function dersBenzer(a, b) {
  const A = tok(a), B = tok(b);
  if (!A.length || !B.length) return 0;
  let n = A.filter(w => B.some(x => x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5)))).length;
  const ini = x => x.map(w => w[0]).join('');
  if (!n && (A.join('') === ini(B) || B.join('') === ini(A))) n = 1;
  return n;
}
// Dersin TYMM öğretim programı sayfası
export function programOf(ders) {
  let best = null, bs = 0;
  for (const p of PROGRAMLAR) { const sc = dersBenzer(ders, p.d.split(' (')[0]); if (sc > bs) { bs = sc; best = p; } }
  return best;
}
export function programSatiri(ders) {
  const p = programOf(ders);
  return p ? `Esas alınacak öğretim programı: ${p.d} (${p.pdf || p.u}). Öğrenme çıktılarını, süreç bileşenlerini ve kodlarını bu programdaki gibi kullan.`
    : `Esas alınacak öğretim programı: Türkiye Yüzyılı Maarif Modeli ${ders || ''} dersi (${TYMM_ANA} sayfasındaki ilgili ders). Öğrenme çıktılarını programdaki gibi kullan.`;
}
// Öğretmenin dersleri: ders programından kendiliğinden (sınıf düzeyi + ders), artı elle eklenenler.
const duzey = s => String(s || '').match(/\d+/)?.[0] || '';
export function yillikEslesen(sinif, ders) {
  let best = null, bs = 0;
  for (const y of store.list('yillik').filter(y => String(y.sinif) === duzey(sinif))) { const sc = dersBenzer(ders, y.ders); if (sc > bs) { bs = sc; best = y; } }
  return best;
}
export function dersListem() {
  const m = new Map();
  const ekle = (sinif, ders, sube, kaynak) => {
    const lvl = duzey(sinif); if (!lvl || !String(ders || '').trim()) return;
    const key = lvl + '|' + String(ders).trim().toLocaleLowerCase('tr');
    const x = m.get(key) || { sinif: lvl, ders: String(ders).trim(), subeler: [], kaynak };
    if (sube && !x.subeler.includes(sube)) x.subeler.push(sube);
    m.set(key, x);
  };
  for (const p of S().program || []) ekle(p.sinif, p.ders, p.sinif, 'program');
  for (const e of S().ekDersler || []) ekle(e.sinif, e.ders, '', 'ek');
  return [...m.values()].sort((a, b) => (a.sinif + a.ders).localeCompare(b.sinif + b.ders, 'tr')).map(x => ({ ...x, yillik: yillikEslesen(x.sinif, x.ders) }));
}
// Öğretmenin dersleri (yıllık planlar). Program ya da eklenen ders yoksa eski elle seçim; o da yoksa null.
export function secilenDersler() {
  const dl = dersListem();
  if (dl.length) return [...new Set(dl.map(x => x.yillik).filter(Boolean))];
  const sel = S().derslerim;
  return Array.isArray(sel) ? store.list('yillik').filter(y => sel.includes(y.id)) : null;
}
export const programDersleri = () => secilenDersler() || [];
export function yillikFor(sinif, ders) {
  const lvl = String(sinif || '').match(/\d+/)?.[0];
  const sec = secilenDersler();
  const hepsi = store.list('yillik').filter(y => String(y.sinif) === lvl);
  const ys = sec ? (hepsi.filter(y => sec.includes(y)).length ? hepsi.filter(y => sec.includes(y)) : hepsi) : hepsi;
  if (!ders) return ys[0];
  let best = null, bs = 0;
  for (const y of ys) { const sc = dersBenzer(ders, y.ders); if (sc > bs) { bs = sc; best = y; } }
  return best || (ys.length === 1 ? ys[0] : undefined);
}

// Bekleyen evrak: son tarihi 21 gün içinde ya da geçmiş, tamamlanmamış
export function bekleyenEvrak(d = new Date()) {
  const s = ymd(d), lim = ymd(addDays(d, 21));
  const st = Object.fromEntries(store.list('evrak').map(e => [e.id, e]));
  return EVRAK.filter(e => e.s && e.s <= lim && !['tamam', 'yok', 'hazir'].includes(st[e.k]?.durum))
    .map(e => ({ ...e, gecti: e.s < s, kayit: st[e.k] }))
    .sort((a, b) => a.s.localeCompare(b.s));
}

// Derse bağlı belgeler (zümre, ŞÖK, BEP…) için: öğretmenin dersleri ad ad, okuttuğu sınıf düzeyleri ve şubeleriyle.
export function dersGruplari() {
  const m = new Map();
  for (const x of dersListem()) {
    const k = x.ders.toLocaleLowerCase('tr');
    const g = m.get(k) || { ders: x.ders, duzeyler: [], subeler: [] };
    if (!g.duzeyler.includes(x.sinif)) g.duzeyler.push(x.sinif);
    for (const s of x.subeler) if (s && !g.subeler.includes(s)) g.subeler.push(s);
    m.set(k, g);
  }
  return [...m.values()].map(g => ({ ...g, duzeyler: g.duzeyler.sort((a, b) => a - b), subeler: g.subeler.sort((a, b) => a.localeCompare(b, 'tr', { numeric: true })) }));
}
export const subeDersi = sube => (S().program || []).find(p => p.sinif === sube)?.ders || '';

// Zümre toplantıları yılda üç kez: sene başı 1., ikinci dönem başı 2., ders yılı sonu 3. (Eğitim Kurulları ve Zümreleri Yönergesi)
export const ZUMRE_TOPLANTI = {
  zumre_basi: { no: 1, ad: '1. zümre toplantısı (sene başı, ders yılı başlamadan önce)' },
  zumre_ara: { no: 2, ad: '2. zümre toplantısı (ikinci dönem başı)' },
  zumre_sonu: { no: 3, ad: '3. zümre toplantısı (ders yılı sonu)' },
  okul_zumre: { no: 1, ad: 'sene başı (1.) toplantı' },
  sok1: { no: 1, ad: '1. dönem şube öğretmenler kurulu toplantısı' },
  sok2: { no: 2, ad: '2. dönem şube öğretmenler kurulu toplantısı' },
};
// Bugüne göre sıradaki zümre toplantısı: Ağustos–Kasım 1., Aralık–Nisan 2., Mayıs–Temmuz 3.
export function siradakiZumre(d = new Date()) {
  const ay = d.getMonth() + 1;
  return ay >= 8 && ay <= 11 ? 'zumre_basi' : (ay === 12 || ay <= 4) ? 'zumre_ara' : 'zumre_sonu';
}
