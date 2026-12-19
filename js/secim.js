// Yazmak yerine seçmek: sınıf, şube, ders ve kulüp açılır listeleri.
// Ders listesi sınıf düzeyine göre MEB haftalık ders çizelgesinden gelir; önce öğretmenin kendi dersleri.
// "Diğer (yazarak)" seçilirse liste aynı kimlikli bir yazı kutusuna dönüşür, okuyan kod değişmez.
import { esc, S } from './core.js';
import { DERS_CIZELGESI, KULUPLER_ZORUNLU, KULUPLER_DIGER } from './data.js';

export const SUBELER = ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'H', 'I', 'İ', 'J', 'K'];
export const duzeyOf = s => String(s || '').match(/\d+/)?.[0] || '';
const kucuk = s => String(s || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
const ayni = (a, b) => kucuk(a) === kucuk(b) || kucuk(a).startsWith(kucuk(b)) || kucuk(b).startsWith(kucuk(a));

// Programdaki sınıf/şubeler ve dersler
export const programSiniflari = () => [...new Set((S().program || []).map(p => p.sinif).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr', { numeric: true }));
const programDersi = sinif => (S().program || []).find(p => p.sinif === sinif)?.ders || '';
const benimDerslerim = lvl => [...new Set([...(S().program || []).filter(p => duzeyOf(p.sinif) === lvl).map(p => p.ders), ...(S().ekDersler || []).filter(e => String(e.sinif) === lvl).map(e => e.ders)].filter(Boolean))];

function dersSecenekleri(lvl, val) {
  const ben = benimDerslerim(lvl);
  const z = DERS_CIZELGESI.filter(d => d.z && d.s.includes(+lvl)).map(d => d.d);
  const sc = DERS_CIZELGESI.filter(d => !d.z && d.s.includes(+lvl)).map(d => d.d);
  const hepsi = [...ben, ...z, ...sc];
  let sec = val && hepsi.find(d => ayni(d, val));
  const opt = d => `<option ${d === sec ? 'selected' : ''}>${esc(d)}</option>`;
  const grup = (ad, l) => (l.length ? `<optgroup label="${ad}">${l.map(opt).join('')}</optgroup>` : '');
  const ekstra = val && !sec ? `<option selected>${esc(val)}</option>` : '';
  if (!sec && !val) sec = ben[0];
  return `${ekstra}<option value="" ${!val && !sec ? 'selected' : ''}>Ders seçin</option>${grup('Derslerim', ben)}${grup('Zorunlu dersler', z.filter(d => !ben.some(b => ayni(b, d))))}${grup('Seçmeli dersler', sc.filter(d => !ben.some(b => ayni(b, d))))}<option value="__diger">Diğer (yazarak)</option>`;
}

// Sınıf düzeyi listesi. dersId verilirse düzey değişince o ders listesi yenilenir.
export function duzeySelect(id, val = '', dersId = '', aralik = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
  const v = duzeyOf(val);
  return `<select id="${id}" ${dersId ? `data-ders-for="${dersId}"` : ''} aria-label="Sınıf düzeyi"><option value="">Seçin</option>${aralik.map(i => `<option value="${i}" ${String(i) === v ? 'selected' : ''}>${i}. sınıf</option>`).join('')}</select>`;
}
export function dersSelect(id, sinif = '', val = '') {
  return `<select id="${id}" data-diger="1" aria-label="Ders">${dersSecenekleri(duzeyOf(sinif), val)}</select>`;
}
export function subeSelect(id, val = '') {
  return `<select id="${id}" aria-label="Şube"><option value="">Şube yok</option>${SUBELER.map(s => `<option ${s === val ? 'selected' : ''}>${s}</option>`).join('')}</select>`;
}
// Sınıf/şube: programdaki şubeler + düzeyler; ders listesini de bağlar
export function sinifSelect(id, val = '', dersId = '') {
  const sb = programSiniflari(), dz = [...new Set(sb.map(duzeyOf).filter(Boolean))];
  const tum = [...sb, ...[5, 6, 7, 8, 1, 2, 3, 4].map(String).filter(x => !dz.includes(x)).map(x => x + '. sınıf')];
  const ekstra = val && !tum.includes(val) ? `<option selected>${esc(val)}</option>` : '';
  return `<select id="${id}" data-diger="1" ${dersId ? `data-ders-for="${dersId}"` : ''} aria-label="Sınıf">${ekstra}<option value="" ${val ? '' : 'selected'}>Sınıf seçin</option>${sb.length ? `<optgroup label="Programımdaki sınıflar">${sb.map(s => `<option ${s === val ? 'selected' : ''}>${esc(s)}</option>`).join('')}</optgroup>` : ''}<optgroup label="Sınıf düzeyi">${tum.slice(sb.length).map(s => `<option ${s === val ? 'selected' : ''}>${esc(s)}</option>`).join('')}</optgroup><option value="__diger">Diğer (yazarak)</option></select>`;
}
export function kulupSelect(id, val = '') {
  const tum = [...KULUPLER_ZORUNLU, ...KULUPLER_DIGER];
  const ekstra = val && !tum.includes(val) ? `<option selected>${esc(val)}</option>` : '';
  const opt = k => `<option ${k === val ? 'selected' : ''}>${esc(k)}</option>`;
  return `<select id="${id}" data-diger="1" aria-label="Kulüp">${ekstra}<option value="" ${val ? '' : 'selected'}>Kulüp seçin</option><optgroup label="Her okulda zorunlu kulüpler">${KULUPLER_ZORUNLU.map(opt).join('')}</optgroup><optgroup label="Diğer kulüpler (TYMM)">${[...KULUPLER_DIGER].sort((a, b) => a.localeCompare(b, 'tr')).map(opt).join('')}</optgroup><option value="__diger">Diğer (yazarak)</option></select>`;
}

// Bir kez: tüm sayfalarda "Diğer" ve sınıf → ders bağlantısı
document.addEventListener('change', e => {
  const t = e.target;
  if (!(t instanceof HTMLSelectElement)) return;
  if (t.dataset.diger && t.value === '__diger') {
    const inp = document.createElement('input');
    inp.id = t.id; inp.placeholder = 'Yazın'; inp.setAttribute('aria-label', t.getAttribute('aria-label') || '');
    for (const k of Object.keys(t.dataset)) if (k !== 'diger') inp.dataset[k] = t.dataset[k];
    t.replaceWith(inp); inp.focus();
    return;
  }
  const hedef = t.dataset.dersFor && (t.closest('.modal, form, .card, tr, main') || document).querySelector('#' + CSS.escape(t.dataset.dersFor));
  if (hedef instanceof HTMLSelectElement) {
    const lvl = duzeyOf(t.value);
    hedef.innerHTML = dersSecenekleri(lvl, programDersi(t.value));
    hedef.dispatchEvent(new Event('change', { bubbles: true }));
  }
});

export const BRANSLAR = ['Bilişim Teknolojileri', 'Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Almanca', 'Arapça', 'Din Kültürü ve Ahlak Bilgisi', 'Görsel Sanatlar', 'Müzik', 'Beden Eğitimi ve Spor', 'Teknoloji ve Tasarım', 'Rehberlik ve Psikolojik Danışmanlık', 'Sınıf Öğretmenliği', 'Okul Öncesi', 'Özel Eğitim', 'Türk Dili ve Edebiyatı', 'Tarih', 'Coğrafya', 'Fizik', 'Kimya', 'Biyoloji', 'Felsefe', 'İmam Hatip Meslek Dersleri'];
export function bransSelect(id, val = '') {
  const ekstra = val && !BRANSLAR.includes(val) ? `<option selected>${esc(val)}</option>` : '';
  return `<select id="${id}" data-diger="1" aria-label="Branş">${ekstra}<option value="" ${val ? '' : 'selected'}>Branş seçin</option>${BRANSLAR.map(b => `<option ${b === val ? 'selected' : ''}>${esc(b)}</option>`).join('')}<option value="__diger">Diğer (yazarak)</option></select>`;
}
