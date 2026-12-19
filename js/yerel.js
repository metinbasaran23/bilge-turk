// BİLGE TÜRK — claude.ai dışında (telefon uygulaması, tarayıcı) çalışma katmanı.
// claude.ai içinde açıldığında hiçbir şey yapmaz; oradaki yetenekler kullanılır.
// Dışarıda: veriler bu cihazda (localStorage + IndexedDB) saklanır, dosyalar paylaş menüsüyle kaydedilir,
// yapay zekâ ya öğretmenin ücretsiz Claude hesabıyla (istek kopyalanır, yanıt yapıştırılır)
// ya da isteğe bağlı kendi API anahtarıyla doğrudan çalışır.
(function () {
  'use strict';
  const aktif = () => !(window.claude && window.claude.use);
  const KEY = 'bt:db:', APIKEY = 'bt:apikey';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- veri ----------
  const subs = {};
  const load = c => { try { return JSON.parse(localStorage.getItem(KEY + c) || '{}'); } catch { return {}; } };
  const save = (c, o) => { try { localStorage.setItem(KEY + c, JSON.stringify(o)); } catch (e) { throw { code: 'quota_exceeded', message: 'Telefonda yer kalmadı' }; } };
  const snap = c => ({ metadata: { fromCache: false }, docs: Object.entries(load(c)).map(([id, v]) => ({ id, data: () => v })) });
  const notify = c => (subs[c] || new Set()).forEach(fn => { try { fn(snap(c)); } catch (e) { console.error(e); } });
  const db = {
    collection: c => ({ onSnapshot(fn) { (subs[c] = subs[c] || new Set()).add(fn); setTimeout(() => fn(snap(c))); return () => subs[c].delete(fn); } }),
    doc: p => {
      const [c, id] = p.split('/');
      return {
        async set(v) { const o = load(c); o[id] = JSON.parse(JSON.stringify(v)); save(c, o); notify(c); },
        async get() { const o = load(c); return { exists: id in o, data: () => o[id] }; },
        async delete() { const o = load(c); delete o[id]; save(c, o); notify(c); },
      };
    },
  };
  // yedek: tüm kayıtlar tek JSON
  function yedek() { const out = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(KEY)) out[k.slice(KEY.length)] = load(k.slice(KEY.length)); } return { uygulama: 'BİLGE TÜRK', tarih: new Date().toISOString(), veri: out }; }
  function geriYukle(j) { if (!j || !j.veri) throw new Error('Geçersiz yedek dosyası'); for (const [c, o] of Object.entries(j.veri)) { save(c, o); notify(c); } }

  // ---------- dosyalar (IndexedDB) ----------
  const urls = {};
  let idb = null;
  const openDB = () => idb || (idb = new Promise((res, rej) => { const r = indexedDB.open('bilgeturk', 1); r.onupgradeneeded = () => r.result.createObjectStore('blobs'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (mode, fn) => { const d = await openDB(); return new Promise((res, rej) => { const t = d.transaction('blobs', mode); const r = fn(t.objectStore('blobs')); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); };
  const hazirBloblar = aktif() ? (async () => {
    try {
      const d = await openDB();
      await new Promise(res => { const c = d.transaction('blobs').objectStore('blobs').openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { urls[cur.key] = URL.createObjectURL(cur.value); cur.continue(); } else res(); }; c.onerror = res; });
    } catch {}
  })() : Promise.resolve();
  const assets = {
    async upload(file) {
      const id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      await tx('readwrite', s => s.put(file, id));
      urls[id] = URL.createObjectURL(file);
      return { id, url: urls[id], sizeBytes: file.size };
    },
  };

  // ---------- indirme / paylaşma ----------
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
  const TR = { 'ç':'c','Ç':'C','ğ':'g','Ğ':'G','ı':'i','İ':'I','ö':'o','Ö':'O','ş':'s','Ş':'S','ü':'u','Ü':'U','â':'a','Â':'A','î':'i','û':'u' };
  const dosyaAdi = n => String(n || 'belge').replace(/[çÇğĞıİöÖşŞüÜâÂîû]/g, c => TR[c]).replace(/[^A-Za-z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^-|-(?=\.)|-$/g, '') || 'belge';
  const downloads = {
    async save({ filename, data }) {
      filename = dosyaAdi(filename);
      const blob = data instanceof Blob ? data : new Blob([data], { type: /\.html?$/.test(filename) ? 'text/html' : 'text/plain' });
      const P = window.Capacitor && window.Capacitor.Plugins;
      if (P && P.Filesystem && P.Share) {
        const w = await P.Filesystem.writeFile({ path: filename, data: await b64(blob), directory: 'CACHE' });
        try { await P.Share.share({ title: filename, files: [w.uri], dialogTitle: 'Kaydet ya da gönder' }); }
        catch (e) { if (!/cancel/i.test(e && e.message || '')) throw e; }
        return;
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    },
  };

  // ---------- konuşarak yazma (tarayıcı destekliyorsa) ----------
  function dictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    let rec = null; const cb = { final: [], partial: [], state: [] };
    const emit = (k, v) => cb[k].forEach(f => f(v));
    return {
      onFinal: f => cb.final.push(f), onPartial: f => cb.partial.push(f), onState: f => cb.state.push(f),
      async start() {
        rec = new SR(); rec.lang = 'tr-TR'; rec.interimResults = true; rec.continuous = true;
        rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; emit(e.results[i].isFinal ? 'final' : 'partial', { text: t }); } };
        rec.onend = () => emit('state', { state: 'idle' });
        rec.onerror = e => { emit('state', { state: 'idle' }); };
        rec.start(); emit('state', { state: 'listening' });
      },
      async stop() { rec && rec.stop(); },
    };
  }

  // ---------- yapay zekâ ----------
  const jsonAl = t => {
    let s = String(t || '').replace(/```(?:json)?/gi, '');
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b < a) throw { code: 'bad_json', message: 'Yapıştırılan yanıtta JSON bulunamadı. Claude\'un yanıtının tamamını kopyalayın.' };
    try { return JSON.parse(s.slice(a, b + 1)); } catch { throw { code: 'bad_json', message: 'Yanıt okunamadı. Claude\'dan "yalnızca JSON" ile tekrar isteyin ve tamamını yapıştırın.' }; }
  };

  // Ücretsiz yol: istek kopyalanır, Claude açılır, yanıt yapıştırılır.
  function devret(input, o) {
    return new Promise((res, rej) => {
      const w = document.createElement('div'); w.className = 'modal-wrap';
      const resimli = o.images && o.images.length;
      w.innerHTML = `<div class="modal wide" role="dialog" aria-modal="true" aria-label="Yapay zekâ ile hazırla"><header><h3>Yapay zekâ ile hazırla</h3><button class="icon x" aria-label="Kapat">✕</button></header><div class="mbody">
        <p><b>Tek dokunuşla hazırlamak için</b> Claude API anahtarınızı bir kez girin; bundan sonra belgeler kopyala-yapıştır olmadan doğrudan hazırlanır.</p>
        <label class="f full">Claude API anahtarı<input type="password" data-k="key" autocomplete="off" placeholder="sk-ant-…"></label>
        <p class="muted" style="font-size:14px">Anahtarı <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a> > API Keys > Create Key ile alırsınız (önce Billing'den az kredi yükleyin). Anahtar yalnızca bu cihazda saklanır.</p>
        <div class="row end"><button class="btn red" data-k="anahtar">Kaydet ve hazırla</button></div>
        <details style="margin-top:12px"><summary>Anahtarım yok: ücretsiz Claude hesabımla yapacağım</summary>
        <ol class="steps"><li><b>İsteği kopyala ve Claude'u aç</b> düğmesine basın. Claude açılınca mesaj kutusuna yapıştırıp gönderin.${resimli ? '<br><b>Fotoğrafı da Claude\'a ekleyin</b> (ataç simgesi).' : ''}</li>
        <li>Claude'un yanıtının <b>tamamını</b> kopyalayın ve aşağıya yapıştırın.</li></ol>
        <div class="row"><button class="btn ghost" data-k="ac">İsteği kopyala ve Claude'u aç</button><button class="btn ghost" data-k="kop">Yalnızca kopyala</button></div>
        <label class="f full" style="margin-top:10px">Claude'un yanıtı<textarea rows="6" data-k="yan" placeholder="Yanıtı buraya yapıştırın"></textarea></label>
        <div class="row end"><button class="btn red" data-k="tam">Yanıtı kullan</button></div></details>
        <div class="row end"><button class="btn ghost" data-k="vaz">Vazgeç</button></div></div></div>`;
      document.body.append(w);
      const kapat = () => w.remove();
      const kopya = async () => { try { await navigator.clipboard.writeText(input); return true; } catch { const t = document.createElement('textarea'); t.value = input; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } };
      w.addEventListener('click', async e => {
        const k = e.target.closest('[data-k]')?.dataset.k;
        if (e.target === w || e.target.closest('.x') || k === 'vaz') { kapat(); rej({ code: 'cancelled', message: 'İptal edildi' }); return; }
        if (k === 'kop' || k === 'ac') {
          const ok = await kopya();
          e.target.textContent = ok ? 'Kopyalandı ✓' : 'Kopyalanamadı';
          if (k === 'ac') { const u = input.length < 6000 ? 'https://claude.ai/new?q=' + encodeURIComponent(input) : 'https://claude.ai/new'; window.open(u, '_blank'); }
        }
        if (k === 'tam') { const v = w.querySelector('[data-k=yan]').value.trim(); if (!v) return; kapat(); res({ text: v, sources: [] }); }
        if (k === 'anahtar') {
          const v = w.querySelector('[data-k=key]').value.trim();
          if (!/^sk-ant-/.test(v)) { w.querySelector('[data-k=key]').focus(); e.target.textContent = 'Anahtar "sk-ant-" ile başlamalı'; return; }
          localStorage.setItem(APIKEY, v); kapat();
          try { const r = await apiIle(input, o, v); r ? res(r) : rej({ code: 'api_error', message: 'Yapay zekâ kitaplığı yüklenemedi' }); }
          catch (er) { if (er.status === 401) localStorage.removeItem(APIKEY); rej({ code: er.code || 'api_error', message: er.status === 401 ? 'API anahtarı geçersiz, tekrar deneyin.' : er.message || 'Yapay zekâ yanıt vermedi' }); }
        }
      });
    });
  }

  // Kendi API anahtarıyla: resmî Claude SDK'sı (yalnızca telefon uygulamasında paketlenir)
  let sdk = null;
  async function apiIle(input, o, key) {
    if (!sdk) { try { sdk = (await import(new URL('js/vendor/anthropic.js', document.baseURI).href)).default; } catch { return null; } }
    const client = new sdk({ apiKey: key, dangerouslyAllowBrowser: true });
    const content = [];
    for (const img of o.images || []) content.push({ type: 'image', source: { type: 'base64', media_type: img.type || 'image/jpeg', data: await b64(img) } });
    content.push({ type: 'text', text: input });
    let messages = [{ role: 'user', content }], text = '', sources = [];
    const tools = o.webSearch ? [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5 }] : undefined;
    for (let i = 0; i < 5; i++) {
      const stream = client.beta.messages.stream({ model: 'claude-opus-5-5', max_tokens: 32000, output_config: { effort: 'medium' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', tools, messages }, { signal: o.signal });
      const once = text;
      stream.on('text', (_d, snapshot) => o.onText && o.onText({ text: once + snapshot }));
      const msg = await stream.finalMessage();
      if (msg.stop_reason === 'refusal') throw { code: 'refusal', message: 'Yapay zekâ bu isteği yanıtlamadı; isteği farklı yazın.' };
      for (const b of msg.content) {
        if (b.type === 'text') text += b.text;
        if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) if (r.url) sources.push({ url: r.url, title: r.title });
      }
      if (msg.stop_reason !== 'pause_turn') break;
      messages = [...messages, { role: 'assistant', content: msg.content }];
    }
    return { text, sources };
  }

  async function sample(input, o = {}) {
    const key = localStorage.getItem(APIKEY);
    if (key) { try { const r = await apiIle(input, o, key); if (r) return r; } catch (e) { throw { code: e.code || 'api_error', message: (e.status === 401 ? 'API anahtarı geçersiz. Ayarlar\'dan kontrol edin.' : e.message) || 'Yapay zekâ yanıt vermedi' }; } }
    return devret(input, o);
  }
  sample.json = async (input, o = {}) => jsonAl((await sample(input + '\n\nÖNEMLİ: Yanıtın yalnızca geçerli JSON olsun; açıklama ekleme.', o)).text);
  sample.limits = async () => ({ webSearch: true });

  const caps = { db, assets, sample, downloads, dictation: dictation(), mcp: null };
  window.__btYerel = {
    aktif,
    use: async n => { if (n === 'assets') await hazirBloblar; return caps[n] || null; },
    url: id => urls[id] || '',
    yedek, geriYukle,
    apiKey: v => { if (v === undefined) return localStorage.getItem(APIKEY) || ''; v ? localStorage.setItem(APIKEY, v.trim()) : localStorage.removeItem(APIKEY); },
    sdkVar: async () => { try { await import(new URL('js/vendor/anthropic.js', document.baseURI).href); return true; } catch { return false; } },
    esc,
  };
  // Tarayıcıda (https) açıldıysa uygulama gibi kurulabilsin
  if (aktif() && 'serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
