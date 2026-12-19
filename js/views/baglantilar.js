// Bağlantılar: MEB sistemleri, üretim araçları, Pardus uygulamaları ve kişisel bağlantılar
import { $, esc, S, store, cap, toast, safeUrl } from '../core.js';
import { BAGLANTILAR, PROGRAMLAR, TYMM_ANA } from '../data.js';

export function render(root) {
  root.innerHTML = `<h2>Bağlantılar</h2>
  <p class="muted">Sık kullanılan sistemler ve ücretsiz araçlar. Kendi bağlantılarınızı (Yenilikçi Sınıf panosu, okul Drive klasörü, Padlet panolarınız) Ayarlar'dan ekleyebilirsiniz.</p>
  <div class="card" style="margin:12px 0"><h3>Bağlı hesaplar</h3><div id="lCon"></div></div>
  <div id="lMine"></div>
  <div class="sec"><h3>Öğretim programları (TYMM)</h3><a class="muted" href="${TYMM_ANA}" target="_blank" rel="noopener">Tüm dersler ↗</a></div>
  <div class="links">${PROGRAMLAR.map(p => `<a href="${esc(p.u)}" target="_blank" rel="noopener">${esc(p.d)}<small>tymm.meb.gov.tr</small></a>`).join('')}</div>
  ${BAGLANTILAR.map(g => `<div class="sec"><h3>${esc(g.g)}</h3></div><div class="links">${g.items.map(i => `<a href="${esc(i.u)}" target="_blank" rel="noopener">${esc(i.t)}<small>${esc(new URL(i.u).hostname.replace('www.', ''))}</small></a>`).join('')}</div>`).join('')}`;
  refresh();
}

export function refresh() {
  if (!$('#lCon')) return;
  $('#lCon').innerHTML = cap.mcp
    ? `<p>Google Takvim ve Gmail bağlantısı açık: ajandadan takvime etkinlik ekleyebilir, planları Gmail taslağı olarak oluşturabilirsiniz. İlk kullanımda claude.ai izin sorar.</p>`
    : `<p class="muted">Google Takvim ve Gmail bu görünümde bağlı değil. claude.ai'de bu sayfayı açtığınızda ve bağlayıcılar etkinse kullanılabilir.</p>`;
  const mine = (S().links || []).filter(l => safeUrl(l.u));
  $('#lMine').innerHTML = mine.length ? `<div class="sec"><h3>Benim bağlantılarım</h3><a class="muted" href="#ayarlar">Düzenle</a></div><div class="links">${mine.map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}<small>${esc(l.n || '')}</small></a>`).join('')}</div>` : '';
}
