// Soru ve öneriler: uygulamanın kendini geliştirmesi için öğretmen geri bildirimi
import { $, esc, store, toast, uid, confirmBox, mediaButtons, bindMedia, mediaHTML, micButton } from '../core.js';

const TUR = { oneri: 'Öneri', sorun: 'Sorun', soru: 'Soru', konu: 'Konu sonu değerlendirmesi' };
const DUR = { yeni: ['Yeni', 'amber'], incelendi: ['İncelendi', 'blue'], yapildi: ['Uygulandı', 'green'] };

export function render(root) {
  root.innerHTML = `<h2>Soru ve öneriler</h2>
  <p class="muted">Bir konu bittiğinde ya da bir şey işinize yaramadığında buraya yazın. Bu kayıtlar her hafta okunur ve BİLGE TÜRK'ün sonraki sürümleri bunlara göre geliştirilir.</p>
  <div class="card"><div class="form">
    <label class="f">Tür<select id="oT">${Object.entries(TUR).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
    <label class="f">Bölüm<select id="oB"><option>Genel</option><option>Ana sayfa</option><option>Ajanda</option><option>Dersler</option><option>Sorular ve oyunlar</option><option>Öğretmen dosyası</option><option>Mevzuat</option></select></label>
    <label class="f full">Yazın<textarea id="oX" placeholder="Ör. 7. sınıf 3D konusunda oyun çok kolay oldu; daha uzun sorular olsun."></textarea></label></div>
    <div class="row">${micButton('oX')}</div>${mediaButtons('om')}
    <div class="row end"><button class="btn red" id="oGo">Gönder</button></div></div>
  <div class="sec"><h3>Kayıtlar</h3></div><div id="oList"></div>`;
  const media = [];
  bindMedia(root, 'om', media);
  $('#oGo').onclick = async () => {
    const text = $('#oX').value.trim(); if (!text && !media.length) return toast('Bir şey yazın', 'err');
    await store.save('feedback', uid('f'), { tur: $('#oT').value, bolum: $('#oB').value, text, media: media.map(({ file, ...x }) => x), durum: 'yeni', created: new Date().toISOString() });
    $('#oX').value = ''; media.length = 0; root.querySelector('#om-list').innerHTML = ''; toast('Kaydedildi, teşekkürler');
  };
  root.addEventListener('click', async e => {
    const id = e.target.dataset.fx; if (id && await confirmBox('Silinsin mi?')) await store.del('feedback', id);
  });
  refresh();
}

export function refresh() {
  if (!$('#oList')) return;
  const fs = store.list('feedback').sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  $('#oList').innerHTML = fs.map(f => { const d = DUR[f.durum] || DUR.yeni; return `<div class="card" style="margin-bottom:8px"><div class="row"><b class="grow">${esc(TUR[f.tur] || f.tur)} · ${esc(f.bolum)}</b><span class="tag ${d[1]}">${d[0]}</span><button class="icon" data-fx="${esc(f.id)}" aria-label="Sil">🗑</button></div>
    <p>${esc(f.text)}</p><div class="medias">${mediaHTML(f.media)}</div>${f.yanit ? `<p class="ok-note">${esc(f.yanit)}</p>` : ''}<small class="muted">${esc((f.created || '').slice(0, 10))}</small></div>`; }).join('') || '<p class="muted">Henüz kayıt yok.</p>';
}
