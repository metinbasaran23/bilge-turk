// BİLGE TÜRK — şablon belgelerini HTML önizlemeye ve Word (.docx) dosyasına çevirir.
// [KÖŞELİ PARANTEZ] içindeki alanlar doldurulmadıysa sarı işaretli kalır.
import { esc, download, toast } from './core.js';

export const ALAN_RE = /\[([^\[\]\n]{1,80})\]/g;

export function alanlar(blocks) {
  const set = new Set();
  const walk = s => { for (const m of String(s).matchAll(ALAN_RE)) set.add(m[1]); };
  for (const b of blocks) { if (b.p) walk(b.p); if (b.t) b.t.flat().forEach(walk); }
  return [...set];
}

const fill = (s, v) => String(s).replace(ALAN_RE, (m, k) => (v[k] ?? '').trim() ? v[k] : m);

// HTML önizleme: dolu alanlar yeşil, boş alanlar sarı
function htmlText(s, v) {
  return esc(s).replace(/\[([^\[\]\n]{1,80})\]/g, (m, k) => {
    const key = k.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    const val = v[key];
    return (val ?? '').trim() ? `<mark class="ok" data-k="${esc(key)}">${esc(val)}</mark>` : `<mark data-k="${esc(key)}">[${k}]</mark>`;
  }).replace(/\n/g, '<br>');
}
export function htmlBelge(blocks, v = {}) {
  return blocks.map((b, i) => {
    if (b.p != null) return `<p class="${b.c ? 'c' : ''}${b.r ? ' r' : ''}${/^[^a-zçğıöşü]{4,}$/.test(b.p) ? ' bh' : ''}" data-b="${i}">${htmlText(b.p, v)}</p>`;
    if (b.t) return `<div class="scroll"><table class="belge-t${Math.max(...b.t.map(x => x.length)) > 6 ? ' genis' : ''}" data-b="${i}">${b.t.map((r, ri) => `<tr>${r.map((c, ci) => `<td data-r="${ri}" data-c="${ci}" ${r.length === 1 && b.t.some(x => x.length > 1) ? `colspan="${Math.max(...b.t.map(x => x.length))}"` : ''}>${htmlText(c, v)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    return '';
  }).join('');
}
export function belgeHTMLDosya(title, blocks, v) {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:11pt/1.45 "Times New Roman",serif;max-width:820px;margin:24px auto;padding:0 16px}table{border-collapse:collapse;width:100%;margin:8px 0}td{border:1px solid #333;padding:4px 6px;vertical-align:top}.c{text-align:center}.r{text-align:right}.bh{font-weight:bold}mark{background:#fff3a0}mark.ok{background:none}</style></head><body>${htmlBelge(blocks, v)}</body></html>`;
}

// ---------- Word ----------
let docxLib = null;
function ekle(src, sri) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    if (sri) { s.integrity = sri; s.crossOrigin = 'anonymous'; }
    s.onload = () => window.docx ? res(window.docx) : rej(new Error('yok'));
    s.onerror = () => { s.remove(); rej(new Error('Word kitaplığı yüklenemedi')); };
    document.head.append(s);
  });
}
// Telefon uygulamasında kitaplık uygulamanın içindedir (internetsiz çalışır); web'de jsDelivr'den gelir.
async function loadDocx() {
  if (docxLib) return docxLib;
  if (window.__btYerel?.aktif()) { try { return (docxLib = await ekle('js/vendor/docx.js')); } catch {} }
  return (docxLib = await ekle('https://cdn.jsdelivr.net/npm/docx@9.16.0/dist/index.iife.js', 'sha384-eFdxP1JJM3+9kl1pilXScRK7wDrzbjpzo5b/tO2ik0evzgsLTFhBAEwhTUmoR4SS'));
}
function runs(D, s, v, opts = {}) {
  const out = [];
  String(s).split('\n').forEach((line, li) => {
    let last = 0;
    for (const m of line.matchAll(ALAN_RE)) {
      if (m.index > last) out.push(new D.TextRun({ text: line.slice(last, m.index), break: li && !last ? 1 : 0, ...opts }));
      const val = (v[m[1]] ?? '').trim();
      out.push(new D.TextRun({ text: val || m[0], highlight: val ? undefined : 'yellow', break: li && !last && m.index === 0 ? 1 : 0, ...opts }));
      last = m.index + m[0].length;
    }
    if (last < line.length || (!line.length)) out.push(new D.TextRun({ text: line.slice(last), break: li && !last ? 1 : 0, ...opts }));
  });
  return out;
}
export async function wordIndir(title, blocks, v) {
  let D;
  try { D = await loadDocx(); } catch (e) { toast(e.message, 'err'); return; }
  const border = { style: D.BorderStyle.SINGLE, size: 4, color: '444444' };
  const borders = { top: border, bottom: border, left: border, right: border };
  // Geniş tablolar (yıllık plan gibi) yatay sayfaya, küçük yazıyla
  const genis = blocks.some(b => b.t && Math.max(...b.t.map(r => r.length)) > 6);
  const children = [];
  for (const b of blocks) {
    if (b.p != null) {
      const head = /^[^a-zçğıöşü]{4,}$/.test(b.p);
      children.push(new D.Paragraph({ children: runs(D, b.p, v, { bold: head, font: 'Times New Roman', size: genis ? 20 : 22 }), alignment: b.c || head ? D.AlignmentType.CENTER : b.r ? D.AlignmentType.RIGHT : D.AlignmentType.JUSTIFIED, spacing: { after: genis ? 60 : 120 } }));
    } else if (b.t) {
      const cols = Math.max(...b.t.map(r => r.length)), ilk = b.yillik || cols > 6;
      const size = cols > 8 ? 14 : cols > 6 ? 16 : 20;
      children.push(new D.Table({
        width: { size: 100, type: D.WidthType.PERCENTAGE },
        rows: b.t.map((r, ri) => {
          const bas = ilk && ri === 0, tek = r.length === 1 && cols > 1;
          return new D.TableRow({ tableHeader: bas, cantSplit: true, children: r.map(c => new D.TableCell({
            borders, columnSpan: tek ? cols : undefined,
            shading: bas ? { fill: 'D9E2F3', type: D.ShadingType.CLEAR, color: 'auto' } : tek && ilk ? { fill: 'F2F2F2', type: D.ShadingType.CLEAR, color: 'auto' } : undefined,
            children: [new D.Paragraph({ alignment: bas || tek ? D.AlignmentType.CENTER : undefined, children: runs(D, c, v, { font: 'Times New Roman', size, bold: bas || (tek && ilk) }) })],
          })) });
        }),
      }));
      children.push(new D.Paragraph({ text: '' }));
    }
  }
  const page = genis ? { size: { orientation: D.PageOrientation.LANDSCAPE }, margin: { top: 600, bottom: 600, left: 600, right: 600 } } : { margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } };
  const doc = new D.Document({ creator: 'BİLGE TÜRK', title, sections: [{ properties: { page }, children }] });
  const blob = await D.Packer.toBlob(doc);
  const name = title.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) + '.docx';
  return download(name, blob);
}
export { fill };
