// Belge üretimi: yapay zekâ resmî belgeyi blok yapısında (paragraf + tablo) hazırlar,
// öğretmenin dolduracağı yerleri [KÖŞELİ PARANTEZ] ile bırakır. Sonuç "belgeler" koleksiyonuna
// kaydedilir; Şablonlar düzenleyicisinde açılır ve Word olarak indirilir.
import { ask, store, S, slug, uid } from './core.js';
import { YIL, DONEM1, DONEM2 } from './data.js';
import { programSatiri, dersGruplari } from './okul.js';

export const docId = k => `${k}-${slug(YIL)}`;

const KURAL = `Belgeyi Türkiye'deki MEB okullarında kullanılan resmî biçimde hazırla.
Öğretmenin bilmen mümkün olmayan her bilgiyi (okul adı, il, ilçe, kişi adları, imzalar, toplantı tarihi ve saati, öğrenci baş harfleri, sayılar) köşeli parantez içinde BÜYÜK HARFLE alan olarak bırak: [OKUL ADI], [İLÇE ADI], [OKUL MÜDÜRÜ AD SOYAD], [ZÜMRE ÖĞRETMENİ AD SOYAD], [TOPLANTI TARİHİ], [ÖĞRENCİ BAŞ HARFLERİ] gibi. Aynı bilgi için her yerde aynı alan adını kullan. Gerçek kişi adı, öğrenci adı, T.C. kimlik no, telefon yazma.
Gündem maddeleri ve kararlar gibi içerik kısmını ise sen eksiksiz, ${YIL} eğitim-öğretim yılına ve güncel mevzuata uygun yaz. Tarih bilinen yerlerde (dönem başı ${DONEM1[0]}, 1. dönem sonu ${DONEM1[1]}, 2. dönem başı ${DONEM2[0]}, ders yılı sonu ${DONEM2[1]}) gerçek tarihi kullanabilirsin.
Yalnızca JSON döndür: {"baslik":"belgenin adı","kaynak":"dayandığın mevzuat ve kaynaklar, kısa","b":[ ... ]}
"b" blok listesidir. Paragraf: {"p":"metin","c":1} (c:1 ortalı başlık; sağa yaslı imza için "r":1). Satır sonu için \\n kullan.
Tablo: {"t":[["başlık1","başlık2"],["hücre","hücre"]]} — imza blokları ve form alanları için tablo kullan.`;

function baglam(ders, sube) {
  const s = S();
  if (ders) {
    const g = dersGruplari().find(x => x.ders.toLocaleLowerCase('tr') === ders.toLocaleLowerCase('tr'));
    const dz = g?.duzeyler.length ? g.duzeyler.map(x => x + '. sınıf').join(', ') : 'belirtilmedi';
    return `Bu belge YALNIZCA "${ders}" dersi içindir${sube ? ` ve ${sube} şubesi içindir` : ''}. Öğretmen bu dersi şu sınıf düzeylerinde okutuyor: ${dz}${g?.subeler.length ? ` (şubeler: ${g.subeler.join(', ')})` : ''}.
Belgede yalnızca bu dersten ve bu sınıf düzeylerinden söz et. Dersin okutulmadığı sınıf düzeylerinden (örneğin bu listede yoksa 8. sınıflardan) ve başka derslerden hiç söz etme, onlar için görüş ya da karar yazma. Zümrenin adı "${ders}" zümresidir. Örnek belgede başka bir ders adı ya da sınıf düzeyi geçiyorsa onu bu derse ve bu sınıflara göre değiştir.
Öğretmenin branşı: ${s.brans || 'belirtilmedi'}.
${programSatiri(ders)}`;
  }
  const siniflar = [...new Set((s.program || []).map(p => p.sinif))].join(', ');
  const dersler = [...new Set((s.program || []).map(p => p.ders))].filter(Boolean);
  return `Öğretmenin branşı: ${s.brans || 'belirtilmedi'}. Girdiği dersler: ${dersler.join(', ') || 'belirtilmedi'}. Sınıflar: ${siniflar || 'belirtilmedi'}. Görevleri: ${s.gorevler || 'belirtilmedi'}.
${dersler[0] ? programSatiri(dersler[0]) : ''}`;
}

const temizle = b => (Array.isArray(b) ? b : []).map(x => {
  if (x && typeof x.p === 'string') return { p: x.p, ...(x.c ? { c: 1 } : {}), ...(x.r ? { r: 1 } : {}) };
  if (x && Array.isArray(x.t)) { const t = x.t.filter(Array.isArray).map(r => r.map(c => String(c ?? ''))); return t.length ? { t, ...(x.bep ? { bep: 1 } : {}) } : null; }
  return null;
}).filter(Boolean);

const metin = b => b.map(x => x.p ?? (x.t || []).map(r => r.join(' | ')).join('\n')).join('\n');

// istek: ne hazırlanacak. taban: örnek şablon blokları (varsa). maddeler: öğretmenin gündem maddeleri.
// images: öğretmenin yüklediği şablon ya da gündem fotoğrafları. onText: ilerleme.
export async function belgeUret({ k, baslik, istek, taban, maddeler, images, evrak, ders, sube, toplanti, signal }) {
  const parts = [`Hazırlanacak belge: ${baslik}. ${istek || ''}`, baglam(ders, sube)];
  if (toplanti) parts.push(`Bu toplantı ${YIL} eğitim-öğretim yılının ${toplanti}. Belgenin başlığında ve metninde toplantının sırasını tam olarak böyle yaz; başka bir sıra numarası ya da dönem yazma.`);
  if (taban?.length) parts.push(`Okulda kullanılan örnek belge aşağıda. Biçimini, başlıklarını ve maddelerin sırasını büyük ölçüde KORU; içeriği ${YIL} yılına güncelle. Köşeli parantezli alanları koru:\n${metin(taban).slice(0, 14000)}`);
  if (maddeler?.trim()) parts.push(`Öğretmenin kendi gündem maddeleri / notları. Belgeyi BUNLARA GÖRE doldur, sırasını koru, her madde için görüşme ve karar yaz:\n${maddeler.trim().slice(0, 6000)}`);
  if (images?.length) parts.push('Öğretmen fotoğraf da ekledi. Fotoğraf bir form ya da şablonsa onun biçimini ve başlıklarını kullan; gündem maddeleri ise belgeyi onlara göre doldur. Fotoğraftaki kişi adlarını aktarma, yerine alan bırak.');
  parts.push(KURAL);
  const r = await ask(parts.join('\n\n'), { json: true, search: !images?.length, images, tier: 'complex', signal });
  const b = temizle(r?.b);
  if (!b.length) throw { message: 'Belge boş geldi, tekrar deneyin.' };
  const id = docId(k);
  const t = String(r.baslik || baslik).slice(0, 140);
  const old = store.get('belgeler', id);
  await store.save('belgeler', id, { sab: k, t, yil: YIL, v: old?.v || {}, b, b0: b, gen: true, evrak: evrak || '', ders: ders || '', sube: sube || '', kaynak: String(r.kaynak || 'Yapay zekâ, güncel mevzuat').slice(0, 300), created: old?.created || new Date().toISOString() });
  return { id, k, t, b };
}

export const yeniK = () => 'a-' + uid().slice(-8);
