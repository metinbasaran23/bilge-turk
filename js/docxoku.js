// Word (.docx) dosyasını internete göndermeden, telefonda okur: paragraflar ve tablolar
// belge bloklarına ({p}, {t}) çevrilir. Noktalı/çizgili boşluklar [ALAN] olur.
async function zipDosya(buf, ad) {
  const v = new DataView(buf), u8 = new Uint8Array(buf);
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Dosya Word belgesi değil');
  let p = v.getUint32(e + 16, true);
  const n = v.getUint16(e + 10, true), dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const yontem = v.getUint16(p + 10, true), boy = v.getUint32(p + 20, true);
    const al = v.getUint16(p + 28, true), ek = v.getUint16(p + 30, true), yo = v.getUint16(p + 32, true), yer = v.getUint32(p + 42, true);
    const isim = dec.decode(u8.subarray(p + 46, p + 46 + al));
    if (isim === ad) {
      const bas = yer + 30 + v.getUint16(yer + 26, true) + v.getUint16(yer + 28, true);
      const veri = u8.subarray(bas, bas + boy);
      if (yontem === 0) return dec.decode(veri);
      const ds = new Blob([veri]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await new Response(ds).text();
    }
    p += 46 + al + ek + yo;
  }
  throw new Error('Word belgesinin içeriği bulunamadı');
}

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function paragrafMetni(p) {
  let s = '';
  const gez = n => {
    for (const c of n.childNodes) {
      if (c.namespaceURI !== W) { if (c.childNodes?.length) gez(c); continue; }
      if (c.localName === 't') s += c.textContent;
      else if (c.localName === 'tab') s += ' ';
      else if (c.localName === 'br' || c.localName === 'cr') s += '\n';
      else if (c.localName !== 'pPr' && c.localName !== 'rPr') gez(c);
    }
  };
  gez(p);
  return s.replace(/[ \u00a0]{2,}/g, ' ').trim();
}
const hiza = p => p.getElementsByTagNameNS(W, 'jc')[0]?.getAttributeNS(W, 'val') || p.getElementsByTagNameNS(W, 'jc')[0]?.getAttribute('w:val') || '';

// "Adı Soyadı: ........" → "Adı Soyadı: [ADI SOYADI]"; adsız boşluklar [ALAN 1], [ALAN 2]…
export function bosluklariAlanYap(bloklar) {
  let n = 0;
  const cevir = s => String(s).replace(/([^\n.…_:]{0,40}?)(:?\s*)([.…_]{4,}|…{2,})/g, (m, onu, ara, bos) => {
    const etiket = onu.trim().split(/[,;()]/).pop().trim();
    const ad = etiket && etiket.length <= 30 && /^[A-Za-zÇĞİÖŞÜçğıöşü .\/-]+$/.test(etiket) ? etiket.toLocaleUpperCase('tr').replace(/\s+/g, ' ') : `ALAN ${++n}`;
    return `${onu}${ara}[${ad}]`;
  });
  return bloklar.map(b => (b.p != null ? { ...b, p: cevir(b.p) } : { ...b, t: b.t.map(r => r.map(cevir)) }));
}

export async function docxOku(file) {
  const xml = await zipDosya(await file.arrayBuffer(), 'word/document.xml');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const body = doc.getElementsByTagNameNS(W, 'body')[0];
  const out = [];
  for (const n of body.childNodes) {
    if (n.namespaceURI !== W) continue;
    if (n.localName === 'p') {
      const s = paragrafMetni(n);
      if (!s) { if (out.length && out[out.length - 1].p !== '') out.push({ p: '' }); continue; }
      const j = hiza(n);
      out.push({ p: s, ...(j === 'center' ? { c: 1 } : j === 'right' || j === 'end' ? { r: 1 } : {}) });
    } else if (n.localName === 'tbl') {
      const rows = [];
      for (const tr of n.childNodes) {
        if (tr.localName !== 'tr') continue;
        const r = [];
        for (const tc of tr.childNodes) if (tc.localName === 'tc') r.push([...tc.childNodes].filter(x => x.localName === 'p').map(paragrafMetni).filter(Boolean).join('\n'));
        if (r.length) rows.push(r);
      }
      if (rows.length) out.push({ t: rows });
    }
  }
  while (out.length && out[out.length - 1].p === '') out.pop();
  return out.filter(b => b.p !== '');
}
